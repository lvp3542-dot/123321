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
exports.ChatController = void 0;
const common_1 = require("@nestjs/common");
const chat_service_1 = require("./chat.service");
const security_guard_1 = require("../security/security.guard");
const user_auth_guard_1 = require("../auth/user-auth.guard");
let ChatController = class ChatController {
    constructor(chatService) {
        this.chatService = chatService;
    }
    async sendMessage(body, req) {
        try {
            const userId = body.userId || req.userId;
            if (!body.message || body.message.trim().length === 0) {
                throw new common_1.HttpException({ code: 400, msg: '消息内容不能为空', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            if (body.message.length > 2000) {
                throw new common_1.HttpException({ code: 400, msg: '消息内容不能超过2000字符', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            console.log('收到对话请求:', { userId, message: body.message.substring(0, 50) });
            return this.chatService.processMessage(userId, body.message.trim(), body.sessionId, body.context);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '对话处理失败：' + (error.message || '服务器错误'), data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async sendVoiceMessage(body, req) {
        try {
            const userId = body.userId || req.userId;
            if (!body.audioBase64 || body.audioBase64.length < 100) {
                throw new common_1.HttpException({ code: 400, msg: '音频数据无效', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            return this.chatService.processVoiceMessage(userId, body.audioBase64, body.sessionId);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '语音处理失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getHistory(userId, sessionId, limit, req) {
        try {
            const finalUserId = userId || req.userId;
            const safeLimit = Math.min(Math.max(limit || 50, 1), 200);
            return this.chatService.getHistory(finalUserId, sessionId, safeLimit);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '获取历史失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async clearHistory(body, req) {
        try {
            const userId = body.userId || req.userId;
            return this.chatService.clearHistory(userId, body.sessionId);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '清除历史失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async executeAction(body, req) {
        try {
            const userId = body.userId || req.userId;
            if (!body.action) {
                throw new common_1.HttpException({ code: 400, msg: 'action参数必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            return this.chatService.executeQuickAction(userId, body.action, body.data);
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '快捷操作失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.ChatController = ChatController;
__decorate([
    (0, common_1.Post)('message'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.AIRateLimitGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "sendMessage", null);
__decorate([
    (0, common_1.Post)('voice'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.AIRateLimitGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "sendVoiceMessage", null);
__decorate([
    (0, common_1.Get)('history'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('sessionId')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Number, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "getHistory", null);
__decorate([
    (0, common_1.Post)('clear'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "clearHistory", null);
__decorate([
    (0, common_1.Post)('action'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatController.prototype, "executeAction", null);
exports.ChatController = ChatController = __decorate([
    (0, common_1.Controller)('chat'),
    __metadata("design:paramtypes", [chat_service_1.ChatService])
], ChatController);
//# sourceMappingURL=chat.controller.js.map