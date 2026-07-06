import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { RectificationsService } from './rectifications.service';

@Controller('rectifications')
export class RectificationsController {
  constructor(private readonly rectificationsService: RectificationsService) {}

  @Get()
  async list(@Query('hazard_id') hazardId?: string, @Query('userId') userId?: string, @Query('user_id') user_id?: string) {
    const effectiveUserId = userId || user_id;
    const result = await this.rectificationsService.list(
      hazardId ? Number(hazardId) : undefined,
      effectiveUserId
    );
    return { code: 200, msg: '查询成功', data: result };
  }

  @Post()
  async create(@Body() body: {
    hazard_id: number;
    user_id: string;
    measure: string;
    progress?: number;
  }) {
    const result = await this.rectificationsService.create(body);
    return { code: 200, msg: '录入成功', data: result };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: {
    measure?: string;
    progress?: number;
    status?: string;
  }) {
    const result = await this.rectificationsService.update(Number(id), body);
    return { code: 200, msg: '更新成功', data: result };
  }

  @Post('hazard/:hazardId/complete')
  async completeHazard(@Param('hazardId') hazardId: string) {
    const result = await this.rectificationsService.completeHazard(Number(hazardId));
    return { code: 200, msg: '整改完成', data: result };
  }
}