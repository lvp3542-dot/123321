import { AuthService } from './auth.service';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    wxLogin(body: {
        code: string;
    }): Promise<{
        code: number;
        msg: string;
        data: {
            userId: any;
            isNewUser: boolean;
            nickName: any;
            avatarUrl: any;
            isAdmin: any;
            openid: string;
            credits: any;
        };
    }>;
    updateProfile(body: {
        userId: string;
        nickName: string;
    }): Promise<{
        code: number;
        msg: string;
        data: {
            userId: any;
            nickName: any;
        };
    }>;
    uploadAvatar(file: Express.Multer.File, body: {
        userId: string;
    }): Promise<{
        code: number;
        msg: string;
        data: {
            avatarUrl: string;
        };
    }>;
    verifyUser(userId: string): Promise<{
        code: number;
        msg: string;
        data: {
            valid: boolean;
        };
    }>;
    getUserInfo(userId: string): Promise<{
        code: number;
        msg: string;
        data: {
            userId: any;
            nickName: any;
            avatarUrl: any;
            isAdmin: any;
            openid: any;
            credits: any;
        };
    }>;
    checkAdmin(userId: string): Promise<{
        code: number;
        msg: string;
        data: {
            isAdmin: boolean;
        };
    }>;
}
