import { CreditsService } from './credits.service';
export declare class CreditsController {
    private readonly creditsService;
    constructor(creditsService: CreditsService);
    getBalance(req: any, userId?: string): Promise<{
        code: number;
        msg: string;
        data: {
            balance: any;
        };
    }>;
    getLogs(req: any, userId?: string, page?: number, limit?: number): Promise<{
        code: number;
        msg: string;
        data: {
            items: any[];
            total: number;
            page: number;
            limit: number;
            hasMore: boolean;
        };
    }>;
    getPackages(): Promise<{
        code: number;
        msg: string;
        data: any[];
    }>;
    consume(body: {
        amount: number;
        description: string;
        type: string;
        userId?: string;
    }, req: any): Promise<{
        code: number;
        msg: string | undefined;
        data: {
            success: boolean;
            message: string;
            balance: any;
            consumed?: undefined;
        } | {
            success: boolean;
            balance: number;
            consumed: number;
            message?: undefined;
        };
    }>;
    recharge(body: {
        packageId: string;
        userId?: string;
    }, req: any): Promise<{
        code: number;
        msg: string;
        data: {
            success: boolean;
            balance: any;
            packageName: any;
            credits: any;
        };
    }>;
    gift(body: {
        userId: string;
    }): Promise<{
        code: number;
        msg: string | undefined;
        data: {
            success: boolean;
            message: string;
            balance: any;
        } | {
            success: boolean;
            balance: number;
            message?: undefined;
        };
    }>;
}
