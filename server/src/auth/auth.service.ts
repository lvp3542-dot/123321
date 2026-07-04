import { Injectable, UnauthorizedException } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class AuthService {
  async register(username: string, password: string, role: string = 'safety_officer') {
    const client = getSupabaseClient();
    
    // 使用 Supabase Auth 注册用户
    const { data: authData, error: authError } = await client.auth.signUp({
      email: `${username}@mine.local`,
      password,
    });

    if (authError) {
      console.error('Supabase signUp error:', authError);
      throw new UnauthorizedException(authError.message);
    }

    // 在 users 表中创建用户记录
    if (authData.user) {
      const { error: userError } = await client.from('users').insert({
        id: authData.user.id,
        username,
        role,
      });

      if (userError) {
        console.error('Insert user error:', userError);
      }
    }

    return { userId: authData.user?.id, username };
  }

  async login(username: string, password: string) {
    const client = getSupabaseClient();
    
    // 使用 Supabase Auth 登录
    const { data: authData, error: authError } = await client.auth.signInWithPassword({
      email: `${username}@mine.local`,
      password,
    });

    if (authError) {
      console.error('Supabase signIn error:', authError);
      throw new UnauthorizedException('用户名或密码错误');
    }

    // 获取用户信息
    const { data: userData, error: userError } = await client
      .from('users')
      .select('*')
      .eq('id', authData.user?.id)
      .maybeSingle();

    if (userError) {
      console.error('Get user error:', userError);
    }

    return {
      token: authData.session?.access_token,
      user: {
        id: authData.user?.id,
        username: userData?.username || username,
        role: userData?.role || 'safety_officer',
      },
    };
  }
}