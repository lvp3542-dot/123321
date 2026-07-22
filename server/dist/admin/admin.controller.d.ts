import { AdminService } from './admin.service';
import { AuthService } from '../auth/auth.service';
export declare class AdminController {
    private adminService;
    private authService;
    constructor(adminService: AdminService, authService: AuthService);
    private verifyAdmin;
    getUsers(userId: string, page?: number, limit?: number): Promise<{
        code: number;
        msg: string;
        data: {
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
        };
    } | {
        code: number;
        msg: string;
        data?: undefined;
    }>;
    searchUsers(userId: string, keyword: string): Promise<{
        code: number;
        msg: string;
        data: {
            id: any;
            nick_name: any;
            avatar_url: any;
            is_admin: any;
            openid: any;
        }[];
    } | {
        code: number;
        msg: string;
        data?: undefined;
    }>;
    setAdmin(targetUserId: string, body: {
        userId: string;
        isAdmin: boolean;
    }): Promise<{
        code: number;
        msg: string;
    }>;
    giftCredits(targetUserId: string, body: {
        userId: string;
        amount: number;
        reason: string;
    }): Promise<{
        code: number;
        msg: string;
        data: {
            success: boolean;
            newBalance: any;
        };
    } | {
        code: number;
        msg: string;
        data?: undefined;
    }>;
    getStatistics(userId: string): Promise<{
        code: number;
        msg: string;
        data: {
            userCount: number;
            hazardCount: number;
            trainingCount: number;
            rectificationCount: number;
            knowledgeCount: number;
            todayChatCount: number;
            totalCreditsConsumed: number;
        };
    } | {
        code: number;
        msg: string;
        data?: undefined;
    }>;
}
