"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HazardsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let HazardsService = class HazardsService {
    async list(status, userId, page = 1, limit = 20) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const offset = (page - 1) * limit;
        let query = client
            .from('hazards')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (userId) {
            query = query.eq('user_id', userId);
        }
        if (status) {
            query = query.eq('status', status);
        }
        const { data, error, count } = await query;
        if (error) {
            console.error('List hazards error:', error);
            throw new Error(error.message);
        }
        return {
            items: data,
            total: count || 0,
            page,
            limit,
            hasMore: (count || 0) > offset + limit
        };
    }
    async detail(idOrCode, userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const isCode = typeof idOrCode === 'string' && idOrCode.startsWith('HZ-');
        let query = client.from('hazards').select('*');
        if (isCode) {
            query = query.eq('hazard_code', idOrCode);
        }
        else {
            query = query.eq('id', Number(idOrCode));
        }
        const { data: hazard, error: hazardError } = await query.maybeSingle();
        if (hazardError) {
            console.error('Get hazard error:', hazardError);
            throw new Error(hazardError.message);
        }
        if (userId && hazard && hazard.user_id !== userId) {
            throw new Error('无权访问此数据');
        }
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
    async create(body) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        if (!body.user_id) {
            throw new Error('用户ID必填');
        }
        if (!body.description || body.description.trim().length === 0) {
            throw new Error('隐患描述不能为空');
        }
        const { data, error } = await client
            .from('hazards')
            .insert({
            type: body.type,
            level: body.level,
            location: body.location,
            description: body.description.trim(),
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
    async search(keyword, userId, page = 1, limit = 20) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const offset = (page - 1) * limit;
        const safeKeyword = keyword.substring(0, 50);
        let query = client
            .from('hazards')
            .select('*', { count: 'exact' })
            .or(`type.ilike.%${safeKeyword}%,location.ilike.%${safeKeyword}%,description.ilike.%${safeKeyword}%`)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (userId) {
            query = query.eq('user_id', userId);
        }
        const { data, error, count } = await query;
        if (error) {
            console.error('Search hazards error:', error);
            throw new Error(error.message);
        }
        return {
            items: data,
            total: count || 0,
            page,
            limit,
            keyword: safeKeyword
        };
    }
    async updateStatus(id, status, userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        if (!userId) {
            throw new Error('用户ID必填');
        }
        const { data: existing } = await client
            .from('hazards')
            .select('user_id')
            .eq('id', id)
            .single();
        if (!existing || existing.user_id !== userId) {
            throw new Error('无权修改此数据');
        }
        const validStatuses = ['待整改', '已整改'];
        if (!validStatuses.includes(status)) {
            throw new Error('无效的状态值');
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
    async getStatistics(userId, startDate, endDate) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        if (!userId) {
            throw new Error('用户ID必填');
        }
        let query = client
            .from('hazards')
            .select('id, type, level, status')
            .eq('user_id', userId);
        if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
            query = query.gte('created_at', startDate);
        }
        if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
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
        const typeDistribution = {};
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
    async rectify(id, userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        if (userId) {
            const { data: existing } = await client
                .from('hazards')
                .select('user_id')
                .eq('id', id)
                .single();
            if (!existing || existing.user_id !== userId) {
                throw new Error('无权修改此数据');
            }
        }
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
};
exports.HazardsService = HazardsService;
exports.HazardsService = HazardsService = __decorate([
    (0, common_1.Injectable)()
], HazardsService);
//# sourceMappingURL=hazards.service.js.map