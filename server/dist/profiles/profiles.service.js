"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfilesService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let ProfilesService = class ProfilesService {
    async getProfile(userId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async updateProfile(userId, data) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
    async updateOrganization(userId, data) {
        const client = (0, supabase_client_1.getSupabaseClient)();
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
};
exports.ProfilesService = ProfilesService;
exports.ProfilesService = ProfilesService = __decorate([
    (0, common_1.Injectable)()
], ProfilesService);
//# sourceMappingURL=profiles.service.js.map