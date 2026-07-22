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
exports.HazardsController = void 0;
const common_1 = require("@nestjs/common");
const hazards_service_1 = require("./hazards.service");
const user_auth_guard_1 = require("../auth/user-auth.guard");
const security_guard_1 = require("../security/security.guard");
let HazardsController = class HazardsController {
    constructor(hazardsService) {
        this.hazardsService = hazardsService;
    }
    async statistics(userId, startDate, endDate) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.hazardsService.getStatistics(userId, startDate, endDate);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('统计查询失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async list(status, userId, user_id, page, limit) {
        try {
            const effectiveUserId = userId || user_id;
            if (!effectiveUserId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const safePage = Math.max(1, Number(page) || 1);
            const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
            const result = await this.hazardsService.list(status, effectiveUserId, safePage, safeLimit);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('隐患列表查询失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async detail(id, userId) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.hazardsService.detail(id, userId);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('隐患详情查询失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            if (error?.message === '无权访问此数据') {
                throw new common_1.HttpException({ code: 403, msg: '无权访问此数据', data: null }, common_1.HttpStatus.FORBIDDEN);
            }
            throw new common_1.HttpException({ code: 500, msg: error?.message || '查询失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async create(body) {
        try {
            if (!body.user_id) {
                throw new common_1.HttpException({ code: 400, msg: '缺少用户ID', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            if (!body.description || body.description.trim().length === 0) {
                throw new common_1.HttpException({ code: 400, msg: '缺少隐患描述', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            if (body.description.length > 500) {
                throw new common_1.HttpException({ code: 400, msg: '隐患描述不能超过500字符', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.hazardsService.create(body);
            return { code: 200, msg: '录入成功', data: result };
        }
        catch (error) {
            console.error('隐患录入失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '录入失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async search(body) {
        try {
            if (!body.keyword || body.keyword.trim().length === 0) {
                throw new common_1.HttpException({ code: 400, msg: '缺少搜索关键词', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const safePage = Math.max(1, Number(body.page) || 1);
            const safeLimit = Math.min(100, Math.max(1, Number(body.limit) || 20));
            const result = await this.hazardsService.search(body.keyword.trim(), body.user_id, safePage, safeLimit);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('隐患搜索失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            throw new common_1.HttpException({ code: 500, msg: error?.message || '搜索失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async rectify(id, userId) {
        try {
            if (!userId) {
                throw new common_1.HttpException({ code: 400, msg: '用户ID必填', data: null }, common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.hazardsService.rectify(Number(id), userId);
            return { code: 200, msg: '整改完成', data: result };
        }
        catch (error) {
            console.error('整改更新失败:', error);
            if (error instanceof common_1.HttpException)
                throw error;
            if (error?.message === '无权修改此数据') {
                throw new common_1.HttpException({ code: 403, msg: '无权修改此数据', data: null }, common_1.HttpStatus.FORBIDDEN);
            }
            throw new common_1.HttpException({ code: 500, msg: error?.message || '整改失败', data: null }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.HazardsController = HazardsController;
__decorate([
    (0, common_1.Get)('statistics'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "statistics", null);
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('userId')),
    __param(2, (0, common_1.Query)('user_id')),
    __param(3, (0, common_1.Query)('page')),
    __param(4, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Number, Number]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('search'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard, security_guard_1.RateLimitGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "search", null);
__decorate([
    (0, common_1.Post)(':id/rectify'),
    (0, common_1.UseGuards)(user_auth_guard_1.UserAuthGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], HazardsController.prototype, "rectify", null);
exports.HazardsController = HazardsController = __decorate([
    (0, common_1.Controller)('hazards'),
    __metadata("design:paramtypes", [hazards_service_1.HazardsService])
], HazardsController);
//# sourceMappingURL=hazards.controller.js.map