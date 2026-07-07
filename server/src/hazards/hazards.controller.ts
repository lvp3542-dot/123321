import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { HazardsService } from './hazards.service';

@Controller('hazards')
export class HazardsController {
  constructor(private readonly hazardsService: HazardsService) {}

  // 统计接口 - 必须放在 :id 前面
  @Get('statistics')
  async statistics(@Query('userId') userId: string, @Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    try {
      const result = await this.hazardsService.getStatistics(userId, startDate, endDate);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('统计查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: null };
    }
  }

  @Get()
  async list(@Query('status') status?: string, @Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    try {
      const effectiveUserId = userId || user_id;
      const result = await this.hazardsService.list(status, effectiveUserId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('隐患列表查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: null };
    }
  }

  @Get(':id')
  async detail(@Param('id') id: string, @Query('userId') userId?: string) {
    try {
      const result = await this.hazardsService.detail(id, userId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('隐患详情查询失败:', error);
      if (error?.message === '无权访问此数据') {
        return { code: 403, msg: '无权访问此数据', data: null };
      }
      return { code: 500, msg: error?.message || '查询失败', data: null };
    }
  }

  @Post()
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
      if (!body.user_id) {
        return { code: 400, msg: '缺少用户ID', data: null };
      }
      if (!body.description) {
        return { code: 400, msg: '缺少隐患描述', data: null };
      }
      const result = await this.hazardsService.create(body);
      return { code: 200, msg: '录入成功', data: result };
    } catch (error) {
      console.error('隐患录入失败:', error);
      return { code: 500, msg: error?.message || '录入失败', data: null };
    }
  }

  @Post('search')
  async search(@Body() body: { keyword: string; user_id?: string }) {
    try {
      if (!body.keyword) {
        return { code: 400, msg: '缺少搜索关键词', data: null };
      }
      const result = await this.hazardsService.search(body.keyword, body.user_id);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('隐患搜索失败:', error);
      return { code: 500, msg: error?.message || '搜索失败', data: null };
    }
  }

  // 完成整改 - 更新状态为已整改
  @Post(':id/rectify')
  async rectify(@Param('id') id: string, @Query('userId') userId?: string) {
    try {
      const result = await this.hazardsService.rectify(Number(id));
      return { code: 200, msg: '整改完成', data: result };
    } catch (error) {
      console.error('整改更新失败:', error);
      return { code: 500, msg: error?.message || '整改失败', data: null };
    }
  }
}