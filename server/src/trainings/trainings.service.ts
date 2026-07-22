import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class TrainingsService {
  async list(userId?: string) {
    const client = getSupabaseClient();
    
    let query = client.from('trainings').select('*').order('training_date', { ascending: false });
    
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('List trainings error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  async detail(id: number) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('trainings')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Get training error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  async create(body: {
    title: string;
    content: string;
    participants: number;
    duration: number;
    training_date: string;
    user_id: string;
  }) {
    const client = getSupabaseClient();
    
    const { data, error } = await client.from('trainings').insert({
      title: body.title,
      content: body.content,
      participants: body.participants,
      duration: body.duration,
      training_date: body.training_date,
      user_id: body.user_id,
    }).select();

    if (error) {
      console.error('Create training error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }

  async search(keyword: string, userId?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('trainings')
      .select('*')
      .or(`title.ilike.%${keyword}%,content.ilike.%${keyword}%`)
      .order('training_date', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Search trainings error:', error);
      throw new Error(error.message);
    }
    return data;
  }
}