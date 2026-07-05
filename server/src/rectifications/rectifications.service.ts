import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class RectificationsService {
  async list(hazardId?: number, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client.from('rectifications').select('*').order('created_at', { ascending: false });
    
    if (hazardId) {
      query = query.eq('hazard_id', hazardId);
    }
    
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('List rectifications error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  async create(body: {
    hazard_id: number;
    user_id: string;
    measure: string;
    progress?: number;
  }) {
    const client = getSupabaseClient();
    
    // 创建整改记录
    const { data, error } = await client.from('rectifications').insert({
      hazard_id: body.hazard_id,
      user_id: body.user_id,
      measure: body.measure,
      progress: body.progress || 0,
      status: '整改中',
    }).select();

    if (error) {
      console.error('Create rectification error:', error);
      throw new Error(error.message);
    }

    // 更新隐患状态为整改中
    await client
      .from('hazards')
      .update({ status: '整改中' })
      .eq('id', body.hazard_id);

    return data?.[0];
  }

  async update(id: number, body: {
    measure?: string;
    progress?: number;
    status?: string;
  }) {
    const client = getSupabaseClient();
    
    const updateData: Record<string, unknown> = {};
    if (body.measure) updateData.measure = body.measure;
    if (body.progress) updateData.progress = body.progress;
    if (body.status) {
      updateData.status = body.status;
      if (body.status === '已整改' || body.status === 'completed') {
        updateData.completed_at = new Date().toISOString();
      }
    }

    const { data, error } = await client
      .from('rectifications')
      .update(updateData)
      .eq('id', id)
      .select();

    if (error) {
      console.error('Update rectification error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }

  async completeHazard(hazardId: number) {
    const client = getSupabaseClient();
    
    // 更新隐患状态为已整改
    const { data, error } = await client
      .from('hazards')
      .update({ status: '已整改' })
      .eq('id', hazardId)
      .select();

    if (error) {
      console.error('Complete hazard error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }
}