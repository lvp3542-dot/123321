import { Controller, Post, Body, Get, Query, Request, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { AIRateLimitGuard, RateLimitGuard } from '@/security/security.guard';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // 发送消息（对话接口）- AI接口严格限流
  @Post('message')
  @UseGuards(AIRateLimitGuard) // AI接口每分钟最多5次（成本高）
  async sendMessage(
    @Body() body: { userId: string; message: string; sessionId?: string; context?: any },
    @Request() req: any
  ) {
    const userId = body.userId || req.user?.id || 'test-user-id';
    console.log('收到对话请求:', { userId, message: body.message });
    return this.chatService.processMessage(userId, body.message, body.sessionId, body.context);
  }

  // 语音识别后发送消息 - 同样需要限流
  @Post('voice')
  @UseGuards(AIRateLimitGuard)
  async sendVoiceMessage(
    @Body() body: { audioBase64: string; sessionId?: string },
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.chatService.processVoiceMessage(userId, body.audioBase64, body.sessionId);
  }

  // 获取对话历史
  @Get('history')
  @UseGuards(RateLimitGuard) // 普通限流
  async getHistory(
    @Query('sessionId') sessionId: string,
    @Query('limit') limit: number,
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.chatService.getHistory(userId, sessionId, limit || 50);
  }

  // 清除对话历史
  @Post('clear')
  async clearHistory(
    @Body() body: { sessionId: string },
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.chatService.clearHistory(userId, body.sessionId);
  }

  // 快捷操作（隐患录入、培训录入、查询等）
  @Post('action')
  @UseGuards(RateLimitGuard)
  async executeAction(
    @Body() body: { action: string; data?: any },
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.chatService.executeQuickAction(userId, body.action, body.data);
  }
}