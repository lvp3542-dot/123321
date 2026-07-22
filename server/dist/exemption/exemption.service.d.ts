export declare class ExemptionService {
    getExemptionList(): Promise<any[]>;
    publishExemption(title: string, content: string, effectiveDate: string, expireDate?: string): Promise<any>;
    updateExemption(exemptionId: number, updates: {
        title?: string;
        content?: string;
        status?: string;
    }): Promise<any>;
    deleteExemption(exemptionId: number): Promise<{
        success: boolean;
    }>;
    getAllExemptions(page?: number, limit?: number): Promise<{
        list: any[];
        total: number | null;
        page: number;
        limit: number;
    }>;
}
