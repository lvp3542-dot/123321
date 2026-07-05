import { Controller, Post, Body, HttpCode, HttpStatus, Get, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 微信小程序登录
   * 前端调用 wx.login() 获取 code，发送到后端
   * 后端自动完成注册/登录
   */
  @Post('wechat-login')
  @HttpCode(HttpStatus.OK)
  async wxLogin(@Body() body: { code: string }) {
    const result = await this.authService.wxLogin(body.code);
    return { code: 200, msg: '登录成功', data: result };
  }

  /**
   * 更新用户资料（昵称）
   */
  @Post('update-profile')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@Body() body: { userId: string; nickName: string }) {
    const result = await this.authService.updateProfile(body.userId, body.nickName);
    return { code: 200, msg: '更新成功', data: result };
  }

  /**
   * 上传头像
   */
  @Post('upload-avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('avatar'))
  async uploadAvatar(@UploadedFile() file: Express.Multer.File, @Body() body: { userId: string }) {
    const userId = body.userId || process.env.DEFAULT_USER_ID || '';
    const result = await this.authService.uploadAvatar(userId, file);
    return { code: 200, msg: '上传成功', data: result };
  }

  /**
   * 验证用户身份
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