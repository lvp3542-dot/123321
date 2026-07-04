import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  async list(@Query('user_id') userId?: string) {
    const result = await this.reportsService.list(userId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get('statistics')
  async statistics(@Query('user_id') userId?: string) {
    const result = await this.reportsService.statistics(userId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Post('generate')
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