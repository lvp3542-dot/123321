import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { CreditsService } from './credits.service';

@Controller('credits')
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  // 获取用户积分余额
  @Get('balance')
  async getBalance(@Request() req: any) {
    // 使用测试用户 UUID（需要确保 profiles 表中有此用户）
    const userId = req.user?.id || req.query?.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
    return this.creditsService.getBalance(userId);
  }

  // 获取积分消耗明细
  @Get('logs')
  async getLogs(@Request() req: any) {
    const userId = req.user?.id || req.query?.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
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
    @Body() body: { amount: number; description: string; type: string; userId?: string },
    @Request() req: any
  ) {
    const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
    return this.creditsService.consume(userId, body.amount, body.description, body.type);
  }

  // 充值积分（模拟，实际需要对接支付）
  @Post('recharge')
  async recharge(
    @Body() body: { packageId: string; userId?: string },
    @Request() req: any
  ) {
    const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
    return this.creditsService.recharge(userId, body.packageId);
  }

  // 新用户注册赠送积分
  @Post('gift')
  async gift(@Body() body: { userId?: string }, @Request() req: any) {
    const userId = req.user?.id || body.userId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
    return this.creditsService.giftNewUser(userId);
  }

}