import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '../storage/supabase-client'

@Injectable()
export class ImportService {
  private supabase = getSupabaseClient()

  async importHazards(userId: string, data: any[]) {
    const results: any[] = []
    const errors: any[] = []

    for (const item of data) {
      try {
        // 自动判断隐患等级
        const level = this.determineHazardLevel(item.type, item.description)
        
        const hazardData = {
          user_id: userId,
          type: item.type || '其他',
          level: level,
          location: item.location || '待核实',
          description: item.description || '',
          source: item.source || '自查',
          status: '未整改',
          deadline: this.calculateDeadline(level),
          created_at: new Date().toISOString()
        }

        const { data: inserted, error } = await this.supabase
          .from('hazards')
          .insert(hazardData)
          .select()
          .single()

        if (error) {
          errors.push({ row: item, error: error.message })
        } else {
          results.push(inserted)
        }
      } catch (e) {
        errors.push({ row: item, error: e.message })
      }
    }

    return {
      code: 200,
      msg: `成功导入 ${results.length} 条，失败 ${errors.length} 条`,
      data: {
        success: results.length,
        failed: errors.length,
        errors: errors
      }
    }
  }

  async importTrainings(userId: string, data: any[]) {
    const results: any[] = []
    const errors: any[] = []

    for (const item of data) {
      try {
        const trainingData = {
          user_id: userId,
          title: item.title || item.content || '安全培训',
          content: item.content || item.title || '',
          participants: parseInt(item.participants) || 0,
          duration: parseFloat(item.duration) || 0,
          training_date: item.date || item.training_date || new Date().toISOString().split('T')[0],
          effect_score: item.effect_score || null,
          created_at: new Date().toISOString()
        }

        const { data: inserted, error } = await this.supabase
          .from('trainings')
          .insert(trainingData)
          .select()
          .single()

        if (error) {
          errors.push({ row: item, error: error.message })
        } else {
          results.push(inserted)
        }
      } catch (e) {
        errors.push({ row: item, error: e.message })
      }
    }

    return {
      code: 200,
      msg: `成功导入 ${results.length} 条，失败 ${errors.length} 条`,
      data: {
        success: results.length,
        failed: errors.length,
        errors: errors
      }
    }
  }

  private determineHazardLevel(type: string, description: string): string {
    const text = `${type || ''} ${description || ''}`.toLowerCase()
    
    // 重大隐患关键词
    const majorKeywords = ['瓦斯超限', '瓦斯', '透水', '火灾', '爆炸', '中毒', '窒息', '坍塌', '冒顶', '跑车', '跑车']
    if (majorKeywords.some(kw => text.includes(kw))) {
      return '重大隐患'
    }
    
    return '一般隐患'
  }

  private calculateDeadline(level: string): string {
    const now = new Date()
    if (level === '重大隐患') {
      // 重大隐患 7 天内整改
      now.setDate(now.getDate() + 7)
    } else {
      // 一般隐患 30 天内整改
      now.setDate(now.getDate() + 30)
    }
    return now.toISOString().split('T')[0]
  }
}