"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let ReportsService = class ReportsService {
    async list(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async statistics(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        let hazardQuery = client.from('hazards').select('status, level, type', { count: 'exact', head: false });
        if (userId) {
            hazardQuery = hazardQuery.eq('user_id', userId);
        }
        const { data: hazards, count: totalHazards, error: hazardError } = await hazardQuery;
        if (hazardError) {
            console.error('Get hazards stats error:', hazardError);
        }
        const pendingHazards = hazards?.filter(h => h.status === '未整改' || h.status === 'pending').length || 0;
        const rectifyingHazards = hazards?.filter(h => h.status === '整改中' || h.status === 'rectifying').length || 0;
        const completedHazards = hazards?.filter(h => h.status === '已整改' || h.status === 'completed').length || 0;
        const highLevel = hazards?.filter(h => h.level === '重大隐患' || h.level === 'high').length || 0;
        const mediumLevel = hazards?.filter(h => h.level === '一般隐患' || h.level === 'medium').length || 0;
        const lowLevel = hazards?.filter(h => h.level === '低风险' || h.level === 'low').length || 0;
        const typeStats = {};
        hazards?.forEach(h => {
            typeStats[h.type] = (typeStats[h.type] || 0) + 1;
        });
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
    async generate(body) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)()
], ReportsService);
//# sourceMappingURL=reports.service.js.map