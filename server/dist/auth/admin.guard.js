"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminGuard = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let AdminGuard = class AdminGuard {
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            throw new common_1.HttpException({
                code: 401,
                msg: '未登录',
                data: null,
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data: profile, error } = await client
            .from('profiles')
            .select('is_admin')
            .eq('id', userId)
            .single();
        if (error || !profile) {
            console.error('Admin guard error:', error);
            throw new common_1.HttpException({
                code: 403,
                msg: '无权访问',
                data: null,
            }, common_1.HttpStatus.FORBIDDEN);
        }
        if (!profile.is_admin) {
            throw new common_1.HttpException({
                code: 403,
                msg: '需要管理员权限',
                data: null,
            }, common_1.HttpStatus.FORBIDDEN);
        }
        return true;
    }
};
exports.AdminGuard = AdminGuard;
exports.AdminGuard = AdminGuard = __decorate([
    (0, common_1.Injectable)()
], AdminGuard);
//# sourceMappingURL=admin.guard.js.map