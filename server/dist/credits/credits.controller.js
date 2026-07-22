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
exports.CreditsController = void 0;
const common_1 = require("@nestjs/common");
const credits_service_1 = require("./credits.service");
const security_guard_1 = require("../security/security.guard");
const user_auth_guard_1 = require("../auth/user-auth.guard");
let CreditsController = class CreditsController {
    constructor(creditsService) {
        this.creditsService = creditsService;
    }
    async getBalance(req, userId) {
        try {
            const finalUserId = userId || req.userId;
            if (!finalUserId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.creditsService.getBalance(finalUserId);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('积分余额查询失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: { balance: 0 } }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getLogs(req, userId, page, limit) {
        try {
            const finalUserId = userId || req.userId;
            if (!finalUserId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const safePage = Math.max(1, Number(page) || 1);
            const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
            const result = await this.creditsService.getLogs(finalUserId, safePage, safeLimit);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('积分日志查询失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: [] }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getPackages() {
        try {
            const result = await this.creditsService.getPackages();
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('套餐查询失败:', error);
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: [] }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async consume(body, req) {
        try {
            if (!body.amount || body.amount <= 0 || body.amount > 1000) {
                throw new common_1.HttpException({ code: 400, msg: '积分数量无效（1-1000）', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            if (!body.type) {
                throw new common_1.HttpException({ code: 400, msg: '消耗类型必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const userId = body.userId || req.userId;
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.creditsService.consume(userId, body.amount, body.description, body.type);
            return { code: 200, msg: result.success ? '消耗成功' : result.message, data: result };
        }
        catch (error) {
            console.error('积分消耗失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '消耗失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async recharge(body, req) {
        try {
            if (!body.packageId) {
                throw new common_1.HttpException({ code: 400, msg: '缺少套餐ID', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const userId = body.userId || req.userId;
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.creditsService.recharge(userId, body.packageId);
            return { code: 200, msg: '充值成功', data: result };
        }
        catch (error) {
            console.error('充值失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '充值失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async gift(body) {
        try {
            if (!body.userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.creditsService.giftNewUser(body.userId);
            return { code: 200, msg: result.message, data: result };
        }
        catch (error) {
            console.error('赠送积分失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '赠送失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.CreditsController = CreditsController;
__decorate([
    (0, common_1.Get)('balance'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "getBalance", null);
__decorate([
    (0, common_1.Get)('logs'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('userId')),
    __param(2, (0, common_1.Query)('page')),
    __param(3, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Number, Number]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "getLogs", null);
__decorate([
    (0, common_1.Get)('packages'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "getPackages", null);
__decorate([
    (0, common_1.Post)('consume'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "consume", null);
__decorate([
    (0, common_1.Post)('recharge'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "recharge", null);
__decorate([
    (0, common_1.Post)('gift'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CreditsController.prototype, "gift", null);
exports.CreditsController = CreditsController = __decorate([
    (0, common_1.Controller)('credits'),
    __metadata("design:paramtypes", [credits_service_1.CreditsService])
], CreditsController);
//# sourceMappingURL=credits.controller.js.map