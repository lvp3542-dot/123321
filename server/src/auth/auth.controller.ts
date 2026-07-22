import { Controller, Post, Body, HttpCode, HttpStatus, Get, Query, UseInterceptors, UploadedFile, HttpException, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service';
import { UserAuthGuard } from './user-auth.guard';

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
    try {
      // 参数校验
      if (!body.code || body.code.length < 10) {
        throw new HttpException({ code: 400, msg: '微信登录code无效', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.authService.wxLogin(body.code);
      return { code: 200, msg: '登录成功', data: result };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '登录失败：' + (error.message || '服务器错误'), data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 更新用户资料（昵称）- 需要登录验证
   */
  @Post('update-profile')
  @HttpCode(HttpStatus.OK)
  @UseGuards(UserAuthGuard)
  async updateProfile(@Body() body: { userId: string; nickName: string }) {
    try {
      // 参数校验
      if (!body.nickName || body.nickName.length > 20) {
        throw new HttpException({ code: 400, msg: '昵称不能为空且不超过20字符', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.authService.updateProfile(body.userId, body.nickName);
      return { code: 200, msg: '更新成功', data: result };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '更新失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 上传头像 - 需要登录验证
   */
  @Post('upload-avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('avatar'))
  @UseGuards(UserAuthGuard)
  async uploadAvatar(@UploadedFile() file: Express.Multer.File, @Body() body: { userId: string }) {
    try {
      // 文件校验
      if (!file) {
        throw new HttpException({ code: 400, msg: '请上传头像文件', data: null }, HttpStatus.BAD_REQUEST);
      }
      // 文件大小限制（2MB）
      if (file.size > 2 * 1024 * 1024) {
        throw new HttpException({ code: 400, msg: '头像文件不能超过2MB', data: null }, HttpStatus.BAD_REQUEST);
      }
      // 文件类型校验
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.mimetype)) {
        throw new HttpException({ code: 400, msg: '只支持JPEG/PNG/GIF/WebP格式', data: null }, HttpStatus.BAD_REQUEST);
      }
      
      const userId = body.userId;
      const result = await this.authService.uploadAvatar(userId, file);
      return { code: 200, msg: '上传成功', data: result };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '上传失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 验证用户身份
   */
  @Get('verify')
  async verifyUser(@Query('userId') userId: string) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: 'userId参数必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const isValid = await this.authService.verifyUser(userId);
      return { code: 200, msg: '验证成功', data: { valid: isValid } };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '验证失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 获取用户信息
   */
  @Get('user-info')
  async getUserInfo(@Query('userId') userId: string) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: 'userId参数必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const userInfo = await this.authService.getUserInfo(userId);
      return { code: 200, msg: '获取成功', data: userInfo };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '获取失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * 检查是否是管理员
   */
  @Get('check-admin')
  async checkAdmin(@Query('userId') userId: string) {
    try {
      if (!userId) {
        throw new HttpException({ code: 400, msg: 'userId参数必填', data: null }, HttpStatus.BAD_REQUEST);
      }
      const isAdmin = await this.authService.checkAdmin(userId);
      return { code: 200, msg: '检查成功', data: { isAdmin } };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ code: 500, msg: '检查失败', data: null }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}