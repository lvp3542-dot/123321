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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KnowledgeController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const knowledge_service_1 = require("./knowledge.service");
const auth_service_1 = require("../auth/auth.service");
const security_guard_1 = require("../security/security.guard");
const coze_coding_dev_sdk_1 = require("coze-coding-dev-sdk");
const path = require("path");
const pdfParse = require('pdf-parse');
const mammoth = require("mammoth");
const storage = new coze_coding_dev_sdk_1.S3Storage({
    endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
    accessKey: '',
    secretKey: '',
    bucketName: process.env.COZE_BUCKET_NAME,
    region: 'cn-beijing',
});
let KnowledgeController = class KnowledgeController {
    constructor(knowledgeService, authService) {
        this.knowledgeService = knowledgeService;
        this.authService = authService;
    }
    decodeFileName(originalname, req) {
        try {
            const buffer = Buffer.from(originalname, 'latin1');
            const decodedName = buffer.toString('utf8');
            if (decodedName.includes('å') || decodedName.includes('Ã')) {
                return originalname;
            }
            return decodedName;
        }
        catch {
            return originalname;
        }
    }
    async parseFileContent(file) {
        const ext = path.extname(file.originalname).toLowerCase();
        try {
            if (ext === '.txt') {
                return file.buffer.toString('utf-8');
            }
            if (ext === '.pdf') {
                const data = await pdfParse(file.buffer);
                return data.text || '';
            }
            if (ext === '.doc' || ext === '.docx') {
                const result = await mammoth.extractRawText({ buffer: file.buffer });
                return result.value || '';
            }
            if (ext === '.xls' || ext === '.xlsx') {
                return '[Excel文件，需要专门查看]';
            }
            return '[文件类型不支持解析]';
        }
        catch (error) {
            console.error('解析文件内容失败:', error);
            return `[解析失败: ${error?.message || '未知错误'}]`;
        }
    }
    async getAllFiles() {
        try {
            const files = await this.knowledgeService.getAllFiles();
            const formattedFiles = await Promise.all(files.map(async (f) => {
                let fileUrl = f.file_url;
                if (f.file_url && !f.file_url.startsWith('http')) {
                    try {
                        fileUrl = await storage.generatePresignedUrl({ key: f.file_url, expireTime: 86400 });
                    }
                    catch {
                    }
                }
                return {
                    id: f.id.toString(),
                    file_name: f.file_name,
                    file_type: f.file_type,
                    category: f.category,
                    created_at: f.created_at?.split('T')[0] || '',
                    file_url: fileUrl,
                    description: f.description || '',
                    is_admin_only: f.category === '法律法规' || f.category === '判定标准' || f.category === '模板'
                };
            }));
            return { code: 200, msg: 'success', data: formattedFiles };
        }
        catch (error) {
            console.error('获取知识库文件失败:', error);
            return { code: 500, msg: '获取失败', data: [] };
        }
    }
    async uploadFile(file, body, req) {
        console.log('上传文件请求:', {
            userId: body.userId,
            category: body.category,
            isAdminOnly: body.isAdminOnly,
            originalFileName: file?.originalname,
            customFileName: body?.filename,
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
            if (isAdminOnly) {
                const isAdmin = await this.authService.checkAdmin(userId);
                if (!isAdmin) {
                    return { code: 403, msg: '仅管理员可上传到主知识库' };
                }
            }
            let fileName = body.filename || this.decodeFileName(file.originalname, req);
            console.log('解码后文件名:', fileName);
            const ext = path.extname(file.originalname).toLowerCase();
            let fileType = 'txt';
            let contentType = 'text/plain';
            if (ext === '.pdf') {
                fileType = 'pdf';
                contentType = 'application/pdf';
            }
            else if (ext === '.doc' || ext === '.docx') {
                fileType = 'word';
                contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
            }
            else if (ext === '.xls' || ext === '.xlsx') {
                fileType = 'excel';
                contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            }
            else if (ext === '.txt') {
                fileType = 'txt';
                contentType = 'text/plain';
            }
            console.log('开始解析文件内容:', fileName);
            const fileContent = await this.parseFileContent(file);
            console.log('文件内容解析完成，长度:', fileContent.length);
            const truncatedContent = fileContent.substring(0, 50000);
            const safeKey = `knowledge/${category}/${Date.now()}_${Buffer.from(fileName).toString('base64').substring(0, 20)}${ext}`;
            const fileKey = await storage.uploadFile({
                fileContent: file.buffer,
                fileName: safeKey,
                contentType: contentType,
            });
            console.log('文件上传成功, key:', fileKey);
            const fileUrl = await storage.generatePresignedUrl({
                key: fileKey,
                expireTime: 86400
            });
            const result = await this.knowledgeService.uploadFile(fileName, fileType, fileKey, file.size, category, userId, isAdminOnly, truncatedContent);
            return {
                code: 200,
                msg: '上传成功',
                data: {
                    fileId: result.id,
                    fileName: fileName,
                    fileUrl: fileUrl,
                    contentPreview: truncatedContent.substring(0, 200)
                }
            };
        }
        catch (error) {
            console.error('上传文件失败:', error);
            return { code: 500, msg: '上传失败', error: error?.message };
        }
    }
    async deleteFile(fileId, userId) {
        try {
            const isAdmin = await this.authService.checkAdmin(userId);
            await this.knowledgeService.deleteFile(parseInt(fileId), userId, isAdmin);
            return { code: 200, msg: '删除成功' };
        }
        catch (error) {
            console.error('删除文件失败:', error);
            return { code: 500, msg: error?.message || '删除失败' };
        }
    }
};
exports.KnowledgeController = KnowledgeController;
__decorate([
    (0, common_1.Get)('files'),
    (0, common_1.UseGuards)(security_guard_1.RateLimitGuard),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], KnowledgeController.prototype, "getAllFiles", null);
__decorate([
    (0, common_1.Post)('upload'),
    (0, common_1.UseGuards)(security_guard_1.UploadRateLimitGuard),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], KnowledgeController.prototype, "uploadFile", null);
__decorate([
    (0, common_1.Delete)('files/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], KnowledgeController.prototype, "deleteFile", null);
exports.KnowledgeController = KnowledgeController = __decorate([
    (0, common_1.Controller)('knowledge'),
    __metadata("design:paramtypes", [knowledge_service_1.KnowledgeService,
        auth_service_1.AuthService])
], KnowledgeController);
//# sourceMappingURL=knowledge.controller.js.map