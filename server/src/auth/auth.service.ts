import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

// 微信小程序配置（需要在环境变量中配置）
const WX_APPID = process.env.WX_APPID || '';
const WX_SECRET = process.env.WX_SECRET || '';

@Injectable()
export class AuthService {
  
  /**
   * 微信小程序登录
   * 1. 用 code 换取 openid
   * 2. 根据 openid 查找或创建用户
   * 3. 新用户赠送500积分（每个 openid 只能获得一次）
   * 4. 返回用户信息和积分余额
   */
  async wxLogin(code: string, nickName?: string, avatarUrl?: string) {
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
    
    // 3. 如果用户不存在，创建新用户并赠送积分
    if (!existingProfile) {
      const { data: newProfile, error: createError } = await client
        .from('profiles')
        .insert({
          openid,
          nick_name: nickName || '微信用户',
          avatar_url: avatarUrl,
          is_admin: false,
        })
        .select()
        .single();
      
      if (createError) {
        console.error('Create profile error:', createError);
        throw new BadRequestException('创建用户失败');
      }
      
      // 新用户赠送500积分（每个 openid 只能获得一次）
      await this.giftNewUserCredits(newProfile.id, openid);
      
      return {
        userId: newProfile.id,
        isNewUser: true,
        nickName: newProfile.nick_name,
        avatarUrl: newProfile.avatar_url,
        isAdmin: false,
        credits: 500, // 新用户赠送积分
      };
    }
    
    // 4. 已存在用户，获取积分余额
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
      isAdmin: existingProfile.is_admin || false,
      credits: creditData?.balance || 0,
    };
  }
  
  /**
   * 调用微信 API 获取 openid
   */
  private async getWxOpenid(code: string): Promise<string> {
    if (!WX_APPID || !WX_SECRET) {
      // 开发环境：使用 code 作为模拟 openid
      console.warn('微信配置未设置，使用 code 作为模拟 openid');
      return `mock_openid_${code}`;
    }
    
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APPID}&secret=${WX_SECRET}&js_code=${code}&grant_type=authorization_code`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.errcode) {
      console.error('微信登录错误:', data);
      throw new UnauthorizedException('微信登录失败: ' + data.errmsg);
    }
    
    return data.openid;
  }
  
  /**
   * 新用户赠送积分（每个 openid 只能获得一次）
   */
  private async giftNewUserCredits(userId: string, openid: string) {
    const client = getSupabaseClient();
    
    // 检查是否已经赠送过（防止重复）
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
    
    // 记录赠送日志（标记 openid，防止用不同 userId 刷）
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