export declare class ProfilesService {
    getProfile(userId: string): Promise<any>;
    updateProfile(userId: string, data: {
        nickName?: string;
        avatarUrl?: string;
    }): Promise<any>;
    updateOrganization(userId: string, data: {
        enterpriseId?: string;
        mineId?: string;
    }): Promise<any>;
}
