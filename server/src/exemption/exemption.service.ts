import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class ExemptionService {
  // 提交免责申请
  async submitExemption(userId: string, reason: string, relatedHazard?: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .insert({
        user_id: userId,
        reason: reason,
        related_hazard: relatedHazard || '',
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();
    
    if (error) {
      console.error('Submit exemption error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 获取所有免责申请（管理员查看）
  async getAllExemptions(page: number = 1, limit: number = 20) {
    const client = getSupabaseClient();
    
    const offset = (page - 1) * limit;
    
    const { data, error, count } = await client
      .from('exemptions')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    if (error) {
      console.error('Get exemptions error:', error);
      throw new Error(error.message);
    }
    
    return {
      list: data,
      total: count,
      page,
      limit,
    };
  }

  // 审核免责申请（管理员操作）
  async reviewExemption(exemptionId: number, status: string, comment?: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .update({
        status: status,
        review_comment: comment,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', exemptionId)
      .select()
      .single();
    
    if (error) {
      console.error('Review exemption error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 获取用户自己的免责申请
  async getUserExemptions(userId: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Get user exemptions error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }
}