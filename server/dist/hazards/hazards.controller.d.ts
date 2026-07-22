import { HazardsService } from './hazards.service';
export declare class HazardsController {
    private readonly hazardsService;
    constructor(hazardsService: HazardsService);
    statistics(userId: string, startDate?: string, endDate?: string): Promise<{
        code: number;
        msg: string;
        data: {
            total: number;
            rectified: number;
            pending: number;
            rectificationRate: number;
            typeDistribution: Record<string, number>;
        };
    }>;
    list(status?: string, userId?: string, user_id?: string, page?: number, limit?: number): Promise<{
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
    detail(id: string, userId?: string): Promise<{
        code: number;
        msg: string;
        data: {
            hazard: any;
            rectifications: any[];
        };
    }>;
    create(body: {
        source: string;
        inspection_date: string;
        description: string;
        type: string;
        level: string;
        location: string;
        user_id: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    search(body: {
        keyword: string;
        user_id?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        code: number;
        msg: string;
        data: {
            items: any[];
            total: number;
            page: number;
            limit: number;
            keyword: string;
        };
    }>;
    rectify(id: string, userId?: string): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
}
