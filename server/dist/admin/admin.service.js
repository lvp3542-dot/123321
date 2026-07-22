"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
const config_1 = require("@nestjs/config");
let AdminService = class AdminService {
    constructor(configService) {
        this.configService = configService;
        this.supabase = (0, supabase_client_1.getSupabaseClient)();
    }
    async getAllUsers(page = 1, limit = 20) {
        const offset = (page - 1) * limit;
        const { data, error, count } = await this.supabase
            .from('profiles')
            .select('id, nick_name, avatar_url, is_admin, created_at', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (error)
            throw error;
        const userIds = (data || []).map(u => u.id);
        const { data: creditsData } = await this.supabase
            .from('user_credits')
            .select('user_id, balance')
            .in('user_id', userIds);
        const creditMap = new Map((creditsData || []).map(c => [c.user_id, c.balance]));
        const usersWithCredits = (data || []).map(user => ({
            ...user,
            balance: creditMap.get(user.id) || 0
        }));
        return {
            users: usersWithCredits,
            total: count || 0,
            page,
            limit
        };
    }
    async searchUsers(keyword) {
        const { data, error } = await this.supabase
            .from('profiles')
            .select('id, nick_name, avatar_url, is_admin, openid')
            .or(`nick_name.ilike.%${keyword}%,openid.ilike.%${keyword}%`);
        if (error)
            throw error;
        return data || [];
    }
    async setAdmin(userId, isAdmin) {
        const { error } = await this.supabase
            .from('profiles')
            .update({ is_admin: isAdmin })
            .eq('id', userId);
        if (error)
            throw error;
        return { success: true };
    }
    async giftCredits(userId, amount, reason) {
        const { data: currentBalance, error: balanceError } = await this.supabase
            .from('user_credits')
            .select('balance')
            .eq('user_id', userId)
            .single();
        if (balanceError && balanceError.code !== 'PGRST116')
            throw balanceError;
        const newBalance = (currentBalance?.balance || 0) + amount;
        if (currentBalance) {
            const { error: updateError } = await this.supabase
                .from('user_credits')
                .update({ balance: newBalance, updated_at: new Date().toISOString() })
                .eq('user_id', userId);
            if (updateError)
                throw updateError;
        }
        else {
            const { error: insertError } = await this.supabase
                .from('user_credits')
                .insert({ user_id: userId, balance: newBalance });
            if (insertError)
                throw insertError;
        }
        const { error: logError } = await this.supabase
            .from('credit_logs')
            .insert({
            user_id: userId,
            amount: amount,
            type: 'admin_gift',
            description: `管理员赠送: ${reason}`
        });
        if (logError)
            throw logError;
        return { success: true, newBalance };
    }
    async getStatistics() {
        const { count: userCount } = await this.supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true });
        const { count: hazardCount } = await this.supabase
            .from('hazards')
            .select('*', { count: 'exact', head: true });
        const { count: trainingCount } = await this.supabase
            .from('trainings')
            .select('*', { count: 'exact', head: true });
        const { count: rectificationCount } = await this.supabase
            .from('rectifications')
            .select('*', { count: 'exact', head: true });
        const { count: knowledgeCount } = await this.supabase
            .from('knowledge_files')
            .select('*', { count: 'exact', head: true })
            .eq('is_active', true);
        const today = new Date().toISOString().split('T')[0];
        const { count: todayChatCount } = await this.supabase
            .from('conversations')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', today);
        const { data: creditLogs } = await this.supabase
            .from('credit_logs')
            .select('amount')
            .lt('amount', 0);
        const totalCreditsConsumed = (creditLogs || []).reduce((sum, log) => sum + (log.amount || 0), 0);
        return {
            userCount: userCount || 0,
            hazardCount: hazardCount || 0,
            trainingCount: trainingCount || 0,
            rectificationCount: rectificationCount || 0,
            knowledgeCount: knowledgeCount || 0,
            todayChatCount: todayChatCount || 0,
            totalCreditsConsumed: Math.abs(totalCreditsConsumed)
        };
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], AdminService);
//# sourceMappingURL=admin.service.js.map