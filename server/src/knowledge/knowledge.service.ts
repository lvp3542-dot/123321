import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';

@Injectable()
export class KnowledgeService {
  private supabase = getSupabaseClient();

  // 获取所有知识库文件
  async getAllFiles() {
    const { data, error } = await this.supabase
      .from('knowledge_files')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // 获取主知识库文件（管理员上传）
  async getAdminFiles() {
    const { data, error } = await this.supabase
      .from('knowledge_files')
      .select('*')
      .eq('is_active', true)
      .eq('category', '法律法规')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // 获取用户上传文件
  async getUserFiles(userId: string) {
    const { data, error } = await this.supabase
      .from('knowledge_files')
      .select('*')
      .eq('is_active', true)
      .eq('uploaded_by', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // 上传文件（记录元数据 + 文件内容）
  async uploadFile(
    fileName: string,
    fileType: string,
    fileUrl: string,
    fileSize: number,
    category: string,
    uploadedBy: string,
    isAdminOnly: boolean,
    content?: string // 解析后的文件内容
  ) {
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
        description: content || '', // 存储解析后的文本内容
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // 删除文件
  async deleteFile(fileId: number, userId: string, isAdmin: boolean) {
    // 先检查文件是否存在
    const { data: file, error: fetchError } = await this.supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', fileId)
      .single();

    if (fetchError) throw fetchError;
    if (!file) throw new Error('文件不存在');

    // 管理员可删除所有文件，普通用户只能删除自己上传的
    if (!isAdmin && file.uploaded_by !== userId) {
      throw new Error('无权删除此文件');
    }

    // 标记为已删除（软删除）
    const { error: deleteError } = await this.supabase
      .from('knowledge_files')
      .update({ is_active: false })
      .eq('id', fileId);

    if (deleteError) throw deleteError;
    return { success: true };
  }

  // 获取文件详情
  async getFileById(fileId: number) {
    const { data, error } = await this.supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', fileId)
      .single();

    if (error) throw error;
    return data;
  }

  // 获取知识库内容（供 AI 使用）
  async getKnowledgeContent(category?: string) {
    let query = this.supabase
      .from('knowledge_files')
      .select('file_name, file_type, description, category')
      .eq('is_active', true);
    
    if (category) {
      query = query.eq('category', category);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    // 返回所有文件的文本内容
    return data?.map(f => ({
      filename: f.file_name,
      type: f.file_type,
      category: f.category,
      content: f.description || ''
    })) || [];
  }
}