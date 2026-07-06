import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { TrainingsService } from './trainings.service';

@Controller('trainings')
export class TrainingsController {
  constructor(private readonly trainingsService: TrainingsService) {}

  @Get()
  async list(@Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    const effectiveUserId = userId || user_id;
    const result = await this.trainingsService.list(effectiveUserId);
    return { code: 200, msg: '查询成功', data: result };
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    const result = await this.trainingsService.detail(Number(id));
    return { code: 200, msg: '查询成功', data: result };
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
    const result = await this.trainingsService.create(body);
    return { code: 200, msg: '录入成功', data: result };
  }

  @Post('search')
  async search(@Body() body: { keyword: string; user_id?: string }) {
    const result = await this.trainingsService.search(body.keyword, body.user_id);
    return { code: 200, msg: '查询成功', data: result };
  }
}