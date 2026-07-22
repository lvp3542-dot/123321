import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { AdminGuard } from '../auth/admin.guard';

@Controller('feedback')
export class FeedbackController {
  constructor(private feedbackService: FeedbackService) {}

  // 用户提交反馈
  @Post()
  async submitFeedback(
    @Body() body: { userId: string; type: string; content: string }
  ) {
    try {
      const feedback = await this.feedbackService.submitFeedback(
        body.userId,
        body.type,
        body.content
      );
      return {
        code: 200,
        msg: '提交成功',
        data: feedback,
      };
    } catch (error) {
      console.error('提交反馈失败:', error);
      return {
        code: 500,
        msg: '提交失败',
        data: null,
      };
    }
  }

  // 用户查看自己的反馈
  @Get('my')
  async getUserFeedbacks(@Query('userId') userId: string) {
    try {
      const feedbacks = await this.feedbackService.getUserFeedbacks(userId);
      return {
        code: 200,
        msg: '查询成功',
        data: feedbacks,
      };
    } catch (error) {
      console.error('查询反馈失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }

  // 管理员查看所有反馈
  @Get('all')
  @UseGuards(AdminGuard)
  async getAllFeedbacks(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    try {
      const result = await this.feedbackService.getAllFeedbacks(page, limit);
      return {
        code: 200,
        msg: '查询成功',
        data: result,
      };
    } catch (error) {
      console.error('查询反馈失败:', error);
      return {
        code: 500,
        msg: '查询失败',
        data: null,
      };
    }
  }

  // 管理员处理反馈
  @Post('handle')
  @UseGuards(AdminGuard)
  async handleFeedback(
    @Body() body: { feedbackId: number; status: string; reply?: string }
  ) {
    try {
      const feedback = await this.feedbackService.handleFeedback(
        body.feedbackId,
        body.status,
        body.reply
      );
      return {
        code: 200,
        msg: '处理成功',
        data: feedback,
      };
    } catch (error) {
      console.error('处理反馈失败:', error);
      return {
        code: 500,
        msg: '处理失败',
        data: null,
      };
    }
  }
}