export declare class RectificationsService {
    list(hazardId?: number, userId?: string): Promise<any[]>;
    create(body: {
        hazard_id: number;
        user_id: string;
        measure: string;
        progress?: number;
    }): Promise<any>;
    update(id: number, body: {
        measure?: string;
        progress?: number;
        status?: string;
    }): Promise<any>;
    completeHazard(hazardId: number): Promise<any>;
}
