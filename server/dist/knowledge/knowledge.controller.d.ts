import { KnowledgeService } from './knowledge.service';
import { AuthService } from '../auth/auth.service';
import type { Request } from 'express';
export declare class KnowledgeController {
    private knowledgeService;
    private authService;
    constructor(knowledgeService: KnowledgeService, authService: AuthService);
    private decodeFileName;
    private parseFileContent;
    getAllFiles(): Promise<{
        code: number;
        msg: string;
        data: {
            id: any;
            file_name: any;
            file_type: any;
            category: any;
            created_at: any;
            file_url: any;
            description: any;
            is_admin_only: boolean;
        }[];
    }>;
    uploadFile(file: Express.Multer.File, body: {
        userId: string;
        category: string;
        isAdminOnly: string;
        filename?: string;
    }, req: Request): Promise<{
        code: number;
        msg: string;
        data?: undefined;
        error?: undefined;
    } | {
        code: number;
        msg: string;
        data: {
            fileId: any;
            fileName: string;
            fileUrl: string;
            contentPreview: string;
        };
        error?: undefined;
    } | {
        code: number;
        msg: string;
        error: any;
        data?: undefined;
    }>;
    deleteFile(fileId: string, userId: string): Promise<{
        code: number;
        msg: any;
    }>;
}
