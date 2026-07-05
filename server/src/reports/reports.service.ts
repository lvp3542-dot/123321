import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/supabase-client';

@Injectable()
export class ReportsService {
  async list(userId?: string) {
    const client = getSupabaseClient();
    
    let query = client.from('reports').select('*').order('generated_at', { ascending: false });
    
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('List reports error:', error);
      throw new Error(error.message);
    }
    return data;
  }

  async statistics(userId?: string) {
    const client = getSupabaseClient();
    
    // 获取隐患统计数据
    let hazardQuery = client.from('hazards').select('status, level, type', { count: 'exact', head: false });
    if (userId) {
      hazardQuery = hazardQuery.eq('user_id', userId);
    }
    const { data: hazards, count: totalHazards, error: hazardError } = await hazardQuery;
    
    if (hazardError) {
      console.error('Get hazards stats error:', hazardError);
    }

    // 统计各状态数量（支持中文和英文状态）
    const pendingHazards = hazards?.filter(h => h.status === '未整改' || h.status === 'pending').length || 0;
    const rectifyingHazards = hazards?.filter(h => h.status === '整改中' || h.status === 'rectifying').length || 0;
    const completedHazards = hazards?.filter(h => h.status === '已整改' || h.status === 'completed').length || 0;

    // 统计各等级数量（支持中文和英文等级）
    const highLevel = hazards?.filter(h => h.level === '重大隐患' || h.level === 'high').length || 0;
    const mediumLevel = hazards?.filter(h => h.level === '一般隐患' || h.level === 'medium').length || 0;
    const lowLevel = hazards?.filter(h => h.level === '低风险' || h.level === 'low').length || 0;

    // 统计各类型数量
    const typeStats: Record<string, number> = {};
    hazards?.forEach(h => {
      typeStats[h.type] = (typeStats[h.type] || 0) + 1;
    });

    // 获取培训统计
    let trainingQuery = client.from('trainings').select('participants, duration, effect_score', { count: 'exact', head: false });
    if (userId) {
      trainingQuery = trainingQuery.eq('user_id', userId);
    }
    const { data: trainings, count: totalTrainings, error: trainingError } = await trainingQuery;
    
    if (trainingError) {
      console.error('Get trainings stats error:', trainingError);
    }

    const totalParticipants = trainings?.reduce((sum, t) => sum + (t.participants || 0), 0) || 0;
    const totalDuration = trainings?.reduce((sum, t) => sum + (t.duration || 0), 0) || 0;

    return {
      hazards: {
        total: totalHazards || 0,
        pending: pendingHazards,
        rectifying: rectifyingHazards,
        completed: completedHazards,
        byLevel: { high: highLevel, medium: mediumLevel, low: lowLevel },
        byType: typeStats,
      },
      trainings: {
        total: totalTrainings || 0,
        participants: totalParticipants,
        duration: totalDuration,
      },
    };
  }

  async generate(body: {
    title: string;
    type: string;
    user_id: string;
    start_date?: string;
    end_date?: string;
  }) {
    const client = getSupabaseClient();
    
    // 获取统计数据作为报告内容
    const stats = await this.statistics(body.user_id);
    
    const reportContent = {
      title: body.title,
      type: body.type,
      period: {
        start: body.start_date,
        end: body.end_date,
      },
      statistics: stats,
      generatedAt: new Date().toISOString(),
    };

    const { data, error } = await client.from('reports').insert({
      title: body.title,
      type: body.type,
      user_id: body.user_id,
      content: reportContent,
    }).select();

    if (error) {
      console.error('Generate report error:', error);
      throw new Error(error.message);
    }
    return data?.[0];
  }
}