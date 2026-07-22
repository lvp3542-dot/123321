"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeedbackService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let FeedbackService = class FeedbackService {
    async submitFeedback(userId, type, content) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('feedbacks')
            .insert({
            user_id: userId,
            type: type,
            content: content,
            status: 'pending',
            created_at: new Date().toISOString(),
        })
            .select()
            .single();
        if (error) {
            console.error('Submit feedback error:', error);
            throw new Error(error.message);
        }
        return data;
    }
    async getAllFeedbacks(page = 1, limit = 20) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const offset = (page - 1) * limit;
        const { data, error, count } = await client
            .from('feedbacks')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (error) {
            console.error('Get feedbacks error:', error);
            throw new Error(error.message);
        }
        return {
            list: data,
            total: count,
            page,
            limit,
        };
    }
    async handleFeedback(feedbackId, status, reply) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('feedbacks')
            .update({
            status: status,
            reply: reply,
            handled_at: new Date().toISOString(),
        })
            .eq('id', feedbackId)
            .select()
            .single();
        if (error) {
            console.error('Handle feedback error:', error);
            throw new Error(error.message);
        }
        return data;
    }
    async getUserFeedbacks(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('feedbacks')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error) {
            console.error('Get user feedbacks error:', error);
            throw new Error(error.message);
        }
        return data;
    }
};
exports.FeedbackService = FeedbackService;
exports.FeedbackService = FeedbackService = __decorate([
    (0, common_1.Injectable)()
], FeedbackService);
//# sourceMappingURL=feedback.service.js.map