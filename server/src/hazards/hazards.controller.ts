import { Controller, Get, Post, Body, Param, Query, UseGuards, HttpException, HttpStatus } from '@nestjs/common';
import { HazardsService } from './hazards.service';
import { UserAuthGuard } from '../auth/user-auth.guard';
import { RateLimitGuard } from '@/security/security.guard';

@Controller('hazards')
export class HazardsController {
  constructor(private readonly hazardsService: HazardsService) {}

  // 统计接口 - 需要登录验证
  @Get('statistics')
  @UseGuards(UserAuthGuard)
  async statistics(
    @Query('userId') userId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.hazardsService.getStatistics(userId, startDate, endDate);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('统计查询失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 列表接口 - 分页 + 登录验证
  @Get()
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async list(
    @Query('status') status?: string,
    @Query('userId') userId?: string,
    @Query('user_id') user_id?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    try {
      const effectiveUserId = userId || user_id;
      if (!effectiveUserId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      // 分页参数校验
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20)); // 最大100条
      
      const result = await this.hazardsService.list(status, effectiveUserId, safePage, safeLimit);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('隐患列表查询失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 详情接口 - 登录验证
  @Get(':id')
  @UseGuards(UserAuthGuard)
  async detail(@Param('id') id: string, @Query('userId') userId?: string) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.hazardsService.detail(id, userId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('隐患详情查询失败:', error);
      if (error instanceof HttpException) throw error;
      if (error?.message === '无权访问此数据') {
        throw new HttpException({ code: 403, msg: '无权访问此数据', data: null }, HttpStatus.FORBIDDEN);
      }
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 创建隐患 - 登录验证
  @Post()
  @UseGuards(UserAuthGuard)
  async create(@Body() body: {
    source: string;
    inspection_date: string;
    description: string;
    type: string;
    level: string;
    location: string;
    user_id: string;
  }) {
    try {
      // 参数校验
      if (!body.user_id) {
        throw new HttpException({ code: 400, msg: '缺少用户ID', data: null }, HttpStatus.BAD_REQUEST);
      }
      if (!body.description || body.description.trim().length === 0) {
        throw new HttpException({ code: 400, msg: '缺少隐患描述', data: null }, HttpStatus.BAD_REQUEST);
      }
      if (body.description.length > 500) {
        throw new HttpException({ code: 400, msg: '隐患描述不能超过500字符', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.hazardsService.create(body);
      return { code: 200, msg: '录入成功', data: result };
    } catch (error: any) {
      console.error('隐患录入失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '录入失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 搜索隐患 - 分页 + 登录验证
  @Post('search')
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async search(@Body() body: { keyword: string; user_id?: string; page?: number; limit?: number }) {
    try {
      if (!body.keyword || body.keyword.trim().length === 0) {
        throw new HttpException({ code: 400, msg: '缺少搜索关键词', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      // 分页参数
      const safePage = Math.max(1, Number(body.page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(body.limit) || 20));
      
      const result = await this.hazardsService.search(body.keyword.trim(), body.user_id, safePage, safeLimit);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('隐患搜索失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '搜索失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 完成整改 - 登录验证
  @Post(':id/rectify')
  @UseGuards(UserAuthGuard)
  async rectify(@Param('id') id: string, @Query('userId') userId?: string) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.hazardsService.rectify(Number(id), userId);
      return { code: 200, msg: '整改完成', data: result };
    } catch (error: any) {
      console.error('整改更新失败:', error);
      if (error instanceof HttpException) throw error;
      if (error?.message === '无权修改此数据') {
        throw new HttpException({ code: 403, msg: '无权修改此数据', data: null }, HttpStatus.FORBIDDEN);
      }
      throw new HttpException({ code: 500, msg: error?.message || '整改失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}