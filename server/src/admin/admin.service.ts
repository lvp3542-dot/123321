import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class AdminService {
  private supabase = getSupabaseClient();

  constructor(private configService: ConfigService) {}

  // 获取所有用户列表（修复N+1问题：一次性查询所有用户积分）
  async getAllUsers(page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    // 1. 查询用户列表
    const { data, error, count } = await this.supabase
      .from('profiles')
      .select('id, nick_name, avatar_url, is_admin, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    
    // 2. 一次性批量查询所有用户积分（避免N+1）
    const userIds = (data || []).map(u => u.id);
    const { data: creditsData } = await this.supabase
      .from('user_credits')
      .select('user_id, balance')
      .in('user_id', userIds);
    
    // 3. 构建积分映射表
    const creditMap = new Map(
      (creditsData || []).map(c => [c.user_id, c.balance])
    );
    
    // 4. 合并数据（内存操作，无额外查询）
    const usersWithCredits = (data || []).map(user => ({
      ...user,
      balance: creditMap.get(user.id) || 0
    }));

    return {
      users: usersWithCredits,
      total: count || 0,
      page,
      limit
    };
  }

  // 搜索用户
  async searchUsers(keyword: string) {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, nick_name, avatar_url, is_admin, openid')
      .or(`nick_name.ilike.%${keyword}%,openid.ilike.%${keyword}%`);

    if (error) throw error;
    return data || [];
  }

  // 设置/取消管理员
  async setAdmin(userId: string, isAdmin: boolean) {
    const { error } = await this.supabase
      .from('profiles')
      .update({ is_admin: isAdmin })
      .eq('id', userId);

    if (error) throw error;
    return { success: true };
  }

  // 给用户赠送积分
  async giftCredits(userId: string, amount: number, reason: string) {
    // 获取当前余额
    const { data: currentBalance, error: balanceError } = await this.supabase
      .from('user_credits')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (balanceError && balanceError.code !== 'PGRST116') throw balanceError;

    const newBalance = (currentBalance?.balance || 0) + amount;

    // 更新或创建积分记录
    if (currentBalance) {
      const { error: updateError } = await this.supabase
        .from('user_credits')
        .update({ balance: newBalance, updated_at: new Date().toISOString() })
        .eq('user_id', userId);
      
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await this.supabase
        .from('user_credits')
        .insert({ user_id: userId, balance: newBalance });
      
      if (insertError) throw insertError;
    }

    // 记录积分日志
    const { error: logError } = await this.supabase
      .from('credit_logs')
      .insert({
        user_id: userId,
        amount: amount,
        type: 'admin_gift',
        description: `管理员赠送: ${reason}`
      });

    if (logError) throw logError;

    return { success: true, newBalance };
  }

  // 获取统计数据
  async getStatistics() {
    // 用户总数
    const { count: userCount } = await this.supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    // 隐患总数
    const { count: hazardCount } = await this.supabase
      .from('hazards')
      .select('*', { count: 'exact', head: true });

    // 培训总数
    const { count: trainingCount } = await this.supabase
      .from('trainings')
      .select('*', { count: 'exact', head: true });

    // 整改记录数
    const { count: rectificationCount } = await this.supabase
      .from('rectifications')
      .select('*', { count: 'exact', head: true });

    // 知识库文件数
    const { count: knowledgeCount } = await this.supabase
      .from('knowledge_files')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    // 今日对话数
    const today = new Date().toISOString().split('T')[0];
    const { count: todayChatCount } = await this.supabase
      .from('conversations')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today);

    // 积分消耗统计（总消耗）
    const { data: creditLogs } = await this.supabase
      .from('credit_logs')
      .select('amount')
      .lt('amount', 0);
    
    const totalCreditsConsumed = (creditLogs || []).reduce((sum, log) => sum + (log.amount || 0), 0);

    return {
      userCount: userCount || 0,
      hazardCount: hazardCount || 0,
      trainingCount: trainingCount || 0,
      rectificationCount: rectificationCount || 0,
      knowledgeCount: knowledgeCount || 0,
      todayChatCount: todayChatCount || 0,
      totalCreditsConsumed: Math.abs(totalCreditsConsumed)
    };
  }
}