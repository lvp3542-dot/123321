"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RectificationsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let RectificationsService = class RectificationsService {
    async list(hazardId, userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async create(body) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
        await client
            .from('hazards')
            .update({ status: '整改中' })
            .eq('id', body.hazard_id);
        return data?.[0];
    }
    async update(id, body) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const updateData = {};
        if (body.measure)
            updateData.measure = body.measure;
        if (body.progress)
            updateData.progress = body.progress;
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
    async completeHazard(hazardId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
};
exports.RectificationsService = RectificationsService;
exports.RectificationsService = RectificationsService = __decorate([
    (0, common_1.Injectable)()
], RectificationsService);
//# sourceMappingURL=rectifications.service.js.map