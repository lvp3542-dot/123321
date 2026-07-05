import { Controller, Post, Body, HttpCode, HttpStatus, Get, Query } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 微信小程序登录
   * 前端调用 wx.login() 获取 code，然后发送到后端
   * 后端用 code 换取 openid，自动注册/登录
   * 同时校验设备ID，防止同一设备批量注册
   */
  @Post('wechat-login')
  @HttpCode(HttpStatus.OK)
  async wxLogin(
    @Body() body: { 
      code: string; 
      nickName?: string; 
      avatarUrl?: string;
      deviceId?: string; // 设备ID，用于防批量注册
    }
  ) {
    const result = await this.authService.wxLogin(
      body.code, 
      body.nickName, 
      body.avatarUrl,
      body.deviceId
    );
    return { code: 200, msg: '登录成功', data: result };
  }

  /**
   * 验证用户身份
   * 前端每次请求携带 userId，后端验证是否有效
   */
  @Get('verify')
  async verifyUser(@Query('userId') userId: string) {
    const isValid = await this.authService.verifyUser(userId);
    return { code: 200, msg: '验证成功', data: { valid: isValid } };
  }

  /**
   * 获取用户信息
   */
  @Get('user-info')
  async getUserInfo(@Query('userId') userId: string) {
    const userInfo = await this.authService.getUserInfo(userId);
    return { code: 200, msg: '获取成功', data: userInfo };
  }

  /**
   * 检查是否是管理员
   */
  @Get('check-admin')
  async checkAdmin(@Query('userId') userId: string) {
    const isAdmin = await this.authService.checkAdmin(userId);
    return { code: 200, msg: '检查成功', data: { isAdmin } };
  }
}