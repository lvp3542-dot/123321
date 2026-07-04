import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { CreditsService } from './credits.service';

@Controller('credits')
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  // 获取用户积分余额
  @Get('balance')
  async getBalance(@Request() req: any) {
    const userId = req.user?.id || 'test-user-id';
    return this.creditsService.getBalance(userId);
  }

  // 获取积分消耗明细
  @Get('logs')
  async getLogs(@Request() req: any) {
    const userId = req.user?.id || 'test-user-id';
    return this.creditsService.getLogs(userId);
  }

  // 获取充值套餐列表
  @Get('packages')
  async getPackages() {
    return this.creditsService.getPackages();
  }

  // 消耗积分
  @Post('consume')
  async consume(
    @Body() body: { amount: number; description: string; type: string },
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.creditsService.consume(userId, body.amount, body.description, body.type);
  }

  // 充值积分（模拟，实际需要对接支付）
  @Post('recharge')
  async recharge(
    @Body() body: { packageId: number },
    @Request() req: any
  ) {
    const userId = req.user?.id || 'test-user-id';
    return this.creditsService.recharge(userId, body.packageId);
  }

  // 新用户注册赠送积分
  @Post('gift')
  async gift(@Request() req: any) {
    const userId = req.user?.id || 'test-user-id';
    return this.creditsService.giftNewUser(userId);
  }

  // 管理员赠送积分给指定用户
  @Post('admin/grant')
  async adminGrant(
    @Body() body: { userId: string; amount: number; reason: string }
  ) {
    return this.creditsService.adminGrant(body.userId, body.amount, body.reason);
  }
}