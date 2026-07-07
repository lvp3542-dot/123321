import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { CreditsService } from './credits.service';
import { RateLimitGuard } from '@/security/security.guard';

@Controller('credits')
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  // 获取用户积分余额
  @Get('balance')
  @UseGuards(RateLimitGuard)
  async getBalance(@Request() req: any, @Body() body?: { userId?: string }) {
    try {
      const userId = req.user?.id || req.query?.userId || body?.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      const result = await this.creditsService.getBalance(userId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('积分余额查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: { balance: 0 } };
    }
  }

  // 获取积分消耗明细
  @Get('logs')
  @UseGuards(RateLimitGuard)
  async getLogs(@Request() req: any, @Body() body?: { userId?: string }) {
    try {
      const userId = req.user?.id || req.query?.userId || body?.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      const result = await this.creditsService.getLogs(userId);
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('积分日志查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: [] };
    }
  }

  // 获取充值套餐列表
  @Get('packages')
  async getPackages() {
    try {
      const result = await this.creditsService.getPackages();
      return { code: 200, msg: '查询成功', data: result };
    } catch (error) {
      console.error('套餐查询失败:', error);
      return { code: 500, msg: error?.message || '查询失败', data: [] };
    }
  }

  // 消耗积分
  @Post('consume')
  async consume(
    @Body() body: { amount: number; description: string; type: string; userId?: string },
    @Request() req: any
  ) {
    try {
      if (!body.amount || body.amount <= 0) {
        return { code: 400, msg: '积分数量无效', data: null };
      }
      const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      const result = await this.creditsService.consume(userId, body.amount, body.description, body.type);
      return { code: 200, msg: result.success ? '消耗成功' : result.message, data: result };
    } catch (error) {
      console.error('积分消耗失败:', error);
      return { code: 500, msg: error?.message || '消耗失败', data: null };
    }
  }

  // 充值积分（模拟，实际需要对接支付）
  @Post('recharge')
  async recharge(
    @Body() body: { packageId: string; userId?: string },
    @Request() req: any
  ) {
    try {
      if (!body.packageId) {
        return { code: 400, msg: '缺少套餐ID', data: null };
      }
      const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      const result = await this.creditsService.recharge(userId, body.packageId);
      return { code: 200, msg: '充值成功', data: result };
    } catch (error) {
      console.error('充值失败:', error);
      return { code: 500, msg: error?.message || '充值失败', data: null };
    }
  }

  // 新用户注册赠送积分
  @Post('gift')
  async gift(@Body() body: { userId?: string }, @Request() req: any) {
    try {
      const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
      const result = await this.creditsService.giftNewUser(userId);
      return { code: 200, msg: result.message, data: result };
    } catch (error) {
      console.error('赠送积分失败:', error);
      return { code: 500, msg: error?.message || '赠送失败', data: null };
    }
  }
}