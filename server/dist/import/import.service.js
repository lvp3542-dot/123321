"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImportService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let ImportService = class ImportService {
    constructor() {
        this.supabase = (0, supabase_client_1.getSupabaseClient)();
    }
    async importHazards(userId, data) {
        const results = [];
        const errors = [];
        for (const item of data) {
            try {
                const level = this.determineHazardLevel(item.type, item.description);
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
                };
                const { data: inserted, error } = await this.supabase
                    .from('hazards')
                    .insert(hazardData)
                    .select()
                    .single();
                if (error) {
                    errors.push({ row: item, error: error.message });
                }
                else {
                    results.push(inserted);
                }
            }
            catch (e) {
                errors.push({ row: item, error: e.message });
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
        };
    }
    async importTrainings(userId, data) {
        const results = [];
        const errors = [];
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
                };
                const { data: inserted, error } = await this.supabase
                    .from('trainings')
                    .insert(trainingData)
                    .select()
                    .single();
                if (error) {
                    errors.push({ row: item, error: error.message });
                }
                else {
                    results.push(inserted);
                }
            }
            catch (e) {
                errors.push({ row: item, error: e.message });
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
        };
    }
    determineHazardLevel(type, description) {
        const text = `${type || ''} ${description || ''}`.toLowerCase();
        const majorKeywords = ['瓦斯超限', '瓦斯', '透水', '火灾', '爆炸', '中毒', '窒息', '坍塌', '冒顶', '跑车', '跑车'];
        if (majorKeywords.some(kw => text.includes(kw))) {
            return '重大隐患';
        }
        return '一般隐患';
    }
    calculateDeadline(level) {
        const now = new Date();
        if (level === '重大隐患') {
            now.setDate(now.getDate() + 7);
        }
        else {
            now.setDate(now.getDate() + 30);
        }
        return now.toISOString().split('T')[0];
    }
};
exports.ImportService = ImportService;
exports.ImportService = ImportService = __decorate([
    (0, common_1.Injectable)()
], ImportService);
//# sourceMappingURL=import.service.js.map