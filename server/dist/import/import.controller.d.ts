import { ImportService } from './import.service';
export declare class ImportController {
    private readonly importService;
    constructor(importService: ImportService);
    importHazards(body: {
        userId: string;
        data: any[];
    }): Promise<{
        code: number;
        msg: string;
        data: {
            success: number;
            failed: number;
            errors: any[];
        };
    }>;
    importTrainings(body: {
        userId: string;
        data: any[];
    }): Promise<{
        code: number;
        msg: string;
        data: {
            success: number;
            failed: number;
            errors: any[];
        };
    }>;
}
