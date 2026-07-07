import { Controller, Post, Body, Get, Query, Request, UseGuards, HttpException, HttpStatus } from '@nestjs/common';
import { ChatService } from './chat.service';
import { AIRateLimitGuard, RateLimitGuard } from '@/security/security.guard';
import { UserAuthGuard } from '../auth/user-auth.guard';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // 发送消息（对话接口）- AI接口严格限流 + 登录验证
  @Post('message')
  @UseGuards(UserAuthGuard, AIRateLimitGuard) // 登录验证 + AI接口每分钟最多5次
  async sendMessage(
    @Body() body: { userId: string; message: string; sessionId?: string; context?: any },
    @Request() req: any
  ) {
    try {
      const userId = body.userId || req.userId;
      
      // 参数校验
      if (!body.message || body.message.trim().length === 0) {
        throw new HttpException({ code: 400, msg: '消息内容不能为空', data: null }, HttpStatus.BAD_REQUEST);
      }
      if (body.message.length > 2000) {
        throw new HttpException({ code: 400, msg: '消息内容不能超过2000字符', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      console.log('收到对话请求:', { userId, message: body.message.substring(0, 50) });
      return this.chatService.processMessage(userId, body.message.trim(), body.sessionId, body.context);
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '对话处理失败：' + (error.message || '服务器错误'), data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 语音识别后发送消息 - 同样需要限流 + 登录验证
  @Post('voice')
  @UseGuards(UserAuthGuard, AIRateLimitGuard)
  async sendVoiceMessage(
    @Body() body: { userId: string; audioBase64: string; sessionId?: string },
    @Request() req: any
  ) {
    try {
      const userId = body.userId || req.userId;
      
      if (!body.audioBase64 || body.audioBase64.length < 100) {
        throw new HttpException({ code: 400, msg: '音频数据无效', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      return this.chatService.processVoiceMessage(userId, body.audioBase64, body.sessionId);
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '语音处理失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 获取对话历史 - 登录验证
  @Get('history')
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async getHistory(
    @Query('userId') userId: string,
    @Query('sessionId') sessionId: string,
    @Query('limit') limit: number,
    @Request() req: any
  ) {
    try {
      const finalUserId = userId || req.userId;
      const safeLimit = Math.min(Math.max(limit || 50, 1), 200); // 限制1-200条
      return this.chatService.getHistory(finalUserId, sessionId, safeLimit);
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '获取历史失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 清除对话历史 - 登录验证
  @Post('clear')
  @UseGuards(UserAuthGuard)
  async clearHistory(
    @Body() body: { userId: string; sessionId: string },
    @Request() req: any
  ) {
    try {
      const userId = body.userId || req.userId;
      return this.chatService.clearHistory(userId, body.sessionId);
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '清除历史失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 快捷操作（隐患录入、培训录入、查询等）- 登录验证
  @Post('action')
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async executeAction(
    @Body() body: { userId: string; action: string; data?: any },
    @Request() req: any
  ) {
    try {
      const userId = body.userId || req.userId;
      
      if (!body.action) {
        throw new HttpException({ code: 400, msg: 'action参数必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      return this.chatService.executeQuickAction(userId, body.action, body.data);
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '快捷操作失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}