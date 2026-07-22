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
exports.TrainingsController = void 0;
const common_1 = require("@nestjs/common");
const trainings_service_1 = require("./trainings.service");
let TrainingsController = class TrainingsController {
    constructor(trainingsService) {
        this.trainingsService = trainingsService;
    }
    async list(userId, user_id) {
        try {
            const effectiveUserId = userId || user_id;
            const result = await this.trainingsService.list(effectiveUserId);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('培训列表查询失败:', error);
            return { code: 500, msg: error?.message || '查询失败', data: null };
        }
    }
    async detail(id) {
        try {
            const result = await this.trainingsService.detail(Number(id));
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('培训详情查询失败:', error);
            return { code: 500, msg: error?.message || '查询失败', data: null };
        }
    }
    async create(body) {
        try {
            if (!body.user_id) {
                return { code: 400, msg: '缺少用户ID', data: null };
            }
            if (!body.content) {
                return { code: 400, msg: '缺少培训内容', data: null };
            }
            const result = await this.trainingsService.create(body);
            return { code: 200, msg: '录入成功', data: result };
        }
        catch (error) {
            console.error('培训录入失败:', error);
            return { code: 500, msg: error?.message || '录入失败', data: null };
        }
    }
    async search(body) {
        try {
            if (!body.keyword) {
                return { code: 400, msg: '缺少搜索关键词', data: null };
            }
            const result = await this.trainingsService.search(body.keyword, body.user_id);
            return { code: 200, msg: '查询成功', data: result };
        }
        catch (error) {
            console.error('培训搜索失败:', error);
            return { code: 500, msg: error?.message || '搜索失败', data: null };
        }
    }
};
exports.TrainingsController = TrainingsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('userId')),
    __param(1, (0, common_1.Query)('user_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], TrainingsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TrainingsController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TrainingsController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('search'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TrainingsController.prototype, "search", null);
exports.TrainingsController = TrainingsController = __decorate([
    (0, common_1.Controller)('trainings'),
    __metadata("design:paramtypes", [trainings_service_1.TrainingsService])
], TrainingsController);
//# sourceMappingURL=trainings.controller.js.map