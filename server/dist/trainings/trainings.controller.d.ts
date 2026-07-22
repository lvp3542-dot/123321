import { TrainingsService } from './trainings.service';
export declare class TrainingsController {
    private readonly trainingsService;
    constructor(trainingsService: TrainingsService);
    list(userId?: string, user_id?: string): Promise<{
        code: number;
        msg: string;
        data: any[];
    } | {
        code: number;
        msg: any;
        data: null;
    }>;
    detail(id: string): Promise<{
        code: number;
        msg: string;
        data: any;
    } | {
        code: number;
        msg: any;
        data: null;
    }>;
    create(body: {
        title: string;
        content: string;
        participants: number;
        duration: number;
        training_date: string;
        user_id: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any;
    } | {
        code: number;
        msg: any;
        data: null;
    }>;
    search(body: {
        keyword: string;
        user_id?: string;
    }): Promise<{
        code: number;
        msg: string;
        data: any[];
    } | {
        code: number;
        msg: any;
        data: null;
    }>;
}
