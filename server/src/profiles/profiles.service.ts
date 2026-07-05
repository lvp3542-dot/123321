import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class ProfilesService {
  
  /**
   * 获取用户信息
   */
  async getProfile(userId: string) {
    const client = getSupabaseClient();
    
    const { data: profile, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.log('获取用户信息失败:', error);
      return null;
    }
    
    return profile;
  }
  
  /**
   * 更新用户信息（昵称、头像）
   */
  async updateProfile(userId: string, data: { nickName?: string; avatarUrl?: string }) {
    const client = getSupabaseClient();
    
    const { data: profile, error } = await client
      .from('profiles')
      .update({
        nick_name: data.nickName,
        avatar_url: data.avatarUrl,
      })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.log('更新用户信息失败:', error);
      throw error;
    }
    
    return profile;
  }
  
  /**
   * 更新用户所属企业/矿
   */
  async updateOrganization(userId: string, data: { enterpriseId?: string; mineId?: string }) {
    const client = getSupabaseClient();
    
    const { data: profile, error } = await client
      .from('profiles')
      .update({
        enterprise_id: data.enterpriseId,
        mine_id: data.mineId,
      })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.log('更新企业信息失败:', error);
      throw error;
    }
    
    return profile;
  }
}