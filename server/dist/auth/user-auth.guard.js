"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserAuthGuard = void 0;
const common_1 = require("@nestjs/common");
let UserAuthGuard = class UserAuthGuard {
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            throw new common_1.HttpException({
                code: 401,
                msg: '未登录，请先登录',
                data: null,
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(userId)) {
            throw new common_1.HttpException({
                code: 401,
                msg: '用户ID格式无效',
                data: null,
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
        request.userId = userId;
        return true;
    }
};
exports.UserAuthGuard = UserAuthGuard;
exports.UserAuthGuard = UserAuthGuard = __decorate([
    (0, common_1.Injectable)()
], UserAuthGuard);
//# sourceMappingURL=user-auth.guard.js.map