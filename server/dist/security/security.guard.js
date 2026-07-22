"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeviceLimitService = exports.DataIsolationGuard = exports.UploadRateLimitGuard = exports.AIRateLimitGuard = exports.RateLimitGuard = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
let RateLimitGuard = class RateLimitGuard {
    constructor() {
        this.requestCounts = new Map();
        this.maxRequestsPerMinute = 10;
        this.windowMs = 60 * 1000;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            return true;
        }
        const key = `${userId}:${request.route?.path || request.url}`;
        const now = new Date();
        const record = this.requestCounts.get(key);
        if (record) {
            const elapsed = now.getTime() - record.lastRequest.getTime();
            if (elapsed < this.windowMs) {
                if (record.count >= this.maxRequestsPerMinute) {
                    console.warn(`频率限制触发: 用户 ${userId} 在 ${request.url} 超过限制`);
                    throw new common_1.HttpException({
                        code: 429,
                        msg: '请求过于频繁，请稍后再试',
                        data: null,
                    }, common_1.HttpStatus.TOO_MANY_REQUESTS);
                }
                record.count++;
            }
            else {
                this.requestCounts.set(key, { count: 1, lastRequest: now });
            }
        }
        else {
            this.requestCounts.set(key, { count: 1, lastRequest: now });
        }
        return true;
    }
};
exports.RateLimitGuard = RateLimitGuard;
exports.RateLimitGuard = RateLimitGuard = __decorate([
    (0, common_1.Injectable)()
], RateLimitGuard);
let AIRateLimitGuard = class AIRateLimitGuard {
    constructor() {
        this.requestCounts = new Map();
        this.maxRequestsPerMinute = 5;
        this.windowMs = 60 * 1000;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            return true;
        }
        const key = `ai:${userId}`;
        const now = new Date();
        const record = this.requestCounts.get(key);
        if (record) {
            const elapsed = now.getTime() - record.lastRequest.getTime();
            if (elapsed < this.windowMs) {
                if (record.count >= this.maxRequestsPerMinute) {
                    console.warn(`AI频率限制触发: 用户 ${userId} 超过限制`);
                    throw new common_1.HttpException({
                        code: 429,
                        msg: 'AI对话请求过于频繁，请等待1分钟后再试',
                        data: { retryAfter: Math.ceil((this.windowMs - elapsed) / 1000) },
                    }, common_1.HttpStatus.TOO_MANY_REQUESTS);
                }
                record.count++;
            }
            else {
                this.requestCounts.set(key, { count: 1, lastRequest: now });
            }
        }
        else {
            this.requestCounts.set(key, { count: 1, lastRequest: now });
        }
        return true;
    }
};
exports.AIRateLimitGuard = AIRateLimitGuard;
exports.AIRateLimitGuard = AIRateLimitGuard = __decorate([
    (0, common_1.Injectable)()
], AIRateLimitGuard);
let UploadRateLimitGuard = class UploadRateLimitGuard {
    constructor() {
        this.uploadCounts = new Map();
        this.maxUploadsPerHour = 20;
        this.maxTotalSizePerHour = 100 * 1024 * 1024;
        this.windowMs = 60 * 60 * 1000;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            return true;
        }
        const key = `upload:${userId}`;
        const now = new Date();
        const record = this.uploadCounts.get(key);
        const fileSize = request.file?.size || 0;
        if (record) {
            const elapsed = now.getTime() - record.lastUpload.getTime();
            if (elapsed < this.windowMs) {
                if (record.count >= this.maxUploadsPerHour) {
                    console.warn(`上传频率限制触发: 用户 ${userId} 上传次数超限`);
                    throw new common_1.HttpException({
                        code: 429,
                        msg: `上传次数超限，每小时最多${this.maxUploadsPerHour}次，请稍后再试`,
                        data: null,
                    }, common_1.HttpStatus.TOO_MANY_REQUESTS);
                }
                if (record.totalSize + fileSize > this.maxTotalSizePerHour) {
                    console.warn(`上传大小限制触发: 用户 ${userId} 上传大小超限`);
                    throw new common_1.HttpException({
                        code: 429,
                        msg: `上传文件总大小超限，每小时最多100MB`,
                        data: null,
                    }, common_1.HttpStatus.TOO_MANY_REQUESTS);
                }
                record.count++;
                record.totalSize += fileSize;
            }
            else {
                this.uploadCounts.set(key, { count: 1, lastUpload: now, totalSize: fileSize });
            }
        }
        else {
            this.uploadCounts.set(key, { count: 1, lastUpload: now, totalSize: fileSize });
        }
        return true;
    }
};
exports.UploadRateLimitGuard = UploadRateLimitGuard;
exports.UploadRateLimitGuard = UploadRateLimitGuard = __decorate([
    (0, common_1.Injectable)()
], UploadRateLimitGuard);
let DataIsolationGuard = class DataIsolationGuard {
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const userId = request.query.userId || request.body?.userId;
        if (!userId) {
            return true;
        }
        const client = (0, supabase_client_1.getSupabaseClient)();
        const { data: user, error } = await client
            .from('users')
            .select('enterprise_id, mine_id, role')
            .eq('id', userId)
            .single();
        if (error || !user) {
            console.error('数据隔离校验失败: 无法获取用户信息', error);
            throw new common_1.HttpException({
                code: 403,
                msg: '无法验证用户身份',
                data: null,
            }, common_1.HttpStatus.FORBIDDEN);
        }
        if (user.role === 'admin') {
            return true;
        }
        const enterpriseId = request.query.enterpriseId || request.body?.enterpriseId;
        const mineId = request.query.mineId || request.body?.mineId;
        const hazardId = request.query.hazardId || request.body?.hazardId;
        const trainingId = request.query.trainingId || request.body?.trainingId;
        if (enterpriseId && enterpriseId !== user.enterprise_id) {
            console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问企业 ${enterpriseId}`);
            throw new common_1.HttpException({
                code: 403,
                msg: '无权访问其他企业的数据',
                data: null,
            }, common_1.HttpStatus.FORBIDDEN);
        }
        if (mineId && mineId !== user.mine_id) {
            console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问矿 ${mineId}`);
            throw new common_1.HttpException({
                code: 403,
                msg: '无权访问其他矿的数据',
                data: null,
            }, common_1.HttpStatus.FORBIDDEN);
        }
        if (hazardId) {
            const { data: hazard, error: hazardError } = await client
                .from('hazards')
                .select('enterprise_id, mine_id')
                .eq('id', hazardId)
                .single();
            if (hazardError || !hazard) {
                throw new common_1.HttpException({
                    code: 404,
                    msg: '隐患不存在',
                    data: null,
                }, common_1.HttpStatus.NOT_FOUND);
            }
            if (hazard.enterprise_id !== user.enterprise_id || hazard.mine_id !== user.mine_id) {
                console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问隐患 ${hazardId}`);
                throw new common_1.HttpException({
                    code: 403,
                    msg: '无权访问该隐患',
                    data: null,
                }, common_1.HttpStatus.FORBIDDEN);
            }
        }
        if (trainingId) {
            const { data: training, error: trainingError } = await client
                .from('trainings')
                .select('enterprise_id, mine_id')
                .eq('id', trainingId)
                .single();
            if (trainingError || !training) {
                throw new common_1.HttpException({
                    code: 404,
                    msg: '培训不存在',
                    data: null,
                }, common_1.HttpStatus.NOT_FOUND);
            }
            if (training.enterprise_id !== user.enterprise_id || training.mine_id !== user.mine_id) {
                console.warn(`数据隔离校验失败: 用户 ${userId} 尝试访问培训 ${trainingId}`);
                throw new common_1.HttpException({
                    code: 403,
                    msg: '无权访问该培训',
                    data: null,
                }, common_1.HttpStatus.FORBIDDEN);
            }
        }
        request.userEnterpriseId = user.enterprise_id;
        request.userMineId = user.mine_id;
        return true;
    }
};
exports.DataIsolationGuard = DataIsolationGuard;
exports.DataIsolationGuard = DataIsolationGuard = __decorate([
    (0, common_1.Injectable)()
], DataIsolationGuard);
let DeviceLimitService = class DeviceLimitService {
    constructor() {
        this.deviceCounts = new Map();
        this.maxAccountsPerDevice = 3;
        this.cooldownMs = 24 * 60 * 60 * 1000;
    }
    async checkDeviceLimit(deviceId) {
        const record = this.deviceCounts.get(deviceId);
        const now = new Date();
        if (record) {
            const elapsed = now.getTime() - record.lastRegister.getTime();
            if (elapsed < this.cooldownMs && record.count >= this.maxAccountsPerDevice) {
                return {
                    allowed: false,
                    reason: `该设备已注册 ${record.count} 个账号，请24小时后再试`,
                };
            }
            if (elapsed >= this.cooldownMs) {
                this.deviceCounts.set(deviceId, { count: 0, lastRegister: now });
            }
        }
        return { allowed: true };
    }
    async recordDeviceRegister(deviceId) {
        const record = this.deviceCounts.get(deviceId) || { count: 0, lastRegister: new Date() };
        this.deviceCounts.set(deviceId, {
            count: record.count + 1,
            lastRegister: new Date(),
        });
    }
    getDeviceStats(deviceId) {
        return this.deviceCounts.get(deviceId);
    }
};
exports.DeviceLimitService = DeviceLimitService;
exports.DeviceLimitService = DeviceLimitService = __decorate([
    (0, common_1.Injectable)()
], DeviceLimitService);
//# sourceMappingURL=security.guard.js.map