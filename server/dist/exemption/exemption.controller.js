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
exports.ExemptionController = void 0;
const common_1 = require("@nestjs/common");
const exemption_service_1 = require("./exemption.service");
const admin_guard_1 = require("../auth/admin.guard");
let ExemptionController = class ExemptionController {
    constructor(exemptionService) {
        this.exemptionService = exemptionService;
    }
    async getExemptionList() {
        try {
            const exemptions = await this.exemptionService.getExemptionList();
            return {
                code: 200,
                msg: '查询成功',
                data: exemptions,
            };
        }
        catch (error) {
            console.error('查询免责条款失败:', error);
            return {
                code: 500,
                msg: '查询失败',
                data: null,
            };
        }
    }
    async publishExemption(body) {
        try {
            const exemption = await this.exemptionService.publishExemption(body.title, body.content, body.effectiveDate, body.expireDate);
            return {
                code: 200,
                msg: '发布成功',
                data: exemption,
            };
        }
        catch (error) {
            console.error('发布免责条款失败:', error);
            return {
                code: 500,
                msg: '发布失败',
                data: null,
            };
        }
    }
    async updateExemption(body) {
        try {
            const exemption = await this.exemptionService.updateExemption(body.exemptionId, {
                title: body.title,
                content: body.content,
                status: body.status,
            });
            return {
                code: 200,
                msg: '更新成功',
                data: exemption,
            };
        }
        catch (error) {
            console.error('更新免责条款失败:', error);
            return {
                code: 500,
                msg: '更新失败',
                data: null,
            };
        }
    }
    async deleteExemption(id) {
        try {
            await this.exemptionService.deleteExemption(id);
            return {
                code: 200,
                msg: '删除成功',
                data: null,
            };
        }
        catch (error) {
            console.error('删除免责条款失败:', error);
            return {
                code: 500,
                msg: '删除失败',
                data: null,
            };
        }
    }
    async getAllExemptions(userId, page = 1, limit = 20) {
        try {
            const result = await this.exemptionService.getAllExemptions(page, limit);
            return {
                code: 200,
                msg: '查询成功',
                data: result,
            };
        }
        catch (error) {
            console.error('查询免责条款失败:', error);
            return {
                code: 500,
                msg: '查询失败',
                data: null,
            };
        }
    }
};
exports.ExemptionController = ExemptionController;
__decorate([
    (0, common_1.Get)('list'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ExemptionController.prototype, "getExemptionList", null);
__decorate([
    (0, common_1.Post)('publish'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ExemptionController.prototype, "publishExemption", null);
__decorate([
    (0, common_1.Post)('update'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ExemptionController.prototype, "updateExemption", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], ExemptionController.prototype, "deleteExemption", null);
__decorate([
    (0, common_1.Get)('all'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number]),
    __metadata("design:returntype", Promise)
], ExemptionController.prototype, "getAllExemptions", null);
exports.ExemptionController = ExemptionController = __decorate([
    (0, common_1.Controller)('exemption'),
    __metadata("design:paramtypes", [exemption_service_1.ExemptionService])
], ExemptionController);
//# sourceMappingURL=exemption.controller.js.map