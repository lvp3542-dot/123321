import { CanActivate, ExecutionContext } from '@nestjs/common';
export declare class RateLimitGuard implements CanActivate {
    private requestCounts;
    private readonly maxRequestsPerMinute;
    private readonly windowMs;
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare class AIRateLimitGuard implements CanActivate {
    private requestCounts;
    private readonly maxRequestsPerMinute;
    private readonly windowMs;
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare class UploadRateLimitGuard implements CanActivate {
    private uploadCounts;
    private readonly maxUploadsPerHour;
    private readonly maxTotalSizePerHour;
    private readonly windowMs;
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare class DataIsolationGuard implements CanActivate {
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare class DeviceLimitService {
    private deviceCounts;
    private readonly maxAccountsPerDevice;
    private readonly cooldownMs;
    checkDeviceLimit(deviceId: string): Promise<{
        allowed: boolean;
        reason?: string;
    }>;
    recordDeviceRegister(deviceId: string): Promise<void>;
    getDeviceStats(deviceId: string): {
        count: number;
        lastRegister: Date;
    } | undefined;
}
