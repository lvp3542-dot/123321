import { Controller, Get, Post, Body, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { CreditsService } from './credits.service';
import { RateLimitGuard } from '@/security/security.guard';
import { UserAuthGuard } from '../auth/user-auth.guard';

@Controller('credits')
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  // 获取用户积分余额 - 需要登录验证
  @Get('balance')
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async getBalance(@Request() req: any, @Query('userId') userId?: string) {
    try {
      const finalUserId = userId || req.userId;
      if (!finalUserId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.creditsService.getBalance(finalUserId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('积分余额查询失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: { balance: 0 } }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 获取积分消耗明细 - 需要登录验证 + 分页
  @Get('logs')
  @UseGuards(UserAuthGuard, RateLimitGuard)
  async getLogs(
    @Request() req: any,
    @Query('userId') userId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    try {
      const finalUserId = userId || req.userId;
      if (!finalUserId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      // 分页参数
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
      
      const result = await this.creditsService.getLogs(finalUserId, safePage, safeLimit);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('积分日志查询失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: [] }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 获取充值套餐列表 - 无需登录（公开）
  @Get('packages')
  async getPackages() {
    try {
      const result = await this.creditsService.getPackages();
      return { code: 200, msg: '查询成功', data: result };
    } catch (error: any) {
      console.error('套餐查询失败:', error);
      throw new HttpException({ code: 500, msg: error?.message || '查询失败', data: [] }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 消耗积分 - 要登录验证
  @Post('consume')
  @UseGuards(UserAuthGuard)
  async consume(
    @Body() body: { amount: number; description: string; type: string; userId?: string },
    @Request() req: any
  ) {
    try {
      // 参数校验
      if (!body.amount || body.amount <= 0 || body.amount > 1000) {
        throw new HttpException({ code: 400, msg: '积分数量无效（1-1000）', data: null }, HttpStatus.BAD_REQUEST);
      }
      if (!body.type) {
        throw new HttpException({ code: 400, msg: '消耗类型必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const userId = body.userId || req.userId;
      if (!userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.creditsService.consume(userId, body.amount, body.description, body.type);
      return { code: 200, msg: result.success ? '消耗成功' : result.message, data: result };
    } catch (error: any) {
      console.error('积分消耗失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '消耗失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 充值积分 - 要登录验证
  @Post('recharge')
  @UseGuards(UserAuthGuard)
  async recharge(
    @Body() body: { packageId: string; userId?: string },
    @Request() req: any
  ) {
    try {
      // 参数校验
      if (!body.packageId) {
        throw new HttpException({ code: 400, msg: '缺少套餐ID', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const userId = body.userId || req.userId;
      if (!userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.creditsService.recharge(userId, body.packageId);
      return { code: 200, msg: '充值成功', data: result };
    } catch (error: any) {
      console.error('充值失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '充值失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // 新用户注册赠送积分 - 无需登录（注册时调用）
  @Post('gift')
  async gift(@Body() body: { userId: string }) {
    try {
      if (!body.userId) {
        throw new HttpException({ code: 400, msg: '用户ID必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.creditsService.giftNewUser(body.userId);
      return { code: 200, msg: result.message, data: result };
    } catch (error: any) {
      console.error('赠送积分失败:', error);
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: error?.message || '赠送失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}