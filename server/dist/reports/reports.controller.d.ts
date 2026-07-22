import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    list(userId?: string, user_id?: string): Promise<{
        code: number;
        msg: string;
        data: any[];
    }>;
    statistics(userId?: string, user_id?: string): Promise<{
        code: number;
        msg: string;
        data: {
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
        };
    }>;
    generate(body: {
        title: string;
        type: string;
        user_id: string;
        start_date?: string;
        end_date?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
}
