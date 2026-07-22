export declare class KnowledgeService {
    private supabase;
    getAllFiles(): Promise<any[]>;
    getAdminFiles(): Promise<any[]>;
    getUserFiles(userId: string): Promise<any[]>;
    uploadFile(fileName: string, fileType: string, fileUrl: string, fileSize: number, category: string, uploadedBy: string, isAdminOnly: boolean, content?: string): Promise<any>;
    deleteFile(fileId: number, userId: string, isAdmin: boolean): Promise<{
        success: boolean;
    }>;
    getFileById(fileId: number): Promise<any>;
    getKnowledgeContent(category?: string): Promise<{
        filename: any;
        type: any;
        category: any;
        content: any;
    }[]>;
}
