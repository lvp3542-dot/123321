import { Controller, Get, Post, Body, Query, Param, Request } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AuthService } from '../auth/auth.service';

@Controller('admin')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private authService: AuthService
  ) {}

  // 验证管理员身份
  private async verifyAdmin(userId: string) {
    const isAdmin = await this.authService.checkAdmin(userId);
    if (!isAdmin) {
      throw new Error('需要管理员权限');
    }
    return true;
  }

  // 获取用户列表
  @Get('users')
  async getUsers(
    @Query('userId') userId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    try {
      await this.verifyAdmin(userId);
      const result = await this.adminService.getAllUsers(page, limit);
      return { code: 200, msg: 'success', data: result };
    } catch (error) {
      console.error('获取用户列表失败:', error);
      return { code: 500, msg: error instanceof Error ? error.message : '获取失败' };
    }
  }

  // 搜索用户
  @Get('users/search')
  async searchUsers(
    @Query('userId') userId: string,
    @Query('keyword') keyword: string
  ) {
    try {
      await this.verifyAdmin(userId);
      const users = await this.adminService.searchUsers(keyword);
      return { code: 200, msg: 'success', data: users };
    } catch (error) {
      console.error('搜索用户失败:', error);
      return { code: 500, msg: error instanceof Error ? error.message : '搜索失败' };
    }
  }

  // 设置/取消管理员
  @Post('users/:id/admin')
  async setAdmin(
    @Param('id') targetUserId: string,
    @Body() body: { userId: string; isAdmin: boolean }
  ) {
    try {
      await this.verifyAdmin(body.userId);
      await this.adminService.setAdmin(targetUserId, body.isAdmin);
      return { code: 200, msg: '操作成功' };
    } catch (error) {
      console.error('设置管理员失败:', error);
      return { code: 500, msg: error instanceof Error ? error.message : '操作失败' };
    }
  }

  // 赠送积分
  @Post('users/:id/credits')
  async giftCredits(
    @Param('id') targetUserId: string,
    @Body() body: { userId: string; amount: number; reason: string }
  ) {
    try {
      await this.verifyAdmin(body.userId);
      const result = await this.adminService.giftCredits(targetUserId, body.amount, body.reason);
      return { code: 200, msg: '赠送成功', data: result };
    } catch (error) {
      console.error('赠送积分失败:', error);
      return { code: 500, msg: error instanceof Error ? error.message : '赠送失败' };
    }
  }

  // 获取统计数据
  @Get('statistics')
  async getStatistics(@Query('userId') userId: string) {
    try {
      await this.verifyAdmin(userId);
      const stats = await this.adminService.getStatistics();
      return { code: 200, msg: 'success', data: stats };
    } catch (error) {
      console.error('获取统计失败:', error);
      return { code: 500, msg: error instanceof Error ? error.message : '获取失败' };
    }
  }
}