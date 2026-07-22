export declare class AuthService {
    wxLogin(code: string): Promise<{
        userId: any;
        isNewUser: boolean;
        nickName: any;
        avatarUrl: any;
        isAdmin: any;
        openid: string;
        credits: any;
    }>;
    updateProfile(userId: string, nickName: string): Promise<{
        userId: any;
        nickName: any;
    }>;
    uploadAvatar(userId: string, file: Express.Multer.File): Promise<{
        avatarUrl: string;
    }>;
    private getWxOpenid;
    private giftNewUserCredits;
    verifyUser(userId: string): Promise<boolean>;
    getUserInfo(userId: string): Promise<{
        userId: any;
        nickName: any;
        avatarUrl: any;
        isAdmin: any;
        openid: any;
        credits: any;
    }>;
    checkAdmin(userId: string): Promise<boolean>;
}
