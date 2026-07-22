"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExemptionService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let ExemptionService = class ExemptionService {
    async getExemptionList() {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('exemptions')
            .select('*')
            .eq('status', 'active')
            .order('created_at', { ascending: false });
        if (error) {
            console.error('Get exemption list error:', error);
            throw new Error(error.message);
        }
        return data;
    }
    async publishExemption(title, content, effectiveDate, expireDate) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('exemptions')
            .insert({
            title: title,
            content: content,
            effective_date: effectiveDate,
            expire_date: expireDate || null,
            status: 'active',
            created_at: new Date().toISOString(),
        })
            .select()
            .single();
        if (error) {
            console.error('Publish exemption error:', error);
            throw new Error(error.message);
        }
        return data;
    }
    async updateExemption(exemptionId, updates) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data, error } = await client
            .from('exemptions')
            .update(updates)
            .eq('id', exemptionId)
            .select()
            .single();
        if (error) {
            console.error('Update exemption error:', error);
            throw new Error(error.message);
        }
        return data;
    }
    async deleteExemption(exemptionId) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { error } = await client
            .from('exemptions')
            .delete()
            .eq('id', exemptionId);
        if (error) {
            console.error('Delete exemption error:', error);
            throw new Error(error.message);
        }
        return { success: true };
    }
    async getAllExemptions(page = 1, limit = 20) {
        const client = (0, supabase_client_1.getSupabaseClient)();
        const offset = (page - 1) * limit;
        const { data, error, count } = await client
            .from('exemptions')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);
        if (error) {
            console.error('Get all exemptions error:', error);
            throw new Error(error.message);
        }
        return {
            list: data,
            total: count,
            page,
            limit,
        };
    }
};
exports.ExemptionService = ExemptionService;
exports.ExemptionService = ExemptionService = __decorate([
    (0, common_1.Injectable)()
], ExemptionService);
//# sourceMappingURL=exemption.service.js.map