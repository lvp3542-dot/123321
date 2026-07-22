export declare class HazardsService {
    list(status?: string, userId?: string, page?: number, limit?: number): Promise<{
        items: any[];
        total: number;
        page: number;
        limit: number;
        hasMore: boolean;
    }>;
    detail(idOrCode: string | number, userId?: string): Promise<{
        hazard: any;
        rectifications: any[];
    }>;
    create(body: {
        type: string;
        level: string;
        location: string;
        description: string;
        source?: string;
        deadline?: string;
        user_id: string;
    }): Promise<any>;
    search(keyword: string, userId?: string, page?: number, limit?: number): Promise<{
        items: any[];
        total: number;
        page: number;
        limit: number;
        keyword: string;
    }>;
    updateStatus(id: number, status: string, userId: string): Promise<any>;
    getStatistics(userId: string, startDate?: string, endDate?: string): Promise<{
        total: number;
        rectified: number;
        pending: number;
        rectificationRate: number;
        typeDistribution: Record<string, number>;
    }>;
    rectify(id: number, userId?: string): Promise<any>;
}
