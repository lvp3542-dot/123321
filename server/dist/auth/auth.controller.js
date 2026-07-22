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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const auth_service_1 = require("./auth.service");
const user_auth_guard_1 = require("./user-auth.guard");
let AuthController = class AuthController {
    constructor(authService) {
        this.authService = authService;
    }
    async wxLogin(body) {
        try {
            if (!body.code || body.code.length < 10) {
                throw new common_1.HttpException({ code: 400, msg: '微信登录code无效', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.authService.wxLogin(body.code);
            return { code: 200, msg: '登录成功', data: result };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '登录失败：' + (error.message || '服务器错误'), data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async updateProfile(body) {
        try {
            if (!body.nickName || body.nickName.length > 20) {
                throw new common_1.HttpException({ code: 400, msg: '昵称不能为空且不超过20字符', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.authService.updateProfile(body.userId, body.nickName);
            return { code: 200, msg: '更新成功', data: result };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '更新失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async uploadAvatar(file, body) {
        try {
            if (!file) {
                throw new common_1.HttpException({ code: 400, msg: '请上传头像文件', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            if (file.size > 2 * 1024 * 1024) {
                throw new common_1.HttpException({ code: 400, msg: '头像文件不能超过2MB', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedTypes.includes(file.mimetype)) {
                throw new common_1.HttpException({ code: 400, msg: '只支持JPEG/PNG/GIF/WebP格式', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const userId = body.userId;
            const result = await this.authService.uploadAvatar(userId, file);
            return { code: 200, msg: '上传成功', data: result };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '上传失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async verifyUser(userId) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: 'userId参数必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const isValid = await this.authService.verifyUser(userId);
            return { code: 200, msg: '验证成功', data: { valid: isValid } };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '验证失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getUserInfo(userId) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: 'userId参数必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const userInfo = await this.authService.getUserInfo(userId);
            return { code: 200, msg: '获取成功', data: userInfo };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '获取失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async checkAdmin(userId) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: 'userId参数必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const isAdmin = await this.authService.checkAdmin(userId);
            return { code: 200, msg: '检查成功', data: { isAdmin } };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: '检查失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Post)('wechat-login'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "wxLogin", null);
__decorate([
    (0, common_1.Post)('update-profile'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.Post)('upload-avatar'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('avatar')),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "uploadAvatar", null);
__decorate([
    (0, common_1.Get)('verify'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verifyUser", null);
__decorate([
    (0, common_1.Get)('user-info'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getUserInfo", null);
__decorate([
    (0, common_1.Get)('check-admin'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "checkAdmin", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map