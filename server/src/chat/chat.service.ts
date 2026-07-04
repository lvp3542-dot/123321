import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';
import { CreditsService } from '../credits/credits.service';
import { Config, LLMClient, Message } from 'coze-coding-dev-sdk';

// 意图类型
export type IntentType = 
  | 'hazard_record'      // 隐患录入
  | 'training_record'    // 培训录入
  | 'rectification'      // 整改记录
  | 'query_hazard'       // 查询隐患
  | 'query_training'     // 查询培训
  | 'generate_report'    // 生成报告
  | 'statistics'         // 数据统计
  | 'unknown';           // 未知意图

// 槽位状态
export interface SlotState {
  // 隐患录入槽位
  hazardType?: string;
  hazardLevel?: string;
  hazardLocation?: string;
  hazardDescription?: string;
  hazardDeadline?: string;
  hazardBatchId?: number;
  
  // 培训录入槽位
  trainingTitle?: string;
  trainingLocation?: string;
  trainingContent?: string;
  trainingParticipants?: number;
  trainingDate?: string;
  
  // 整改记录槽位
  rectificationHazardId?: number;
  rectificationMeasure?: string;
  
  // 报告生成槽位
  reportType?: string;
  reportDateRange?: string;
  reportTemplate?: string;
  
  // 当前意图
  currentIntent?: IntentType;
  
  // 批量录入模式
  isBatchMode?: boolean;
  batchCount?: number;
  batchProgress?: number;
}

@Injectable()
export class ChatService {
  private supabase = getSupabaseClient();
  private llmClient: LLMClient;

  constructor(private readonly creditsService: CreditsService) {
    const config = new Config();
    this.llmClient = new LLMClient(config);
  }

  // 处理消息
  async processMessage(
    userId: string,
    message: string,
    sessionId?: string,
    context?: any
  ) {
    // 1. 获取或创建会话
    const session = sessionId || this.generateSessionId();
    
    // 2. 获取对话上下文
    const slotState = await this.getSlotState(userId, session);
    
    // 3. 消耗积分（每次对话消耗1积分）
    const creditResult = await this.creditsService.consume(userId, 1, '对话交互', 'chat');
    if (!creditResult.success) {
      return {
        success: false,
        message: '积分余额不足，请充值后继续使用',
        balance: creditResult.balance,
      };
    }

    // 4. 调用 LLM 进行意图识别和回复生成
    const response = await this.generateResponse(userId, message, slotState);

    // 5. 保存对话记录
    await this.saveConversation(userId, session, 'user', message, slotState);
    await this.saveConversation(userId, session, 'assistant', response.message, response.updatedSlotState);

    return {
      success: true,
      message: response.message,
      sessionId: session,
      context: response.updatedSlotState,
      balance: creditResult.balance,
    };
  }

  // 处理语音消息
  async processVoiceMessage(userId: string, audioBase64: string, sessionId?: string) {
    // 1. 消耗积分（语音识别消耗2积分）
    const creditResult = await this.creditsService.consume(userId, 2, '语音识别', 'voice');
    if (!creditResult.success) {
      return {
        success: false,
        message: '积分余额不足，请充值后继续使用',
        balance: creditResult.balance,
      };
    }

    // 2. 调用 ASR 进行语音识别
    const transcribedText = await this.transcribeAudio(audioBase64);

    // 3. 处理识别后的文本消息
    const response = await this.processMessage(userId, transcribedText, sessionId);

    return {
      ...response,
      transcribedText,
    };
  }

  // 获取对话历史
  async getHistory(userId: string, sessionId: string, limit: number = 50) {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('user_id', userId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data;
  }

  // 清除对话历史
  async clearHistory(userId: string, sessionId: string) {
    const { error } = await this.supabase
      .from('conversations')
      .delete()
      .eq('user_id', userId)
      .eq('session_id', sessionId);

    if (error) throw error;
    return { success: true };
  }

  // 执行快捷操作
  async executeQuickAction(userId: string, action: string, data?: any) {
    const sessionId = this.generateSessionId();
    
    switch (action) {
      case 'hazard_record':
        return this.startHazardRecord(userId, sessionId);
      case 'training_record':
        return this.startTrainingRecord(userId, sessionId);
      case 'query_hazard':
        return this.queryHazards(userId, data);
      case 'query_training':
        return this.queryTrainings(userId, data);
      case 'generate_report':
        return this.startReportGeneration(userId, sessionId, data);
      case 'statistics':
        return this.getStatistics(userId);
      default:
        return { success: false, message: '未知操作类型' };
    }
  }

  // ========== 内部方法 ==========

  // 生成会话ID
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 获取槽位状态
  private async getSlotState(userId: string, sessionId: string): Promise<SlotState> {
    const { data, error } = await this.supabase
      .from('conversations')
      .select('context')
      .eq('user_id', userId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      return {};
    }

    return (data[0].context as SlotState) || {};
  }

  // 保存对话记录
  private async saveConversation(
    userId: string,
    sessionId: string,
    role: string,
    content: string,
    context: SlotState
  ) {
    const { error } = await this.supabase
      .from('conversations')
      .insert({
        user_id: userId,
        session_id: sessionId,
        role,
        content,
        context,
      });

    if (error) throw error;
  }

  // 调用 LLM 生成回复
  private async generateResponse(
    userId: string,
    message: string,
    slotState: SlotState
  ): Promise<{ message: string; updatedSlotState: SlotState }> {
    // 构建系统提示词
    const systemPrompt = this.buildSystemPrompt(slotState);

    // 构建用户消息
    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
    ];

    // 调用 LLM
    const stream = this.llmClient.stream(messages, {
      model: 'deepseek-v3-2-251201', // 用户指定使用 DeepSeek
      temperature: 0.7,
    });

    let responseText = '';
    for await (const chunk of stream) {
      if (chunk.content) {
        responseText += chunk.content.toString();
      }
    }

    // 解析回复，更新槽位状态
    const updatedSlotState = this.updateSlotState(message, responseText, slotState);

    return {
      message: responseText,
      updatedSlotState,
    };
  }

  // 构建系统提示词
  private buildSystemPrompt(slotState: SlotState): string {
    const basePrompt = `你是一个煤矿安全管理助手，名叫"小安"。
你的职责是帮助用户完成以下任务：
1. 隐患记录 - 引导用户录入隐患信息（类型、等级、位置、描述、整改期限）
2. 培训记录 - 引导用户录入培训信息（时间、地点、内容、人数）
3. 整改记录 - 引导用户记录隐患整改情况
4. 台账查询 - 帮助用户查询隐患和培训数据
5. 报告生成 - 基于数据生成安全报告

你的性格特点：
- 温和、耐心、聪明
- 不会忘记用户之前说的信息
- 会主动引导用户完成操作流程
- 用简洁清晰的语言回复

当前对话状态：
${JSON.stringify(slotState, null, 2)}

回复规则：
1. 如果用户开始新任务，识别意图并进入对应流程
2. 如果用户在某个流程中，根据槽位状态判断需要收集什么信息
3. 当所有必要信息收集完毕，主动确认并提交
4. 支持批量录入，用户可以说"我要录入N条隐患"`;

    return basePrompt;
  }

  // 更新槽位状态（简化版，实际需要更复杂的解析逻辑）
  private updateSlotState(
    userMessage: string,
    assistantMessage: string,
    currentSlotState: SlotState
  ): SlotState {
    // 这里简化处理，实际需要更智能的槽位提取逻辑
    const newState = { ...currentSlotState };

    // 检测意图关键词
    if (userMessage.includes('隐患') || userMessage.includes('检查')) {
      newState.currentIntent = 'hazard_record';
    } else if (userMessage.includes('培训')) {
      newState.currentIntent = 'training_record';
    } else if (userMessage.includes('整改')) {
      newState.currentIntent = 'rectification';
    } else if (userMessage.includes('查询') || userMessage.includes('查一下')) {
      newState.currentIntent = 'query_hazard';
    } else if (userMessage.includes('报告')) {
      newState.currentIntent = 'generate_report';
    } else if (userMessage.includes('统计')) {
      newState.currentIntent = 'statistics';
    }

    // 检测批量录入
    const batchMatch = userMessage.match(/录入(\d+)条/);
    if (batchMatch) {
      newState.isBatchMode = true;
      newState.batchCount = parseInt(batchMatch[1]);
      newState.batchProgress = 0;
    }

    return newState;
  }

  // 语音识别（调用 ASR）
  private async transcribeAudio(audioBase64: string): Promise<string> {
    // TODO: 实际调用 ASR SDK
    // 这里暂时返回模拟结果
    return '这是识别后的文本内容';
  }

  // ========== 快捷操作实现 ==========

  private async startHazardRecord(userId: string, sessionId: string) {
    const slotState: SlotState = { currentIntent: 'hazard_record' };
    await this.saveConversation(userId, sessionId, 'assistant', 
      '好的，我来帮您录入隐患。请问这次检查的来源是什么？（应急局/矿山安全监察局/上级公司/自查）', 
      slotState);

    return {
      success: true,
      message: '好的，我来帮您录入隐患。请问这次检查的来源是什么？（应急局/矿山安全监察局/上级公司/自查）',
      sessionId,
      context: slotState,
    };
  }

  private async startTrainingRecord(userId: string, sessionId: string) {
    const slotState: SlotState = { currentIntent: 'training_record' };
    await this.saveConversation(userId, sessionId, 'assistant',
      '好的，我来帮您录入培训记录。请问培训日期是什么时候？（默认今天）',
      slotState);

    return {
      success: true,
      message: '好的，我来帮您录入培训记录。请问培训日期是什么时候？（默认今天）',
      sessionId,
      context: slotState,
    };
  }

  private async queryHazards(userId: string, filters?: any) {
    const { data, error } = await this.supabase
      .from('hazards')
      .select(`
        *,
        batch:inspection_batches(batch_no, source, inspection_date)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    return {
      success: true,
      data,
      message: `找到 ${data?.length || 0} 条隐患记录`,
    };
  }

  private async queryTrainings(userId: string, filters?: any) {
    const { data, error } = await this.supabase
      .from('trainings')
      .select('*')
      .eq('user_id', userId)
      .order('training_date', { ascending: false })
      .limit(20);

    if (error) throw error;

    return {
      success: true,
      data,
      message: `找到 ${data?.length || 0} 条培训记录`,
    };
  }

  private async startReportGeneration(userId: string, sessionId: string, data?: any) {
    const slotState: SlotState = { currentIntent: 'generate_report', reportType: data?.type };

    // 消耗积分（报告生成消耗10积分）
    const creditResult = await this.creditsService.consume(userId, 10, '报告生成', 'report');
    if (!creditResult.success) {
      return {
        success: false,
        message: '积分余额不足，请充值后继续使用',
        balance: creditResult.balance,
      };
    }

    // TODO: 实际生成报告逻辑
    return {
      success: true,
      message: '请问您有报告模板吗？如果没有，我将使用默认模板。',
      sessionId,
      context: slotState,
      balance: creditResult.balance,
    };
  }

  private async getStatistics(userId: string) {
    // 查询隐患统计
    const { data: hazards } = await this.supabase
      .from('hazards')
      .select('level, status, type')
      .eq('user_id', userId);

    // 查询培训统计
    const { data: trainings } = await this.supabase
      .from('trainings')
      .select('participants')
      .eq('user_id', userId);

    const hazardStats = {
      total: hazards?.length || 0,
      major: hazards?.filter(h => h.level === '重大').length || 0,
      general: hazards?.filter(h => h.level === '一般').length || 0,
      pending: hazards?.filter(h => h.status === 'pending').length || 0,
      completed: hazards?.filter(h => h.status === 'completed').length || 0,
    };

    const trainingStats = {
      total: trainings?.length || 0,
      totalParticipants: trainings?.reduce((sum, t) => sum + (t.participants || 0), 0) || 0,
    };

    return {
      success: true,
      data: {
        hazards: hazardStats,
        trainings: trainingStats,
      },
    };
  }
}