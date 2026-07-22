import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { RateLimitGuard } from '@/security/security.guard';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  async list(@Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    const effectiveUserId = userId || user_id;
    const result = await this.reportsService.list(effectiveUserId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get('statistics')
  async statistics(@Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    const effectiveUserId = userId || user_id;
    const result = await this.reportsService.statistics(effectiveUserId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Post('generate')
  @UseGuards(RateLimitGuard) // 添加频率限制守卫，防止报告生成接口被刷
  async generate(@Body() body: {
    title: string;
    type: string;
    user_id: string;
    start_date?: string;
    end_date?: string;
  }) {
    const result = await this.reportsService.generate(body);
    return { code: 200, msg: '生成成功', data: result };
  }
}