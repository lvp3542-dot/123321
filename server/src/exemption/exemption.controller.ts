import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { ExemptionService } from './exemption.service';
import { AdminGuard } from '../auth/admin.guard';

@Controller('exemption')
export class ExemptionController {
  constructor(private exemptionService: ExemptionService) {}

  // 用户提交免责申请
  @Post()
  async submitExemption(
    @Body() body: { userId: string; reason: string; relatedHazard?: string }
  ) {
    try {
      const exemption = await this.exemptionService.submitExemption(
        body.userId,
        body.reason,
        body.relatedHazard
      );
      return {
        code: 200,
        msg: '申请已提交',
        data: exemption,
      };
    } catch (error) {
      console.error('提交免责申请失败:', error);
      return {
        code: 500,
        msg: '提交失败',
        data: null,
      };
    }
  }

  // 用户查看自己的免责申请
  @Get('my')
  async getUserExemptions(@Query('userId') userId: string) {
    try {
      const exemptions = await this.exemptionService.getUserExemptions(userId);
      return {
        code: 200,
        msg: '查询成功',
        data: exemptions,
      };
    } catch (error) {
      console.error('查询免责申请失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }

  // 管理员查看所有免责申请
  @Get('all')
  @UseGuards(AdminGuard)
  async getAllExemptions(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    try {
      const result = await this.exemptionService.getAllExemptions(page, limit);
      return {
        code: 200,
        msg: '查询成功',
        data: result,
      };
    } catch (error) {
      console.error('查询免责申请失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }

  // 管理员审核免责申请
  @Post('review')
  @UseGuards(AdminGuard)
  async reviewExemption(
    @Body() body: { exemptionId: number; status: string; comment?: string }
  ) {
    try {
      const exemption = await this.exemptionService.reviewExemption(
        body.exemptionId,
        body.status,
        body.comment
      );
      return {
        code: 200,
        msg: '审核成功',
        data: exemption,
      };
    } catch (error) {
      console.error('审核免责申请失败:', error);
      return {
        code: 500,
        msg: '审核失败',
        data: null,
      };
    }
  }
}