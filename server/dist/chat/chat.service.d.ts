import { CreditsService } from '../credits/credits.service';
import { ConfigService } from '@nestjs/config';
export type IntentType = 'query' | 'rectification' | 'hazard_record' | 'training_record' | 'generate_report' | 'export' | 'batch_import' | 'knowledge_query' | 'unknown';
export interface SlotState {
    hazardType?: string;
    hazardLevel?: string;
    hazardLocation?: string;
    hazardDescription?: string;
    inspectionSource?: string;
    inspectionDate?: string;
    trainingDate?: string;
    trainingContent?: string;
    trainingParticipantCount?: number;
    rectificationHazardId?: number;
    rectificationStatus?: string;
    reportType?: string;
    queryTimeRange?: string;
    queryType?: string;
    queryStatus?: string;
    querySource?: string;
    currentStep?: string;
    currentIntent?: string;
    expectingInput?: string;
    contextHistory?: string[];
}
export declare class ChatService {
    private creditsService;
    private configService;
    private deepseekApiKey;
    private deepseekBaseUrl;
    constructor(creditsService: CreditsService, configService: ConfigService);
    processMessage(userId: string, message: string, sessionId?: string, context?: any): Promise<any>;
    processVoiceMessage(userId: string, audioBase64: string, sessionId?: string): Promise<any>;
    getHistory(userId: string, sessionId?: string, limit?: number): Promise<any[]>;
    clearHistory(userId: string, sessionId?: string): Promise<{
        success: boolean;
    }>;
    executeQuickAction(userId: string, action: string, data?: any): Promise<any>;
    handleMessage(userId: string, message: string, sessionId?: string): Promise<any>;
    private recognizeIntent;
    private handleQuery;
    private handleRectification;
    private handleHazardRecord;
    private handleTrainingRecord;
    private handleReport;
    private handleKnowledgeQuery;
    private getOrCreateSlotState;
    private saveConversation;
}
