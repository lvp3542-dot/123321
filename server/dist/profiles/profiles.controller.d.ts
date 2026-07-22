import { ProfilesService } from './profiles.service';
export declare class ProfilesController {
    private readonly profilesService;
    constructor(profilesService: ProfilesService);
    getProfile(userId: string): Promise<{
        data: any;
    }>;
    updateProfile(body: {
        userId: string;
        nickName?: string;
        avatarUrl?: string;
    }): Promise<{
        data: any;
        message: string;
    }>;
    updateOrganization(body: {
        userId: string;
        enterpriseId?: string;
        mineId?: string;
    }): Promise<{
        data: any;
        message: string;
    }>;
}
