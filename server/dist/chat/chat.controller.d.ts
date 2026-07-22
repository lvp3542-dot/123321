import { ChatService } from './chat.service';
export declare class ChatController {
    private readonly chatService;
    constructor(chatService: ChatService);
    sendMessage(body: {
        userId: string;
        message: string;
        sessionId?: string;
        context?: any;
    }, req: any): Promise<any>;
    sendVoiceMessage(body: {
        userId: string;
        audioBase64: string;
        sessionId?: string;
    }, req: any): Promise<any>;
    getHistory(userId: string, sessionId: string, limit: number, req: any): Promise<any[]>;
    clearHistory(body: {
        userId: string;
        sessionId: string;
    }, req: any): Promise<{
        success: boolean;
    }>;
    executeAction(body: {
        userId: string;
        action: string;
        data?: any;
    }, req: any): Promise<any>;
}
