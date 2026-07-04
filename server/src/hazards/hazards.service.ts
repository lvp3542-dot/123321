import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class HazardsService {
  async list(status?: string, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client.from('hazards').select('*').order('created_at', { ascending: false });
    
    if (status) {
      query = query.eq('status', status);
    }
    
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('List hazards error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  async detail(id: number) {
    const client = getSupabaseClient();
    
    // 获取隐患详情
    const { data: hazard, error: hazardError } = await client
      .from('hazards')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (hazardError) {
      console.error('Get hazard error:', hazardError);
      throw new Error(hazardError.message);
    }

    // 获取整改记录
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

  async create(body: {
    type: string;
    level: string;
    location: string;
    description: string;
    deadline?: string;
    user_id: string;
  }) {
    const client = getSupabaseClient();
    
    const { data, error } = await client.from('hazards').insert({
      type: body.type,
      level: body.level,
      location: body.location,
      description: body.description,
      deadline: body.deadline,
      user_id: body.user_id,
      status: 'pending',
    }).select();

    if (error) {
      console.error('Create hazard error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }

  async search(keyword: string, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('hazards')
      .select('*')
      .or(`type.ilike.%${keyword}%,location.ilike.%${keyword}%,description.ilike.%${keyword}%`)
      .order('created_at', { ascending: false });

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
}