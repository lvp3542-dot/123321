import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { HazardsService } from './hazards.service';

@Controller('hazards')
export class HazardsController {
  constructor(private readonly hazardsService: HazardsService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('user_id') userId?: string) {
    const result = await this.hazardsService.list(status, userId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    const result = await this.hazardsService.detail(Number(id));
    return { code: 200, msg: '查询成功', data: result };
  }

  @Post()
  async create(@Body() body: {
    type: string;
    level: string;
    location: string;
    description: string;
    deadline?: string;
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
}