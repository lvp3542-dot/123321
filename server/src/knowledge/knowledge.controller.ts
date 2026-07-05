import { Controller, Get, Post, Delete, Param, Body, UseInterceptors, UploadedFile, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { KnowledgeService } from './knowledge.service';
import { AuthService } from '../auth/auth.service';
import { S3Storage } from 'coze-coding-dev-sdk';
import * as path from 'path';

// 初始化 S3Storage
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: '',
  secretKey: '',
  bucketName: process.env.COZE_BUCKET_NAME,
  region: 'cn-beijing',
});

@Controller('knowledge')
export class KnowledgeController {
  constructor(
    private knowledgeService: KnowledgeService,
    private authService: AuthService
  ) {}

  // 获取所有知识库文件
  @Get('files')
  async getAllFiles() {
    try {
      const files = await this.knowledgeService.getAllFiles();
      // 为每个文件生成签名 URL
      const formattedFiles = await Promise.all(files.map(async f => {
        let fileUrl = f.file_url;
        // 如果 file_url 是 TOS key（不以 http 开头），生成签名 URL
        if (f.file_url && !f.file_url.startsWith('http')) {
          try {
            fileUrl = await storage.generatePresignedUrl({ key: f.file_url, expireTime: 86400 });
          } catch {
            // 生成失败时保持原值
          }
        }
        return {
          id: f.id.toString(),
          filename: f.file_name,
          fileType: f.file_type,
          category: f.category,
          createdAt: f.created_at?.split('T')[0] || '',
          fileUrl: fileUrl,
          isAdminOnly: f.category === '法律法规' || f.category === '判定标准' || f.category === '模板'
        };
      }));
      return { code: 200, msg: 'success', data: formattedFiles };
    } catch (error) {
      console.error('获取知识库文件失败:', error);
      return { code: 500, msg: '获取失败', data: [] };
    }
  }

  // 上传文件
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { userId: string; category: string; isAdminOnly: string }
  ) {
    console.log('上传文件请求:', { 
      userId: body.userId, 
      category: body.category, 
      isAdminOnly: body.isAdminOnly,
      fileName: file?.originalname,
      fileSize: file?.size,
      fileBufferExists: !!file?.buffer
    });

    try {
      if (!file) {
        return { code: 400, msg: '未选择文件' };
      }

      const userId = body.userId;
      const category = body.category || '用户上传';
      const isAdminOnly = body.isAdminOnly === 'true';

      // 检查管理员权限（如果是上传到主知识库）
      if (isAdminOnly) {
        const isAdmin = await this.authService.checkAdmin(userId);
        if (!isAdmin) {
          return { code: 403, msg: '仅管理员可上传到主知识库' };
        }
      }

      // 获取文件类型
      const ext = path.extname(file.originalname).toLowerCase();
      let fileType = 'txt';
      let contentType = 'text/plain';
      if (ext === '.pdf') {
        fileType = 'pdf';
        contentType = 'application/pdf';
      } else if (ext === '.doc' || ext === '.docx') {
        fileType = 'word';
        contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      } else if (ext === '.xls' || ext === '.xlsx') {
        fileType = 'excel';
        contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      } else if (ext === '.txt') {
        fileType = 'txt';
        contentType = 'text/plain';
      }

      // 上传到 TOS 对象存储
      const fileKey = await storage.uploadFile({
        fileContent: file.buffer,
        fileName: `knowledge/${category}/${file.originalname}`,
        contentType: contentType,
      });

      console.log('文件上传成功, key:', fileKey);

      // 生成签名 URL（有效期 1 天）
      const fileUrl = await storage.generatePresignedUrl({ 
        key: fileKey, 
        expireTime: 86400 
      });

      // 保存文件元数据到数据库（存储 key 而非 URL）
      const result = await this.knowledgeService.uploadFile(
        file.originalname,
        fileType,
        fileKey, // 存储 key，后续访问时动态生成 URL
        file.size,
        category,
        userId,
        isAdminOnly
      );

      return { 
        code: 200, 
        msg: '上传成功', 
        data: { 
          fileId: result.id, 
          fileUrl: fileUrl // 返回临时 URL 供前端立即使用
        } 
      };
    } catch (error) {
      console.error('上传文件失败:', error);
      return { code: 500, msg: '上传失败', error: error?.message };
    }
  }

  // 删除文件
  @Delete('files/:id')
  async deleteFile(
    @Param('id') fileId: string,
    @Query('userId') userId: string
  ) {
    try {
      // 检查管理员权限
      const isAdmin = await this.authService.checkAdmin(userId);
      
      await this.knowledgeService.deleteFile(parseInt(fileId), userId, isAdmin);
      return { code: 200, msg: '删除成功' };
    } catch (error) {
      console.error('删除文件失败:', error);
      return { code: 500, msg: error?.message || '删除失败' };
    }
  }
}