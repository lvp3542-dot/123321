import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { TrainingsService } from './trainings.service';

@Controller('trainings')
export class TrainingsController {
  constructor(private readonly trainingsService: TrainingsService) {}

  @Get()
  async list(@Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    try {
      const effectiveUserId = userId || user_id;
      const result = await this.trainingsService.list(effectiveUserId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('培训列表查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: null };
    }
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    try {
      const result = await this.trainingsService.detail(Number(id));
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('培训详情查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: null };
    }
  }

  @Post()
  async create(@Body() body: {
    title: string;
    content: string;
    participants: number;
    duration: number;
    training_date: string;
    user_id: string;
  }) {
    try {
      if (!body.user_id) {
        return { code: 400, msg: '缺少用户ID', data: null };
      }
      if (!body.content) {
        return { code: 400, msg: '缺少培训内容', data: null };
      }
      const result = await this.trainingsService.create(body);
      return { code: 200, msg: '录入成功', data: result };
    } catch (error) {
      console.error('培训录入失败:', error);
      return { code: 500, msg: error?.message || '录入失败', data: null };
    }
  }

  @Post('search')
  async search(@Body() body: { keyword: string; user_id?: string }) {
    try {
      if (!body.keyword) {
        return { code: 400, msg: '缺少搜索关键词', data: null };
      }
      const result = await this.trainingsService.search(body.keyword, body.user_id);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('培训搜索失败:', error);
      return { code: 500, msg: error?.message || '搜索失败', data: null };
    }
  }
}