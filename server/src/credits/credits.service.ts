import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';
import { CacheService } from '@/cache/cache.service';

@Injectable()
export class CreditsService {
  private supabase = getSupabaseClient();

  constructor(private cacheService: CacheService) {}

  // 获取用户积分余额（加缓存）
  async getBalance(userId: string) {
    // 1. 先查缓存
    const cacheKey = `balance:${userId}`;
    const cached = this.cacheService.get<{ balance: number }>(cacheKey);
    if (cached) {
      return cached;
    }

    // 2. 缓存不存在，查数据库
    const { data, error } = await this.supabase
      .from('user_credits')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (error && error.code === 'PGRST116') {
      // 用户不存在积分记录，创建并赠送500积分
      await this.giftNewUser(userId);
      const result = { balance: 500 };
      // 缓存结果
      this.cacheService.set(cacheKey, result);
      return result;
    }

    if (error) throw error;
    
    const result = { balance: data?.balance || 0 };
    // 3. 缓存结果（1分钟有效期）
    this.cacheService.set(cacheKey, result);
    return result;
  }

  // 获取积分消耗明细（分页）
  async getLogs(userId: string, page: number = 1, limit: number = 20) {
    const offset = (page - 1) * limit;
    const { data, error, count } = await this.supabase
      .from('credit_logs')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return {
      items: data,
      total: count || 0,
      page,
      limit,
      hasMore: (count || 0) > offset + limit
    };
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

    // 5. 清除缓存（确保下次查询获取最新数据）
    this.cacheService.delete(`balance:${userId}`);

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

  // 消耗积分（扣除后清除缓存）
  async consume(userId: string, amount: number, description: string, operationType?: string) {
    // 1. 获取当前余额（不走缓存，确保数据准确）
    const { data, error: balanceError } = await this.supabase
      .from('user_credits')
      .select('balance')
      .eq('user_id', userId)
      .single();
    
    if (balanceError && balanceError.code !== 'PGRST116') throw balanceError;
    const currentBalance = data?.balance || 0;
    
    // 2. 检查余额是否足够
    if (currentBalance < amount) {
      return { 
        success: false, 
        message: '积分余额不足，请充值后继续使用',
        balance: currentBalance 
      };
    }
    
    // 3. 扣除积分
    const { error: updateError } = await this.supabase
      .from('user_credits')
      .update({ 
        balance: currentBalance - amount, 
        updated_at: new Date().toISOString() 
      })
      .eq('user_id', userId);
    
    if (updateError) throw updateError;
    
    // 4. 清除缓存（确保下次查询获取最新数据）
    this.cacheService.delete(`balance:${userId}`);
    
    // 5. 记录日志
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
      balance: currentBalance - amount,
      consumed: amount
    };
  }
}