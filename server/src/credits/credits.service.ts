import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';

@Injectable()
export class CreditsService {
  private supabase = getSupabaseClient();

  // 获取用户积分余额
  async getBalance(userId: string) {
    const { data, error } = await this.supabase
      .from('user_credits')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (error && error.code === 'PGRST116') {
      // 用户不存在积分记录，创建并赠送500积分
      await this.giftNewUser(userId);
      return { balance: 500 };
    }

    if (error) throw error;
    return { balance: data?.balance || 0 };
  }

  // 获取积分消耗明细
  async getLogs(userId: string, limit = 20) {
    const { data, error } = await this.supabase
      .from('credit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  }

  // 获取充值套餐列表
  async getPackages() {
    const { data, error } = await this.supabase
      .from('credit_packages')
      .select('*')
      .eq('is_active', true)
      .order('price', { ascending: true });

    if (error) throw error;
    return data;
  }

  // 消耗积分
  async consume(userId: string, amount: number, description: string, type: string) {
    // 1. 检查余额
    const balance = await this.getBalance(userId);
    if (balance.balance < amount) {
      return { success: false, message: '积分余额不足', balance: balance.balance };
    }

    // 2. 扣减余额
    const { error: updateError } = await this.supabase
      .from('user_credits')
      .update({ balance: balance.balance - amount, updated_at: new Date().toISOString() })
      .eq('user_id', userId);

    if (updateError) throw updateError;

    // 3. 记录日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        type: 'consume',
        amount: -amount,
        description,
      });

    if (logError) throw logError;

    return { success: true, balance: balance.balance - amount };
  }

  // 充值积分
  async recharge(userId: string, packageId: number) {
    // 1. 获取套餐信息
    const { data: packageData, error: packageError } = await this.supabase
      .from('credit_packages')
      .select('*')
      .eq('id', packageId)
      .single();

    if (packageError) throw packageError;

    // 2. 获取当前余额
    const balance = await this.getBalance(userId);

    // 3. 增加余额
    const { error: updateError } = await this.supabase
      .from('user_credits')
      .update({ 
        balance: balance.balance + packageData.credits, 
        updated_at: new Date().toISOString() 
      })
      .eq('user_id', userId);

    if (updateError) throw updateError;

    // 4. 记录日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        type: 'recharge',
        amount: packageData.credits,
        description: `充值${packageData.name}`,
      });

    if (logError) throw logError;

    return { 
      success: true, 
      balance: balance.balance + packageData.credits,
      packageName: packageData.name,
      credits: packageData.credits
    };
  }

  // 新用户赠送积分
  async giftNewUser(userId: string) {
    // 检查是否已有积分记录
    const { data, error } = await this.supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (data) {
      return { success: false, message: '用户已有积分记录', balance: data.balance };
    }

    // 创建积分记录（赠送500积分）
    const { error: createError } = await this.supabase
      .from('user_credits')
      .insert({
        user_id: userId,
        balance: 500,
      });

    if (createError) throw createError;

    // 记录日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        type: 'gift',
        amount: 500,
        description: '新用户赠送',
      });

    if (logError) throw logError;

    return { success: true, balance: 500 };
  }

  // 管理员赠送积分给指定用户
  async adminGrant(userId: string, amount: number, reason: string) {
    // 1. 获取当前余额
    const balance = await this.getBalance(userId);

    // 2. 增加余额（如果是新用户会自动创建记录并赠送500积分）
    const currentBalance = balance.balance || 0;
    const newBalance = currentBalance + amount;

    // 3. 更新或创建积分记录
    const { error: updateError } = await this.supabase
      .from('user_credits')
      .upsert({
        user_id: userId,
        balance: newBalance,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (updateError) throw updateError;

    // 4. 记录日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        type: 'admin_grant',
        amount: amount,
        description: reason || '管理员赠送',
      });

    if (logError) throw logError;

    return { 
      success: true, 
      balance: newBalance,
      granted: amount,
      reason: reason || '管理员赠送'
    };
  }
}