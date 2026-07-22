import { RectificationsService } from './rectifications.service';
export declare class RectificationsController {
    private readonly rectificationsService;
    constructor(rectificationsService: RectificationsService);
    list(hazardId?: string, userId?: string, user_id?: string): Promise<{
        code: number;
        msg: string;
        data: any[];
    }>;
    create(body: {
        hazard_id: number;
        user_id: string;
        measure: string;
        progress?: number;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    update(id: string, body: {
        measure?: string;
        progress?: number;
        status?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    completeHazard(hazardId: string): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
}
