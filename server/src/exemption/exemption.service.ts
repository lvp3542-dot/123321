import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class ExemptionService {
  // 获取免责条款列表（用户查看）
  async getExemptionList() {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .select('*')
      .eq('status', 'active') // 只显示生效中的条款
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Get exemption list error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 发布免责条款（管理员操作）
  async publishExemption(title: string, content: string, effectiveDate: string, expireDate?: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .insert({
        title: title,
        content: content,
        effective_date: effectiveDate,
        expire_date: expireDate || null,
        status: 'active',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();
    
    if (error) {
      console.error('Publish exemption error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 更新免责条款（管理员操作）
  async updateExemption(exemptionId: number, updates: { title?: string; content?: string; status?: string }) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('exemptions')
      .update(updates)
      .eq('id', exemptionId)
      .select()
      .single();
    
    if (error) {
      console.error('Update exemption error:', error);
      throw new Error(error.message);
    }
    
    return data;
  }

  // 删除免责条款（管理员操作）
  async deleteExemption(exemptionId: number) {
    const client = getSupabaseClient();
    
    const { error } = await client
      .from('exemptions')
      .delete()
      .eq('id', exemptionId);
    
    if (error) {
      console.error('Delete exemption error:', error);
      throw new Error(error.message);
    }
    
    return { success: true };
  }

  // 获取所有免责条款（管理员查看，包含已停用的）
  async getAllExemptions(page: number = 1, limit: number = 20) {
    const client = getSupabaseClient();
    
    const offset = (page - 1) * limit;
    
    const { data, error, count } = await client
      .from('exemptions')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    if (error) {
      console.error('Get all exemptions error:', error);
      throw new Error(error.message);
    }
    
    return {
      list: data,
      total: count,
      page,
      limit,
    };
  }
}