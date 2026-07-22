export declare class TrainingsService {
    list(userId?: string): Promise<any[]>;
    detail(id: number): Promise<any>;
    create(body: {
        title: string;
        content: string;
        participants: number;
        duration: number;
        training_date: string;
        user_id: string;
    }): Promise<any>;
    search(keyword: string, userId?: string): Promise<any[]>;
}
