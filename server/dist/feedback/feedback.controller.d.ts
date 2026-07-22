import { FeedbackService } from './feedback.service';
export declare class FeedbackController {
    private feedbackService;
    constructor(feedbackService: FeedbackService);
    submitFeedback(body: {
        userId: string;
        type: string;
        content: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
    getUserFeedbacks(userId: string): Promise<{
        code: number;
        msg: string;
        data: any[];
    } | {
        code: number;
        msg: string;
        data: null;
    }>;
    getAllFeedbacks(page?: number, limit?: number): Promise<{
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
    handleFeedback(body: {
        feedbackId: number;
        status: string;
        reply?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    }>;
}
