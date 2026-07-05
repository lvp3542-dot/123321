import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

// 微信小程序配置（需要在环境变量中配置）
const WX_APPID = process.env.WX_APPID || '';
const WX_SECRET = process.env.WX_SECRET || '';

// 管理员 openid 列表（逗号分隔，需要在环境变量中配置）
const ADMIN_OPENIDS = (process.env.ADMIN_OPENIDS || '').split(',').filter(id => id.trim());

// 管理员手机号列表（逗号分隔，需要在环境变量中配置）
const ADMIN_PHONES = (process.env.ADMIN_PHONES || '13689132888').split(',').filter(phone => phone.trim());

// 设备限制配置
const MAX_ACCOUNTS_PER_DEVICE = 3; // 同一设备最多注册3个账号
const DEVICE_COOLDOWN_HOURS = 24; // 24小时冷却期

@Injectable()
export class AuthService {
  
  /**
   * 手机号登录（用于管理员或无微信环境）
   * 1. 根据手机号查找或创建用户
   * 2. 新用户赠送500积分
   * 3. 检查是否是管理员手机号
   */
  async phoneLogin(phone: string) {
    const client = getSupabaseClient();
    
    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      throw new BadRequestException('手机号格式不正确');
    }
    
    // 检查是否是管理员手机号
    const isAdminUser = ADMIN_PHONES.includes(phone);
    
    // 根据 phone 查找用户
    const { data: existingProfile, error: queryError } = await client
      .from('profiles')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();
    
    if (queryError) {
      console.error('Query profile error:', queryError);
    }
    
    // 如果用户不存在，创建新用户
    if (!existingProfile) {
      const { data: newProfile, error: createError } = await client
        .from('profiles')
        .insert({
          phone,
          nick_name: `用户${phone.slice(-4)}`,
          is_admin: isAdminUser,
          openid: `phone_${phone}`, // 用 phone 生成唯一 openid
        })
        .select()
        .single();
      
      if (createError) {
        console.error('Create profile error:', createError);
        throw new BadRequestException('创建用户失败: ' + createError.message);
      }
      
      // 新用户赠送500积分
      await this.giftNewUserCredits(newProfile.id, `phone_${phone}`);
      
      return {
        userId: newProfile.id,
        isNewUser: true,
        nickName: newProfile.nick_name,
        avatarUrl: newProfile.avatar_url,
        isAdmin: isAdminUser,
        openid: `phone_${phone}`,
        phone: phone,
        credits: 500,
      };
    }
    
    // 已存在用户，检查管理员身份
    if (isAdminUser && !existingProfile.is_admin) {
      await client
        .from('profiles')
        .update({ is_admin: true })
        .eq('id', existingProfile.id);
      console.log(`手机号 ${phone} 已更新为管理员`);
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
      openid: existingProfile.openid || `phone_${phone}`,
      phone: phone,
      credits: creditData?.balance || 0,
    };
  }
  
  /**
   * 微信小程序登录
   * 1. 用 code 换取 openid
   * 2. 根据 openid 查找或创建用户
   * 3. 新用户赠送500积分（每个 openid 只能获得一次）
   * 4. 校验设备ID，防止同一设备批量注册
   * 5. 返回用户信息和积分余额
   */
  async wxLogin(code: string, nickName?: string, avatarUrl?: string, deviceId?: string) {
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
      // 设备限制校验（防止同一设备批量注册薅积分）
      if (deviceId) {
        const deviceCheck = await this.checkDeviceLimit(client, deviceId);
        if (!deviceCheck.allowed) {
          throw new BadRequestException(deviceCheck.reason || '该设备注册次数过多，请24小时后再试');
        }
      }
      
      // 检查是否是管理员
      const isAdminUser = ADMIN_OPENIDS.includes(openid);
      
      const { data: newProfile, error: createError } = await client
        .from('profiles')
        .insert({
          openid,
          nick_name: nickName || '微信用户',
          avatar_url: avatarUrl,
          is_admin: isAdminUser, // 如果 openid 在管理员列表中，设置为管理员
          device_id: deviceId || null,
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
        isAdmin: isAdminUser,
        openid: openid, // 返回 openid，方便用户配置管理员
        credits: 500, // 新用户赠送积分
      };
    }
    
    // 4. 已存在用户，检查并更新管理员身份
    const isAdminUser = ADMIN_OPENIDS.includes(openid);
    if (isAdminUser && !existingProfile.is_admin) {
      // 如果 openid 在管理员列表中但当前不是管理员，更新为管理员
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
      openid: openid, // 返回 openid，方便用户配置管理员
      credits: creditData?.balance || 0,
    };
  }
  
  /**
   * 设备限制校验（防止同一设备批量注册）
   */
  private async checkDeviceLimit(client: any, deviceId: string): Promise<{ allowed: boolean; reason?: string }> {
    // 查询该设备已注册的账号数量
    const { data: deviceUsers, error } = await client
      .from('profiles')
      .select('id, created_at')
      .eq('device_id', deviceId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Check device limit error:', error);
      return { allowed: true }; // 查询失败时允许继续，避免阻塞正常用户
    }
    
    if (!deviceUsers || deviceUsers.length === 0) {
      return { allowed: true };
    }
    
    // 检查是否超过限制
    if (deviceUsers.length >= MAX_ACCOUNTS_PER_DEVICE) {
      // 检查最近一个账号是否在冷却期内
      const lastRegister = new Date(deviceUsers[0].created_at);
      const now = new Date();
      const hoursSinceLastRegister = (now.getTime() - lastRegister.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceLastRegister < DEVICE_COOLDOWN_HOURS) {
        console.warn(`设备限制触发: 设备 ${deviceId} 已注册 ${deviceUsers.length} 个账号`);
        return {
          allowed: false,
          reason: `该设备已注册 ${deviceUsers.length} 个账号，请${DEVICE_COOLDOWN_HOURS}小时后再试`,
        };
      }
      
      // 冷却期已过，允许继续
      return { allowed: true };
    }
    
    return { allowed: true };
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