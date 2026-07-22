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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const admin_service_1 = require("./admin.service");
const auth_service_1 = require("../auth/auth.service");
let AdminController = class AdminController {
    constructor(adminService, authService) {
        this.adminService = adminService;
        this.authService = authService;
    }
    async verifyAdmin(userId) {
        const isAdmin = await this.authService.checkAdmin(userId);
        if (!isAdmin) {
            throw new Error('需要管理员权限');
        }
        return true;
    }
    async getUsers(userId, page = 1, limit = 20) {
        try {
            await this.verifyAdmin(userId);
            const result = await this.adminService.getAllUsers(page, limit);
            return { code: 200, msg: 'success', data: result };
        }
        catch (error) {
            console.error('获取用户列表失败:', error);
            return { code: 500, msg: error instanceof Error ? error.message : '获取失败' };
        }
    }
    async searchUsers(userId, keyword) {
        try {
            await this.verifyAdmin(userId);
            const users = await this.adminService.searchUsers(keyword);
            return { code: 200, msg: 'success', data: users };
        }
        catch (error) {
            console.error('搜索用户失败:', error);
            return { code: 500, msg: error instanceof Error ? error.message : '搜索失败' };
        }
    }
    async setAdmin(targetUserId, body) {
        try {
            await this.verifyAdmin(body.userId);
            await this.adminService.setAdmin(targetUserId, body.isAdmin);
            return { code: 200, msg: '操作成功' };
        }
        catch (error) {
            console.error('设置管理员失败:', error);
            return { code: 500, msg: error instanceof Error ? error.message : '操作失败' };
        }
    }
    async giftCredits(targetUserId, body) {
        try {
            await this.verifyAdmin(body.userId);
            const result = await this.adminService.giftCredits(targetUserId, body.amount, body.reason);
            return { code: 200, msg: '赠送成功', data: result };
        }
        catch (error) {
            console.error('赠送积分失败:', error);
            return { code: 500, msg: error instanceof Error ? error.message : '赠送失败' };
        }
    }
    async getStatistics(userId) {
        try {
            await this.verifyAdmin(userId);
            const stats = await this.adminService.getStatistics();
            return { code: 200, msg: 'success', data: stats };
        }
        catch (error) {
            console.error('获取统计失败:', error);
            return { code: 500, msg: error instanceof Error ? error.message : '获取失败' };
        }
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('users'),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getUsers", null);
__decorate([
    (0, common_1.Get)('users/search'),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('keyword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "searchUsers", null);
__decorate([
    (0, common_1.Post)('users/:id/admin'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "setAdmin", null);
__decorate([
    (0, common_1.Post)('users/:id/credits'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "giftCredits", null);
__decorate([
    (0, common_1.Get)('statistics'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getStatistics", null);
exports.AdminController = AdminController = __decorate([
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService,
        auth_service_1.AuthService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map