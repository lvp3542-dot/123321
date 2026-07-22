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
exports.CreditsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
const cache_service_1 = require("../cache/cache.service");
let CreditsService = class CreditsService {
    constructor(cacheService) {
        this.cacheService = cacheService;
        this.supabase = (0, supabase_client_1.getSupabaseClient)();
    }
    async getBalance(userId) {
        const cacheKey = `balance:${userId}`;
        const cached = this.cacheService.get(cacheKey);
        if (cached) {
            return cached;
        }
        const { data, error } = await this.supabase
            .from('user_credits')
            .select('balance')
            .eq('user_id', userId)
            .single();
        if (error && error.code === 'PGRST116') {
            await this.giftNewUser(userId);
            const result = { balance: 500 };
            this.cacheService.set(cacheKey, result);
            return result;
        }
        if (error)
            throw error;
        const result = { balance: data?.balance || 0 };
        this.cacheService.set(cacheKey, result);
        return result;
    }
    async getLogs(userId, page = 1, limit = 20) {
        const offset = (page - 1) * limit;
        const { data, error, count } = await this.supabase
            .from('credit_logs')
            .select('*', { count: 'exact' })
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (error)
            throw error;
        return {
            items: data,
            total: count || 0,
            page,
            limit,
            hasMore: (count || 0) > offset + limit
        };
    }
    async getPackages() {
        const { data, error } = await this.supabase
            .from('credit_packages')
            .select('*')
            .eq('is_active', true)
            .order('price', { ascending: true });
        if (error)
            throw error;
        return data;
    }
    async recharge(userId, packageId) {
        const { data: packageData, error: packageError } = await this.supabase
            .from('credit_packages')
            .select('*')
            .eq('id', packageId)
            .single();
        if (packageError) {
            console.error('获取套餐失败:', packageError);
            throw packageError;
        }
        if (!packageData) {
            throw new Error('套餐不存在');
        }
        console.log('充值套餐:', packageData);
        const balance = await this.getBalance(userId);
        console.log('当前余额:', balance);
        const { data: existingCredit, error: checkError } = await this.supabase
            .from('user_credits')
            .select('*')
            .eq('user_id', userId)
            .single();
        if (checkError && checkError.code === 'PGRST116') {
            console.log('创建新积分记录...');
            const { error: createError } = await this.supabase
                .from('user_credits')
                .insert({
                user_id: userId,
                balance: packageData.credits,
            });
            if (createError) {
                console.error('创建积分记录失败:', createError);
                throw createError;
            }
        }
        else if (checkError) {
            console.error('检查积分记录失败:', checkError);
            throw checkError;
        }
        else {
            const newBalance = existingCredit.balance + packageData.credits;
            console.log('更新余额:', existingCredit.balance, '->', newBalance);
            const { error: updateError } = await this.supabase
                .from('user_credits')
                .update({
                balance: newBalance,
                updated_at: new Date().toISOString()
            })
                .eq('user_id', userId);
            if (updateError) {
                console.error('更新余额失败:', updateError);
                throw updateError;
            }
        }
        const { error: logError } = await this.supabase
            .from('credit_logs')
            .insert({
            user_id: userId,
            type: 'recharge',
            amount: packageData.credits,
            description: `充值${packageData.name}`,
        });
        if (logError)
            throw logError;
        this.cacheService.delete(`balance:${userId}`);
        return {
            success: true,
            balance: balance.balance + packageData.credits,
            packageName: packageData.name,
            credits: packageData.credits
        };
    }
    async giftNewUser(userId) {
        const { data, error } = await this.supabase
            .from('user_credits')
            .select('*')
            .eq('user_id', userId)
            .single();
        if (data) {
            return { success: false, message: '用户已有积分记录', balance: data.balance };
        }
        const { error: createError } = await this.supabase
            .from('user_credits')
            .insert({
            user_id: userId,
            balance: 500,
        });
        if (createError)
            throw createError;
        const { error: logError } = await this.supabase
            .from('credit_logs')
            .insert({
            user_id: userId,
            type: 'gift',
            amount: 500,
            description: '新用户赠送',
        });
        if (logError)
            throw logError;
        return { success: true, balance: 500 };
    }
    async consume(userId, amount, description, operationType) {
        const { data, error: balanceError } = await this.supabase
            .from('user_credits')
            .select('balance')
            .eq('user_id', userId)
            .single();
        if (balanceError && balanceError.code !== 'PGRST116')
            throw balanceError;
        const currentBalance = data?.balance || 0;
        if (currentBalance < amount) {
            return {
                success: false,
                message: '积分余额不足，请充值后继续使用',
                balance: currentBalance
            };
        }
        const { error: updateError } = await this.supabase
            .from('user_credits')
            .update({
            balance: currentBalance - amount,
            updated_at: new Date().toISOString()
        })
            .eq('user_id', userId);
        if (updateError)
            throw updateError;
        this.cacheService.delete(`balance:${userId}`);
        const { error: logError } = await this.supabase
            .from('credit_logs')
            .insert({
            user_id: userId,
            type: 'consume',
            amount: -amount,
            description: description,
        });
        if (logError)
            throw logError;
        return {
            success: true,
            balance: currentBalance - amount,
            consumed: amount
        };
    }
};
exports.CreditsService = CreditsService;
exports.CreditsService = CreditsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [cache_service_1.CacheService])
], CreditsService);
//# sourceMappingURL=credits.service.js.map