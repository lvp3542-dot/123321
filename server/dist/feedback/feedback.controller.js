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
exports.FeedbackController = void 0;
const common_1 = require("@nestjs/common");
const feedback_service_1 = require("./feedback.service");
const admin_guard_1 = require("../auth/admin.guard");
let FeedbackController = class FeedbackController {
    constructor(feedbackService) {
        this.feedbackService = feedbackService;
    }
    async submitFeedback(body) {
        try {
            const feedback = await this.feedbackService.submitFeedback(body.userId, body.type, body.content);
            return {
                code: 200,
                msg: '提交成功',
                data: feedback,
            };
        }
        catch (error) {
            console.error('提交反馈失败:', error);
            return {
                code: 500,
                msg: '提交失败',
                data: null,
            };
        }
    }
    async getUserFeedbacks(userId) {
        try {
            const feedbacks = await this.feedbackService.getUserFeedbacks(userId);
            return {
                code: 200,
                msg: '查询成功',
                data: feedbacks,
            };
        }
        catch (error) {
            console.error('查询反馈失败:', error);
            return {
                code: 500,
                msg: '查询失败',
                data: null,
            };
        }
    }
    async getAllFeedbacks(page = 1, limit = 20) {
        try {
            const result = await this.feedbackService.getAllFeedbacks(page, limit);
            return {
                code: 200,
                msg: '查询成功',
                data: result,
            };
        }
        catch (error) {
            console.error('查询反馈失败:', error);
            return {
                code: 500,
                msg: '查询失败',
                data: null,
            };
        }
    }
    async handleFeedback(body) {
        try {
            const feedback = await this.feedbackService.handleFeedback(body.feedbackId, body.status, body.reply);
            return {
                code: 200,
                msg: '处理成功',
                data: feedback,
            };
        }
        catch (error) {
            console.error('处理反馈失败:', error);
            return {
                code: 500,
                msg: '处理失败',
                data: null,
            };
        }
    }
};
exports.FeedbackController = FeedbackController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FeedbackController.prototype, "submitFeedback", null);
__decorate([
    (0, common_1.Get)('my'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeedbackController.prototype, "getUserFeedbacks", null);
__decorate([
    (0, common_1.Get)('all'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", Promise)
], FeedbackController.prototype, "getAllFeedbacks", null);
__decorate([
    (0, common_1.Post)('handle'),
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FeedbackController.prototype, "handleFeedback", null);
exports.FeedbackController = FeedbackController = __decorate([
    (0, common_1.Controller)('feedback'),
    __metadata("design:paramtypes", [feedback_service_1.FeedbackService])
], FeedbackController);
//# sourceMappingURL=feedback.controller.js.map