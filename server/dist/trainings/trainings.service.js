"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrainingsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let TrainingsService = class TrainingsService {
    async list(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async detail(id) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async create(body) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async search(keyword, userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
};
exports.TrainingsService = TrainingsService;
exports.TrainingsService = TrainingsService = __decorate([
    (0, common_1.Injectable)()
], TrainingsService);
//# sourceMappingURL=trainings.service.js.map