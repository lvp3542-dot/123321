import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  /**
   * 获取用户信息
   */
  @Get()
  async getProfile(@Query('userId') userId: string) {
    const profile = await this.profilesService.getProfile(userId);
    return { data: profile };
  }

  /**
   * 更新用户信息
   */
  @Post('update')
  async updateProfile(
    @Body() body: { userId: string; nickName?: string; avatarUrl?: string }
  ) {
    const { userId, nickName, avatarUrl } = body;
    const profile = await this.profilesService.updateProfile(userId, { nickName, avatarUrl });
    return { data: profile, message: '更新成功' };
  }

  /**
   * 更新企业信息
   */
  @Post('organization')
  async updateOrganization(
    @Body() body: { userId: string; enterpriseId?: string; mineId?: string }
  ) {
    const { userId, enterpriseId, mineId } = body;
    const profile = await this.profilesService.updateOrganization(userId, { enterpriseId, mineId });
    return { data: profile, message: '企业信息更新成功' };
  }
}