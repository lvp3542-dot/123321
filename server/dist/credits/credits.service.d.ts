import { CacheService } from '@/cache/cache.service';
export declare class CreditsService {
    private cacheService;
    private supabase;
    constructor(cacheService: CacheService);
    getBalance(userId: string): Promise<{
        balance: any;
    }>;
    getLogs(userId: string, page?: number, limit?: number): Promise<{
        items: any[];
        total: number;
        page: number;
        limit: number;
        hasMore: boolean;
    }>;
    getPackages(): Promise<any[]>;
    recharge(userId: string, packageId: string): Promise<{
        success: boolean;
        balance: any;
        packageName: any;
        credits: any;
    }>;
    giftNewUser(userId: string): Promise<{
        success: boolean;
        message: string;
        balance: any;
    } | {
        success: boolean;
        balance: number;
        message?: undefined;
    }>;
    consume(userId: string, amount: number, description: string, operationType?: string): Promise<{
        success: boolean;
        message: string;
        balance: any;
        consumed?: undefined;
    } | {
        success: boolean;
        balance: number;
        consumed: number;
        message?: undefined;
    }>;
}
