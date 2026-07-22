"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KnowledgeService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let KnowledgeService = class KnowledgeService {
    constructor() {
        this.supabase = (0, supabase_client_1.getSupabaseClient)();
    }
    async getAllFiles() {
        const { data, error } = await this.supabase
            .from('knowledge_files')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        return data || [];
    }
    async getAdminFiles() {
        const { data, error } = await this.supabase
            .from('knowledge_files')
            .select('*')
            .eq('is_active', true)
            .eq('category', '法律法规')
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        return data || [];
    }
    async getUserFiles(userId) {
        const { data, error } = await this.supabase
            .from('knowledge_files')
            .select('*')
            .eq('is_active', true)
            .eq('uploaded_by', userId)
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        return data || [];
    }
    async uploadFile(fileName, fileType, fileUrl, fileSize, category, uploadedBy, isAdminOnly, content) {
        const { data, error } = await this.supabase
            .from('knowledge_files')
            .insert({
            file_name: fileName,
            file_type: fileType,
            file_url: fileUrl,
            file_size: fileSize,
            category: category,
            uploaded_by: uploadedBy,
            is_active: true,
            description: content || '',
        })
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async deleteFile(fileId, userId, isAdmin) {
        const { data: file, error: fetchError } = await this.supabase
            .from('knowledge_files')
            .select('*')
            .eq('id', fileId)
            .single();
        if (fetchError)
            throw fetchError;
        if (!file)
            throw new Error('文件不存在');
        if (!isAdmin && file.uploaded_by !== userId) {
            throw new Error('无权删除此文件');
        }
        const { error: deleteError } = await this.supabase
            .from('knowledge_files')
            .update({ is_active: false })
            .eq('id', fileId);
        if (deleteError)
            throw deleteError;
        return { success: true };
    }
    async getFileById(fileId) {
        const { data, error } = await this.supabase
            .from('knowledge_files')
            .select('*')
            .eq('id', fileId)
            .single();
        if (error)
            throw error;
        return data;
    }
    async getKnowledgeContent(category) {
        let query = this.supabase
            .from('knowledge_files')
            .select('file_name, file_type, description, category')
            .eq('is_active', true);
        if (category) {
            query = query.eq('category', category);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        return data?.map(f => ({
            filename: f.file_name,
            type: f.file_type,
            category: f.category,
            content: f.description || ''
        })) || [];
    }
};
exports.KnowledgeService = KnowledgeService;
exports.KnowledgeService = KnowledgeService = __decorate([
    (0, common_1.Injectable)()
], KnowledgeService);
//# sourceMappingURL=knowledge.service.js.map