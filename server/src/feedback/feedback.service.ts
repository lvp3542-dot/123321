import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class FeedbackService {
  // 提交投诉或建议
  async submitFeedback(userId: string, type: string, content: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('feedbacks')
      .insert({
        user_id: userId,
        type: type,
        content: content,
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();
    
    if (error) {
      console.error('Submit feedback error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 获取所有反馈（管理员查看）
  async getAllFeedbacks(page: number = 1, limit: number = 20) {
    const client = getSupabaseClient();
    
    const offset = (page - 1) * limit;
    
    const { data, error, count } = await client
      .from('feedbacks')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    if (error) {
      console.error('Get feedbacks error:', error);
      throw new Error(error.message);
    }
    
    return {
      list: data,
      total: count,
      page,
      limit,
    };
  }

  // 处理反馈（管理员操作）
  async handleFeedback(feedbackId: number, status: string, reply?: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('feedbacks')
      .update({
        status: status,
        reply: reply,
        handled_at: new Date().toISOString(),
      })
      .eq('id', feedbackId)
      .select()
      .single();
    
    if (error) {
      console.error('Handle feedback error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 获取用户自己的反馈
  async getUserFeedbacks(userId: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('feedbacks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Get user feedbacks error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }
}