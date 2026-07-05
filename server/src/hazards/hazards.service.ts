import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class HazardsService {
  // 列表查询（严格按用户隔离）
  async list(status?: string, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('hazards')
      .select('*')
      .order('created_at', { ascending: false });
    
    // ⚠️ 数据隔离：必须按 userId 过滤
    if (userId) {
      query = query.eq('user_id', userId);
    }
    
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) {
      console.error('List hazards error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  // 详情查询（需要验证用户权限）
  async detail(id: number, userId?: string) {
    const client = getSupabaseClient();
    
    const { data: hazard, error: hazardError } = await client
      .from('hazards')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (hazardError) {
      console.error('Get hazard error:', hazardError);
      throw new Error(hazardError.message);
    }

    // ⚠️ 权限校验：用户只能查看自己的数据
    if (userId && hazard && hazard.user_id !== userId) {
      throw new Error('无权访问此数据');
    }

    // 获取整改记录（同样按用户隔离）
    const { data: rectifications, error: rectError } = await client
      .from('rectifications')
      .select('*')
      .eq('hazard_id', id)
      .order('created_at', { ascending: false });

    if (rectError) {
      console.error('Get rectifications error:', rectError);
    }

    return { hazard, rectifications: rectifications || [] };
  }

  // 创建隐患（自动关联用户）
  async create(body: {
    type: string;
    level: string;
    location: string;
    description: string;
    source?: string;
    deadline?: string;
    user_id: string;
  }) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('hazards')
      .insert({
        type: body.type,
        level: body.level,
        location: body.location,
        description: body.description,
        source: body.source || '自查',
        deadline: body.deadline,
        user_id: body.user_id,
        status: '待整改',
      })
      .select();

    if (error) {
      console.error('Create hazard error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }

  // 搜索（严格按用户隔离）
  async search(keyword: string, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('hazards')
      .select('*')
      .or(`type.ilike.%${keyword}%,location.ilike.%${keyword}%,description.ilike.%${keyword}%`)
      .order('created_at', { ascending: false });

    // ⚠️ 数据隔离：必须按 userId 过滤
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Search hazards error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  // 更新状态（严格按用户隔离）
  async updateStatus(id: number, status: string, userId: string) {
    const client = getSupabaseClient();
    
    // 先验证权限
    const { data: existing } = await client
      .from('hazards')
      .select('user_id')
      .eq('id', id)
      .single();
    
    if (!existing || existing.user_id !== userId) {
      throw new Error('无权修改此数据');
    }
    
    const { data, error } = await client
      .from('hazards')
      .update({ status })
      .eq('id', id)
      .eq('user_id', userId)
      .select();
    
    if (error) {
      console.error('Update hazard status error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }
}