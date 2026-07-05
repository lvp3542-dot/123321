import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '../storage/supabase-client';
import { CreditsService } from '../credits/credits.service';
import { ConfigService } from '@nestjs/config';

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
  inspectionSource?: string; // 检查来源（应急局/矿山监察局/上级公司/自查）
  inspectionDate?: string;   // 检查日期
  hazardCount?: number;      // 隐患数量（批量录入时）
  
  // 培训录入槽位
  trainingDate?: string;
  trainingLocation?: string;
  trainingContent?: string;
  trainingParticipantCount?: number;
  
  // 整改记录槽位
  rectificationHazardId?: number;
  rectificationMeasures?: string;
  rectificationPhotos?: string[];
  rectificationReason?: string; // 逾期原因
  
  // 报告生成槽位
  reportType?: string; // 月度/季度/年度/专项
  reportTemplate?: string; // 用户模板或默认模板
  
  // 通用槽位
  currentStep?: string; // 当前对话步骤
  confirmData?: boolean; // 是否确认数据
  expectingInput?: string; // 期望用户输入的类型
}

// DeepSeek API 消息格式
interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class ChatService {
  private deepseekApiKey: string;
  private deepseekBaseUrl = 'https://api.deepseek.com/v1';

  constructor(
    private creditsService: CreditsService,
    private configService: ConfigService
  ) {
    this.deepseekApiKey = this.configService.get<string>('DEEPSEEK_API_KEY') || '';
  }

  // 处理消息（主入口）
  async processMessage(userId: string, message: string, sessionId?: string, context?: any): Promise<any> {
    return this.handleMessage(userId, message, sessionId);
  }

  // 处理语音消息
  async processVoiceMessage(userId: string, audioBase64: string, sessionId?: string): Promise<any> {
    // TODO: 需要集成 ASR 服务将语音转为文字
    const message = '语音识别暂未接入，请使用文字输入';
    return {
      message,
      needRecharge: false,
      balance: await this.creditsService.getBalance(userId).then(r => r.balance)
    };
  }

  // 获取对话历史
  async getHistory(userId: string, sessionId?: string, limit = 50): Promise<any[]> {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('conversations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (sessionId) {
      query = query.eq('session_id', sessionId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async handleMessage(userId: string, message: string, sessionId?: string): Promise<any> {
    // 1. 检查积分余额
    const balanceResult = await this.creditsService.getBalance(userId);
    const currentBalance = balanceResult.balance;
    if (currentBalance < 1) {
      return {
        message: '您的积分余额不足，请充值后继续使用。',
        needRecharge: true,
        balance: 0
      };
    }

    // 2. 获取或创建会话槽位状态
    const slotState = await this.getOrCreateSlotState(userId, sessionId);

    // 3. 识别意图
    const intent = this.recognizeIntent(message, slotState);

    // 4. 生成回复
    const response = await this.generateResponse(userId, message, slotState, intent);

    // 5. 扣除积分（每次对话消耗1积分）
    await this.creditsService.consume(userId, 1, '对话交互');

    // 6. 保存对话记录
    await this.saveConversation(userId, sessionId, message, response.message, intent, response.updatedSlotState);

    // 7. 返回结果
    return {
      message: response.message,
      intent: intent,
      slotState: response.updatedSlotState,
      balance: currentBalance - 1
    };
  }

  // 获取或创建槽位状态
  private async getOrCreateSlotState(userId: string, sessionId?: string): Promise<SlotState> {
    if (!sessionId) {
      return { currentStep: 'init' };
    }

    const supabase = getSupabaseClient();
    const { data } = await supabase
      .from('conversations')
      .select('slot_state')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    return data?.slot_state || { currentStep: 'init' };
  }

  // 识别意图
  private recognizeIntent(message: string, slotState: SlotState): IntentType {
    const lowerMessage = message.toLowerCase();
    
    // 根据当前步骤判断
    if (slotState.currentStep === 'confirm') {
      if (lowerMessage.includes('确认') || lowerMessage.includes('是的') || lowerMessage.includes('对')) {
        return slotState.expectingInput as IntentType;
      }
      if (lowerMessage.includes('修改') || lowerMessage.includes('不对')) {
        return 'unknown';
      }
    }

    // 隐患录入关键词
    if (lowerMessage.includes('隐患') || lowerMessage.includes('检查') || lowerMessage.includes('问题')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看') || lowerMessage.includes('搜索')) {
        return 'query_hazard';
      }
      if (lowerMessage.includes('整改')) {
        return 'rectification';
      }
      return 'hazard_record';
    }

    // 培训录入关键词
    if (lowerMessage.includes('培训') || lowerMessage.includes('学习')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看')) {
        return 'query_training';
      }
      return 'training_record';
    }

    // 报告生成关键词
    if (lowerMessage.includes('报告') || lowerMessage.includes('汇总') || lowerMessage.includes('统计')) {
      if (lowerMessage.includes('统计')) {
        return 'statistics';
      }
      return 'generate_report';
    }

    return 'unknown';
  }

  // 构建系统提示词
  private buildSystemPrompt(slotState: SlotState, intent?: IntentType): string {
    // 获取当前日期信息
    const now = new Date();
    const todayStr = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayStr = yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowStr = tomorrow.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    
    return `你是煤矿安全管理助手，负责帮助用户录入隐患、培训、整改记录，生成安全报告，查询数据。

【重要：时间理解能力】
- 今天是：${todayStr}
- 昨天是：${yesterdayStr}
- 明天是：${tomorrowStr}
当用户说"昨天"、"今天"、"明天"、"上周"、"上周五"等相对时间时，你必须自动转换为具体日期。
例如：用户说"昨天培训" → 你理解为"${yesterdayStr}培训"，不要再问具体时间。

当前对话状态：
- 当前步骤：${slotState.currentStep || '初始'}
- 期望输入：${slotState.expectingInput || '无'}
${slotState.trainingDate ? `- 已记录培训时间：${slotState.trainingDate}` : ''}
${slotState.trainingLocation ? `- 已记录培训地点：${slotState.trainingLocation}` : ''}
${slotState.trainingContent ? `- 已记录培训内容：${slotState.trainingContent}` : ''}
${slotState.trainingParticipantCount ? `- 已记录培训人数：${slotState.trainingParticipantCount}人` : ''}

你的职责：
1. 隐患录入：引导用户录入隐患信息（类型、等级、位置、描述、整改期限）
2. 培训录入：引导用户录入培训信息（时间、地点、内容、人数）
3. 整改记录：引导用户记录整改进度和措施
4. 数据查询：帮助用户查询隐患、培训记录
5. 报告生成：基于数据生成安全报告

回复要求：
- 温和、友好、专业
- 每次回复只问一个问题，不要一次性问太多
- 用户确认数据后再录入
- 如果信息不完整，引导用户补充
- 当用户提到相对时间（昨天、今天、上周等），自动转换为具体日期，不要重复询问时间

隐患类型：通风、瓦斯、水害、火灾、顶板、机电、运输、其他
隐患等级：重大隐患（根据判定标准）、一般隐患
检查来源：应急局、矿山安全监察局、上级公司、自查`;
  }

  // 调用 DeepSeek API 生成回复
  private async generateResponse(
    userId: string,
    message: string,
    slotState: SlotState,
    intent?: IntentType
  ): Promise<{ message: string; updatedSlotState: SlotState }> {
    // 构建系统提示词
    const systemPrompt = this.buildSystemPrompt(slotState, intent);

    // 构建消息
    const messages: DeepSeekMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message },
    ];

    try {
      // 调用 DeepSeek API
      const response = await fetch(`${this.deepseekBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.deepseekApiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: messages,
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      // 检查响应状态
      if (!response.ok) {
        const errorText = await response.text();
        console.error('DeepSeek API 错误:', response.status, errorText);
        return {
          message: `抱歉，AI服务暂时不可用（错误码：${response.status}），请稍后再试。`,
          updatedSlotState: slotState
        };
      }

      const data = await response.json();
      console.log('DeepSeek API 响应:', JSON.stringify(data).substring(0, 200));
      const responseText = data.choices?.[0]?.message?.content || '抱歉，我暂时无法处理您的请求。';

      // 解析回复，更新槽位状态
      const updatedSlotState = this.updateSlotState(message, responseText, slotState, intent);

      return {
        message: responseText,
        updatedSlotState: updatedSlotState
      };
    } catch (error) {
      console.error('DeepSeek API 调用失败:', error);
      return {
        message: '抱歉，服务暂时不可用，请稍后再试。',
        updatedSlotState: slotState
      };
    }
  }

  // 更新槽位状态
  private updateSlotState(
    userMessage: string,
    botResponse: string,
    slotState: SlotState,
    intent?: IntentType
  ): SlotState {
    const updated = { ...slotState };
    const lowerMessage = userMessage.toLowerCase();

    // 解析相对时间
    const parseRelativeTime = (msg: string): string | null => {
      const now = new Date();
      if (msg.includes('昨天')) {
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        return yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      if (msg.includes('今天')) {
        return now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      if (msg.includes('明天')) {
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        return tomorrow.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      if (msg.includes('前天')) {
        const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
        return twoDaysAgo.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      // 上周
      if (msg.includes('上周') || msg.includes('上个星期')) {
        const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return lastWeek.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      return null;
    };

    // 解析人数
    const parseParticipantCount = (msg: string): number | null => {
      const patterns = [/(\d+)人/, /(\d+)个/, /有(\d+)/, /(\d+)名/, /(\d+)位/];
      for (const pattern of patterns) {
        const match = msg.match(pattern);
        if (match) {
          return parseInt(match[1], 10);
        }
      }
      return null;
    };

    // 简化的槽位更新逻辑
    if (intent === 'hazard_record') {
      if (!slotState.hazardType) {
        // 尝试识别隐患类型
        const hazardTypes = ['通风', '瓦斯', '水害', '火灾', '顶板', '机电', '运输'];
        for (const type of hazardTypes) {
          if (lowerMessage.includes(type)) {
            updated.hazardType = type;
            break;
          }
        }
      }
      if (!slotState.hazardLevel) {
        if (lowerMessage.includes('重大') || lowerMessage.includes('严重')) {
          updated.hazardLevel = '重大隐患';
        } else if (lowerMessage.includes('一般')) {
          updated.hazardLevel = '一般隐患';
        }
      }
      updated.currentStep = 'collecting';
      updated.expectingInput = 'hazard_record';
    }

    if (intent === 'training_record') {
      // 解析培训时间
      const relativeTime = parseRelativeTime(userMessage);
      if (relativeTime) {
        updated.trainingDate = relativeTime;
      }
      // 解析培训人数
      const count = parseParticipantCount(userMessage);
      if (count) {
        updated.trainingParticipantCount = count;
      }
      // 解析培训内容（关键词）
      const trainingKeywords = ['安全规程', '安全培训', '操作规程', '安全知识', '安全教育', '应急预案', '消防', '瓦斯', '顶板'];
      for (const keyword of trainingKeywords) {
        if (userMessage.includes(keyword)) {
          updated.trainingContent = keyword;
          break;
        }
      }
      updated.currentStep = 'collecting';
      updated.expectingInput = 'training_record';
    }

    // 检测确认
    if (lowerMessage.includes('确认') || lowerMessage.includes('是的')) {
      updated.confirmData = true;
      updated.currentStep = 'confirmed';
    }

    return updated;
  }

  // 保存对话记录
  private async saveConversation(
    userId: string,
    sessionId: string | undefined,
    userMessage: string,
    botResponse: string,
    intent: IntentType,
    slotState: SlotState
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const session = sessionId || this.generateSessionId();

    // 保存用户消息
    await supabase.from('conversations').insert({
      session_id: session,
      user_id: userId,
      role: 'user',
      content: userMessage,
      intent: intent,
      slot_state: slotState,
    });

    // 保存机器人回复
    await supabase.from('conversations').insert({
      session_id: session,
      user_id: userId,
      role: 'assistant',
      content: botResponse,
      intent: intent,
      slot_state: slotState,
    });
  }

  // 生成会话ID
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 清除对话历史
  async clearHistory(userId: string, sessionId?: string): Promise<{ success: boolean }> {
    const supabase = getSupabaseClient();
    
    if (sessionId) {
      await supabase.from('conversations').delete().eq('session_id', sessionId).eq('user_id', userId);
    } else {
      await supabase.from('conversations').delete().eq('user_id', userId);
    }
    
    return { success: true };
  }

  // 执行快捷操作
  async executeQuickAction(userId: string, action: string, data?: any): Promise<{ response: string; intent?: string }> {
    const actionResponses: Record<string, string> = {
      hazard_add: '好的，我来帮您记录隐患。请告诉我隐患的类型、位置、具体情况等信息。',
      training_add: '好的，我来帮您记录培训信息。请告诉我培训的时间、地点、内容和参与人数。',
      rectify_add: '好的，我来帮您记录整改情况。请告诉我您整改的是哪条隐患。',
      query_hazards: '好的，我来帮您查询隐患记录。请告诉我您想查询的条件，比如时间、类型、状态等。',
      query_trainings: '好的，我来帮您查询培训记录。',
      generate_report: '好的，我来帮您生成安全报告。请问您有报告模板吗？需要生成什么类型的报告？',
      statistics: '好的，我来帮您统计数据。请问您想统计什么？隐患分布？培训情况？整改率？',
    };

    const response = actionResponses[action] || `好的，我来帮您处理"${action}"相关的事务。请告诉我具体需求。`;

    // 检查积分并扣除
    const balanceData = await this.creditsService.getBalance(userId);
    const currentBalance = balanceData.balance || 0;
    
    if (currentBalance < 1) {
      return { response: '您的积分余额不足，请充值后再继续使用。', intent: 'low_balance' };
    }

    // 执行快捷操作消耗1积分
    await this.creditsService.consume(userId, 1, 'quick_action', `执行快捷操作: ${action}`);

    return { response, intent: action };
  }

  // 执行数据录入（确认后）
  async executeDataEntry(userId: string, slotState: SlotState): Promise<{ success: boolean; message: string; dataId?: string }> {
    const supabase = getSupabaseClient();

    // 根据期望输入类型执行不同录入
    if (slotState.expectingInput === 'hazard_record' && slotState.confirmData) {
      // 录入隐患
      const { data, error } = await supabase.from('hazards').insert({
        user_id: userId,
        type: slotState.hazardType,
        level: slotState.hazardLevel,
        location: slotState.hazardLocation,
        description: slotState.hazardDescription,
        status: '未整改',
        deadline: slotState.hazardDeadline || (slotState.hazardLevel === '重大隐患' ? '7天' : '30天'),
      }).select('id').single();

      if (error) {
        return { success: false, message: '录入失败，请稍后重试。' };
      }

      // 扣除积分（批量录入时每条消耗1积分）
      await this.creditsService.consume(userId, 1, `隐患录入-${data.id}`);

      return { 
        success: true, 
        message: `隐患录入成功！编号：HZ-${data.id}`,
        dataId: data.id 
      };
    }

    if (slotState.expectingInput === 'training_record' && slotState.confirmData) {
      // 录入培训
      const { data, error } = await supabase.from('trainings').insert({
        user_id: userId,
        date: slotState.trainingDate,
        location: slotState.trainingLocation,
        content: slotState.trainingContent,
        participant_count: slotState.trainingParticipantCount,
      }).select('id').single();

      if (error) {
        return { success: false, message: '录入失败，请稍后重试。' };
      }

      await this.creditsService.consume(userId, 1, `培训录入-${data.id}`);

      return { 
        success: true, 
        message: `培训录入成功！编号：PX-${data.id}`,
        dataId: data.id 
      };
    }

    return { success: false, message: '数据不完整，请继续补充信息。' };
  }
}