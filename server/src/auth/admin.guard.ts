import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class AdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    
    // 从请求中获取 userId（优先从 query，其次从 body）
    const userId = request.query.userId || request.body?.userId;
    
    if (!userId) {
      throw new HttpException(
        {
          code: 401,
          msg: '未登录',
          data: null,
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const client = getSupabaseClient();
    
    // 查询用户是否是管理员
    const { data: profile, error } = await client
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      console.error('Admin guard error:', error);
      throw new HttpException(
        {
          code: 403,
          msg: '无权访问',
          data: null,
        },
        HttpStatus.FORBIDDEN,
      );
    }

    if (!profile.is_admin) {
      throw new HttpException(
        {
          code: 403,
          msg: '需要管理员权限',
          data: null,
        },
        HttpStatus.FORBIDDEN,
      );
    }

    return true;
  }
}