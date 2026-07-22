import { ExemptionService } from './exemption.service';
export declare class ExemptionController {
    private exemptionService;
    constructor(exemptionService: ExemptionService);
    getExemptionList(): Promise<{
        code: number;
        msg: string;
        data: any[];
    } | {
        code: number;
        msg: string;
        data: null;
    }>;
    publishExemption(body: {
        title: string;
        content: string;
        effectiveDate: string;
        expireDate?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    updateExemption(body: {
        exemptionId: number;
        title?: string;
        content?: string;
        status?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    deleteExemption(id: number): Promise<{
        code: number;
        msg: string;
        data: null;
    }>;
    getAllExemptions(userId: string, page?: number, limit?: number): Promise<{
        code: number;
        msg: string;
        data: {
            list: any[];
            total: number | null;
            page: number;
            limit: number;
        };
    } | {
        code: number;
        msg: string;
        data: null;
    }>;
}
