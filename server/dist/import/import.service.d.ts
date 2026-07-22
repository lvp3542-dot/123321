export declare class ImportService {
    private supabase;
    importHazards(userId: string, data: any[]): Promise<{
        code: number;
        msg: string;
        data: {
            success: number;
            failed: number;
            errors: any[];
        };
    }>;
    importTrainings(userId: string, data: any[]): Promise<{
        code: number;
        msg: string;
        data: {
            success: number;
            failed: number;
            errors: any[];
        };
    }>;
    private determineHazardLevel;
    private calculateDeadline;
}
