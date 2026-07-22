export declare class FeedbackService {
    submitFeedback(userId: string, type: string, content: string): Promise<any>;
    getAllFeedbacks(page?: number, limit?: number): Promise<{
        list: any[];
        total: number | null;
        page: number;
        limit: number;
    }>;
    handleFeedback(feedbackId: number, status: string, reply?: string): Promise<any>;
    getUserFeedbacks(userId: string): Promise<any[]>;
}
