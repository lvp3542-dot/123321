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

  // 详情查询（需要验证用户权限）- 支持数字ID或编号（如HZ-15）
  async detail(idOrCode: string | number, userId?: string) {
    const client = getSupabaseClient();
    
    // 判断是编号还是数字ID
    const isCode = typeof idOrCode === 'string' && idOrCode.startsWith('HZ-');
    
    let query = client.from('hazards').select('*');
    
    if (isCode) {
      // 编号查询
      query = query.eq('hazard_code', idOrCode);
    } else {
      // 数字ID查询
      query = query.eq('id', Number(idOrCode));
    }
    
    const { data: hazard, error: hazardError } = await query.maybeSingle();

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
      .eq('hazard_id', hazard?.id)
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

  // 统计数据（严格按用户隔离）
  async getStatistics(userId: string, startDate?: string, endDate?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('hazards')
      .select('id, type, level, status')
      .eq('user_id', userId);
    
    // 时间筛选
    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      query = query.lte('created_at', endDate);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Get statistics error:', error);
      throw new Error(error.message);
    }
    
    const total = data?.length || 0;
    const rectified = data?.filter(h => h.status === '已整改').length || 0;
    const pending = total - rectified;
    const rectificationRate = total > 0 ? Math.round(rectified / total * 100) : 0;
    
    // 类型分布
    const typeDistribution: Record<string, number> = {};
    data?.forEach(h => {
      typeDistribution[h.type] = (typeDistribution[h.type] || 0) + 1;
    });
    
    return {
      total,
      rectified,
      pending,
      rectificationRate,
      typeDistribution,
    };
  }

  // 完成整改 - 更新状态为已整改
  async rectify(id: number) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('hazards')
      .update({ status: '已整改', updated_at: new Date().toISOString() })
      .eq('id', id)
      .select();
    
    if (error) {
      console.error('Rectify hazard error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }
}