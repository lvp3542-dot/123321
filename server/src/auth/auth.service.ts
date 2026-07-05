import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

// 微信小程序配置
const WX_APPID = process.env.WX_APPID || '';
const WX_SECRET = process.env.WX_SECRET || '';

// 管理员 openid 列表（逗号分隔）
const ADMIN_OPENIDS = (process.env.ADMIN_OPENIDS || '').split(',').filter(id => id.trim());

@Injectable()
export class AuthService {
  
  /**
   * 微信小程序登录
   * 1. 用 code 换取 openid
   * 2. 根据 openid 查找或创建用户
   * 3. 新用户赠送500积分
   * 4. 返回用户信息和积分余额
   */
  async wxLogin(code: string) {
    const client = getSupabaseClient();
    
    // 1. 调用微信 API 获取 openid
    const openid = await this.getWxOpenid(code);
    
    // 2. 根据 openid 查找用户
    const { data: existingProfile, error: queryError } = await client
      .from('profiles')
      .select('*')
      .eq('openid', openid)
      .maybeSingle();
    
    if (queryError) {
      console.error('Query profile error:', queryError);
    }
    
    // 3. 如果用户不存在，创建新用户
    if (!existingProfile) {
      // 检查是否是管理员
      const isAdminUser = ADMIN_OPENIDS.includes(openid);
      
      const { data: newProfile, error: createError } = await client
        .from('profiles')
        .insert({
          openid,
          nick_name: '微信用户',
          is_admin: isAdminUser,
        })
        .select()
        .single();
      
      if (createError) {
        console.error('Create profile error:', createError);
        throw new BadRequestException('创建用户失败: ' + createError.message);
      }
      
      // 新用户赠送500积分
      await this.giftNewUserCredits(newProfile.id, openid);
      
      return {
        userId: newProfile.id,
        isNewUser: true,
        nickName: newProfile.nick_name,
        avatarUrl: newProfile.avatar_url,
        isAdmin: isAdminUser,
        openid: openid,
        credits: 500,
      };
    }
    
    // 4. 已存在用户，检查并更新管理员身份
    const isAdminUser = ADMIN_OPENIDS.includes(openid);
    if (isAdminUser && !existingProfile.is_admin) {
      await client
        .from('profiles')
        .update({ is_admin: true })
        .eq('id', existingProfile.id);
      console.log(`用户 ${openid} 已更新为管理员`);
    }
    
    // 获取积分余额
    const { data: creditData } = await client
      .from('user_credits')
      .select('balance')
      .eq('user_id', existingProfile.id)
      .maybeSingle();
    
    return {
      userId: existingProfile.id,
      isNewUser: false,
      nickName: existingProfile.nick_name,
      avatarUrl: existingProfile.avatar_url,
      isAdmin: isAdminUser || existingProfile.is_admin || false,
      openid: openid,
      credits: creditData?.balance || 0,
    };
  }
  
  /**
   * 更新用户资料
   */
  async updateProfile(userId: string, nickName: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('profiles')
      .update({ nick_name: nickName })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      throw new BadRequestException('更新失败: ' + error.message);
    }
    
    return {
      userId: data.id,
      nickName: data.nick_name,
    };
  }
  
  /**
   * 上传头像
   */
  async uploadAvatar(userId: string, file: Express.Multer.File) {
    const client = getSupabaseClient();
    
    // 上传到 Supabase Storage
    const fileName = `avatars/${userId}/${Date.now()}_${file.originalname}`;
    
    const { data: uploadData, error: uploadError } = await client.storage
      .from('avatars')
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });
    
    if (uploadError) {
      throw new BadRequestException('头像上传失败: ' + uploadError.message);
    }
    
    // 获取公开 URL
    const { data: urlData } = client.storage
      .from('avatars')
      .getPublicUrl(uploadData.path);
    
    const avatarUrl = urlData.publicUrl;
    
    // 更新用户头像 URL
    await client
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', userId);
    
    return {
      avatarUrl,
    };
  }
  
  /**
   * 调用微信 API 获取 openid
   */
  private async getWxOpenid(code: string): Promise<string> {
    if (!WX_APPID || !WX_SECRET) {
      console.warn('微信配置未设置，使用 code 作为模拟 openid');
      return `mock_openid_${code}`;
    }
    
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APPID}&secret=${WX_SECRET}&js_code=${code}&grant_type=authorization_code`;
    
    console.log('Calling WeChat API with APPID:', WX_APPID);
    
    const response = await fetch(url);
    const data = await response.json();
    
    console.log('WeChat API response:', JSON.stringify(data));
    
    if (data.errcode) {
      console.error('微信登录错误:', data);
      throw new UnauthorizedException('微信登录失败: ' + data.errmsg);
    }
    
    return data.openid;
  }
  
  /**
   * 新用户赠送积分
   */
  private async giftNewUserCredits(userId: string, openid: string) {
    const client = getSupabaseClient();
    
    // 检查是否已经赠送过
    const { data: existingGift } = await client
      .from('credit_logs')
      .select('*')
      .eq('description', `新用户赠送（openid: ${openid}）`)
      .maybeSingle();
    
    if (existingGift) {
      console.log('该 openid 已获得新用户赠送，跳过');
      return;
    }
    
    // 创建积分记录
    await client.from('user_credits').upsert({
      user_id: userId,
      balance: 500,
    }, { onConflict: 'user_id' });
    
    // 记录赠送日志
    await client.from('credit_logs').insert({
      user_id: userId,
      type: 'new_user_gift',
      amount: 500,
      description: `新用户赠送（openid: ${openid}）`,
    });
  }
  
  /**
   * 验证用户身份
   */
  async verifyUser(userId: string): Promise<boolean> {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();
    
    return !!data;
  }
  
  /**
   * 获取用户信息
   */
  async getUserInfo(userId: string) {
    const client = getSupabaseClient();
    
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    
    if (profileError || !profile) {
      throw new UnauthorizedException('用户不存在');
    }
    
    const { data: creditData } = await client
      .from('user_credits')
      .select('balance')
      .eq('user_id', userId)
      .maybeSingle();
    
    return {
      userId: profile.id,
      nickName: profile.nick_name,
      avatarUrl: profile.avatar_url,
      isAdmin: profile.is_admin || false,
      openid: profile.openid,
      credits: creditData?.balance || 0,
    };
  }
  
  /**
   * 检查是否是管理员
   */
  async checkAdmin(userId: string): Promise<boolean> {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .maybeSingle();
    
    return data?.is_admin === true;
  }
}