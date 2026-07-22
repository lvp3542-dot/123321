import { ConfigService } from '@nestjs/config';
export declare class AdminService {
    private configService;
    private supabase;
    constructor(configService: ConfigService);
    getAllUsers(page?: number, limit?: number): Promise<{
        users: {
            balance: any;
            id: any;
            nick_name: any;
            avatar_url: any;
            is_admin: any;
            created_at: any;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    searchUsers(keyword: string): Promise<{
        id: any;
        nick_name: any;
        avatar_url: any;
        is_admin: any;
        openid: any;
    }[]>;
    setAdmin(userId: string, isAdmin: boolean): Promise<{
        success: boolean;
    }>;
    giftCredits(userId: string, amount: number, reason: string): Promise<{
        success: boolean;
        newBalance: any;
    }>;
    getStatistics(): Promise<{
        userCount: number;
        hazardCount: number;
        trainingCount: number;
        rectificationCount: number;
        knowledgeCount: number;
        todayChatCount: number;
        totalCreditsConsumed: number;
    }>;
}
