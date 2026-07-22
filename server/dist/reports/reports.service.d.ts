export declare class ReportsService {
    list(userId?: string): Promise<any[]>;
    statistics(userId?: string): Promise<{
        hazards: {
            total: number;
            pending: number;
            rectifying: number;
            completed: number;
            byLevel: {
                high: number;
                medium: number;
                low: number;
            };
            byType: Record<string, number>;
        };
        trainings: {
            total: number;
            participants: any;
            duration: any;
        };
    }>;
    generate(body: {
        title: string;
        type: string;
        user_id: string;
        start_date?: string;
        end_date?: string;
    }): Promise<any>;
}
