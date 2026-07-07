import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

// 频率限制守卫 - 防止接口被刷
@Injectable()
export class RateLimitGuard implements CanActivate {
  private requestCounts = new Map<string, { count: number; lastRequest: Date }>();
  private readonly maxRequestsPerMinute = 10; // 每分钟最多10次请求
  private readonly windowMs = 60 * 1000; // 1分钟窗口

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      return true; // 没有用户ID，跳过频率限制
    }

    const key = `${userId}:${request.route?.path || request.url}`;
    const now = new Date();
    const record = this.requestCounts.get(key);

    if (record) {
      const elapsed = now.getTime() - record.lastRequest.getTime();
      
      if (elapsed < this.windowMs) {
        if (record.count >= this.maxRequestsPerMinute) {
          console.warn(`频率限制触发: 用户 ${userId} 在 ${request.url} 超过限制`);
          throw new HttpException(
            {
              code: 429,
              msg: '请求过于频繁，请稍后再试',
              data: null,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        record.count++;
      } else {
        // 重置计数
        this.requestCounts.set(key, { count: 1, lastRequest: now });
      }
    } else {
      this.requestCounts.set(key, { count: 1, lastRequest: now });
    }

    return true;
  }
}

// AI接口严格限流守卫 - chat接口成本高，需要更严格限制
@Injectable()
export class AIRateLimitGuard implements CanActivate {
  private requestCounts = new Map<string, { count: number; lastRequest: Date }>();
  private readonly maxRequestsPerMinute = 5; // AI接口每分钟最多5次（成本高）
  private readonly windowMs = 60 * 1000; // 1分钟窗口

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      return true; // 没有用户ID，跳过频率限制
    }

    const key = `ai:${userId}`;
    const now = new Date();
    const record = this.requestCounts.get(key);

    if (record) {
      const elapsed = now.getTime() - record.lastRequest.getTime();
      
      if (elapsed < this.windowMs) {
        if (record.count >= this.maxRequestsPerMinute) {
          console.warn(`AI频率限制触发: 用户 ${userId} 超过限制`);
          throw new HttpException(
            {
              code: 429,
              msg: 'AI对话请求过于频繁，请等待1分钟后再试',
              data: { retryAfter: Math.ceil((this.windowMs - elapsed) / 1000) },
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        record.count++;
      } else {
        this.requestCounts.set(key, { count: 1, lastRequest: now });
      }
    } else {
      this.requestCounts.set(key, { count: 1, lastRequest: now });
    }

    return true;
  }
}

// 文件上传限流守卫 - 防止恶意上传
@Injectable()
export class UploadRateLimitGuard implements CanActivate {
  private uploadCounts = new Map<string, { count: number; lastUpload: Date; totalSize: number }>();
  private readonly maxUploadsPerHour = 20; // 每小时最多20次上传
  private readonly maxTotalSizePerHour = 100 * 1024 * 1024; // 每小时最多100MB
  private readonly windowMs = 60 * 60 * 1000; // 1小时窗口

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      return true;
    }

    const key = `upload:${userId}`;
    const now = new Date();
    const record = this.uploadCounts.get(key);
    const fileSize = request.file?.size || 0;

    if (record) {
      const elapsed = now.getTime() - record.lastUpload.getTime();
      
      if (elapsed < this.windowMs) {
        if (record.count >= this.maxUploadsPerHour) {
          console.warn(`上传频率限制触发: 用户 ${userId} 上传次数超限`);
          throw new HttpException(
            {
              code: 429,
              msg: `上传次数超限，每小时最多${this.maxUploadsPerHour}次，请稍后再试`,
              data: null,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        
        if (record.totalSize + fileSize > this.maxTotalSizePerHour) {
          console.warn(`上传大小限制触发: 用户 ${userId} 上传大小超限`);
          throw new HttpException(
            {
              code: 429,
              msg: `上传文件总大小超限，每小时最多100MB`,
              data: null,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        
        record.count++;
        record.totalSize += fileSize;
      } else {
        this.uploadCounts.set(key, { count: 1, lastUpload: now, totalSize: fileSize });
      }
    } else {
      this.uploadCounts.set(key, { count: 1, lastUpload: now, totalSize: fileSize });
    }

    return true;
  }
}

// 数据隔离守卫 - 用户只能访问自己企业/矿的数据
@Injectable()
export class DataIsolationGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      return true; // 没有用户ID，跳过数据隔离校验
    }

    // 获取用户所属企业信息
    const client = getSupabaseClient();
    const { data: user, error } = await client
      .from('users')
      .select('enterprise_id, mine_id, role')
      .eq('id', userId)
      .single();

    if (error || !user) {
      console.error('数据隔离校验失败: 无法获取用户信息', error);
      throw new HttpException(
        {
          code: 403,
          msg: '无法验证用户身份',
          data: null,
        },
        HttpStatus.FORBIDDEN,
      );
    }

    // 管理员跳过数据隔离校验
    if (user.role === 'admin') {
      return true;
    }

    // 检查请求中的数据是否属于用户的企业/矿
    const enterpriseId = request.query.enterpriseId || request.body?.enterpriseId;
    const mineId = request.query.mineId || request.body?.mineId;
    const hazardId = request.query.hazardId || request.body?.hazardId;
    const trainingId = request.query.trainingId || request.body?.trainingId;

    // 如果指定了企业ID，必须匹配用户的企业
    if (enterpriseId && enterpriseId !== user.enterprise_id) {
      console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问企业 ${enterpriseId}`);
      throw new HttpException(
        {
          code: 403,
          msg: '无权访问其他企业的数据',
          data: null,
        },
        HttpStatus.FORBIDDEN,
      );
    }

    // 如果指定了矿ID，必须匹配用户的矿
    if (mineId && mineId !== user.mine_id) {
      console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问矿 ${mineId}`);
      throw new HttpException(
        {
          code: 403,
          msg: '无权访问其他矿的数据',
          data: null,
        },
        HttpStatus.FORBIDDEN,
      );
    }

    // 如果指定了隐患ID，需要验证隐患是否属于用户的企业/矿
    if (hazardId) {
      const { data: hazard, error: hazardError } = await client
        .from('hazards')
        .select('enterprise_id, mine_id')
        .eq('id', hazardId)
        .single();

      if (hazardError || !hazard) {
        throw new HttpException(
          {
            code: 404,
            msg: '隐患不存在',
            data: null,
          },
          HttpStatus.NOT_FOUND,
        );
      }

      if (hazard.enterprise_id !== user.enterprise_id || hazard.mine_id !== user.mine_id) {
        console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问隐患 ${hazardId}`);
        throw new HttpException(
          {
            code: 403,
            msg: '无权访问该隐患',
            data: null,
          },
          HttpStatus.FORBIDDEN,
        );
      }
    }

    // 如果指定了培训ID，需要验证培训是否属于用户的企业/矿
    if (trainingId) {
      const { data: training, error: trainingError } = await client
        .from('trainings')
        .select('enterprise_id, mine_id')
        .eq('id', trainingId)
        .single();

      if (trainingError || !training) {
        throw new HttpException(
          {
            code: 404,
            msg: '培训不存在',
            data: null,
          },
          HttpStatus.NOT_FOUND,
        );
      }

      if (training.enterprise_id !== user.enterprise_id || training.mine_id !== user.mine_id) {
        console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问培训 ${trainingId}`);
        throw new HttpException(
          {
            code: 403,
            msg: '无权访问该培训',
            data: null,
          },
          HttpStatus.FORBIDDEN,
        );
      }
    }

    // 将用户的企业/矿信息注入到请求中，供后续使用
    request.userEnterpriseId = user.enterprise_id;
    request.userMineId = user.mine_id;

    return true;
  }
}

// 设备/IP限制服务 - 防止批量注册
@Injectable()
export class DeviceLimitService {
  private deviceCounts = new Map<string, { count: number; lastRegister: Date }>();
  private readonly maxAccountsPerDevice = 3; // 同一设备最多注册3个账号
  private readonly cooldownMs = 24 * 60 * 60 * 1000; // 24小时冷却期

  // 检查设备是否可以注册新账号
  async checkDeviceLimit(deviceId: string): Promise<{ allowed: boolean; reason?: string }> {
    const record = this.deviceCounts.get(deviceId);
    const now = new Date();

    if (record) {
      const elapsed = now.getTime() - record.lastRegister.getTime();
      
      if (elapsed < this.cooldownMs && record.count >= this.maxAccountsPerDevice) {
        return {
          allowed: false,
          reason: `该设备已注册 ${record.count} 个账号，请24小时后再试`,
        };
      }
      
      if (elapsed >= this.cooldownMs) {
        // 重置计数
        this.deviceCounts.set(deviceId, { count: 0, lastRegister: now });
      }
    }

    return { allowed: true };
  }

  // 记录设备注册
  async recordDeviceRegister(deviceId: string) {
    const record = this.deviceCounts.get(deviceId) || { count: 0, lastRegister: new Date() };
    this.deviceCounts.set(deviceId, {
      count: record.count + 1,
      lastRegister: new Date(),
    });
  }

  // 获取设备注册统计
  getDeviceStats(deviceId: string) {
    return this.deviceCounts.get(deviceId);
  }
}