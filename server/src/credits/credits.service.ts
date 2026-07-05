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

  // 充值积分
  async recharge(userId: string, packageId: string) {
    // 1. 获取套餐信息（使用 UUID 字符串查询）
    const { data: packageData, error: packageError } = await this.supabase
      .from('credit_packages')
      .select('*')
      .eq('id', packageId)
      .single();

    if (packageError) {
      console.error('获取套餐失败:', packageError);
      throw packageError;
    }

    if (!packageData) {
      throw new Error('套餐不存在');
    }

    console.log('充值套餐:', packageData);

    // 2. 获取当前余额
    const balance = await this.getBalance(userId);
    console.log('当前余额:', balance);

    // 3. 检查用户积分记录是否存在
    const { data: existingCredit, error: checkError } = await this.supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (checkError && checkError.code === 'PGRST116') {
      // 用户积分记录不存在，创建新记录
      console.log('创建新积分记录...');
      const { error: createError } = await this.supabase
        .from('user_credits')
        .insert({
          user_id: userId,
          balance: packageData.credits,
        });

      if (createError) {
        console.error('创建积分记录失败:', createError);
        throw createError;
      }
    } else if (checkError) {
      console.error('检查积分记录失败:', checkError);
      throw checkError;
    } else {
      // 更新现有积分记录
      const newBalance = existingCredit.balance + packageData.credits;
      console.log('更新余额:', existingCredit.balance, '->', newBalance);
      
      const { error: updateError } = await this.supabase
        .from('user_credits')
        .update({ 
          balance: newBalance, 
          updated_at: new Date().toISOString() 
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error('更新余额失败:', updateError);
        throw updateError;
      }
    }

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

  // 消耗积分
  async consume(userId: string, amount: number, description: string, operationType?: string) {
    // 1. 获取当前余额
    const balance = await this.getBalance(userId);
    
    // 2. 检查余额是否足够
    if (balance.balance < amount) {
      return { 
        success: false, 
        message: '积分余额不足，请充值后继续使用',
        balance: balance.balance 
      };
    }
    
    // 3. 扣除积分
    const { error: updateError } = await this.supabase
      .from('user_credits')
      .update({ 
        balance: balance.balance - amount, 
        updated_at: new Date().toISOString() 
      })
      .eq('user_id', userId);
    
    if (updateError) throw updateError;
    
    // 4. 记录日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        type: 'consume',
        amount: -amount,
        description: description,
      });
    
    if (logError) throw logError;
    
    return { 
      success: true, 
      balance: balance.balance - amount,
      consumed: amount
    };
  }
}