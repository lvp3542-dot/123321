import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { HazardsService } from './hazards.service';

@Controller('hazards')
export class HazardsController {
  constructor(private readonly hazardsService: HazardsService) {}

  // 统计接口 - 必须放在 :id 前面
  @Get('statistics')
  async statistics(@Query('userId') userId: string, @Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    const result = await this.hazardsService.getStatistics(userId, startDate, endDate);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get()
  async list(@Query('status') status?: string, @Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    // 支持两种参数名：userId 和 user_id
    const effectiveUserId = userId || user_id;
    const result = await this.hazardsService.list(status, effectiveUserId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    const result = await this.hazardsService.detail(id);
    return { code: 200, msg: '查询成功', data: result };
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
    const result = await this.hazardsService.create(body);
    return { code: 200, msg: '录入成功', data: result };
  }

  @Post('search')
  async search(@Body() body: { keyword: string; user_id?: string }) {
    const result = await this.hazardsService.search(body.keyword, body.user_id);
    return { code: 200, msg: '查询成功', data: result };
  }

  // 完成整改 - 更新状态为已整改
  @Post(':id/rectify')
  async rectify(@Param('id') id: string) {
    const result = await this.hazardsService.rectify(Number(id));
    return { code: 200, msg: '整改完成', data: result };
  }
}