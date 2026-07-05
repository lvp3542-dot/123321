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
  | 'query_data'         // 通用数据查询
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
  inspectionSource?: string;
  inspectionDate?: string;
  
  // 培训录入槽位
  trainingDate?: string;
  trainingLocation?: string;
  trainingContent?: string;
  trainingParticipantCount?: number;
  
  // 整改记录槽位
  rectificationHazardId?: number;
  rectificationStatus?: string;
  rectificationNote?: string;
  
  // 报告生成槽位
  reportType?: string;
  reportTemplate?: string;
  
  // 通用槽位
  currentStep?: string;
  currentIntent?: string;
  expectingInput?: string;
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
    const message = '语音识别暂未接入，请使用文字输入';
    return {
      message,
      needRecharge: false,
      balance: await this.creditsService.getBalance(userId).then(r => r.balance)
    };
  }

  // 获取对话历史（严格按用户隔离）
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

  // 清空对话历史（严格按用户隔离）
  async clearHistory(userId: string, sessionId?: string): Promise<{ success: boolean }> {
    const supabase = getSupabaseClient();
    
    let query = supabase
      .from('conversations')
      .delete()
      .eq('user_id', userId);
    
    if (sessionId) {
      query = query.eq('session_id', sessionId);
    }
    
    const { error } = await query;
    if (error) {
      console.error('清空对话历史失败:', error);
      return { success: false };
    }
    return { success: true };
  }

  // 执行快捷操作
  async executeQuickAction(userId: string, action: string, data?: any): Promise<any> {
    switch (action) {
      case 'quick_hazard':
        return this.handleMessage(userId, '我要录入一条隐患');
      case 'quick_training':
        return this.handleMessage(userId, '我要录入一条培训记录');
      case 'quick_report':
        return this.handleMessage(userId, '生成隐患排查报告');
      case 'quick_statistics':
        return this.handleMessage(userId, '统计本月隐患数据');
      default:
        return this.handleMessage(userId, data?.message || '');
    }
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

    // 3. 获取对话历史
    const history = await this.getHistory(userId, sessionId, 10);

    // 4. 识别意图
    const intent = this.recognizeIntent(message, slotState);

    // 5. 生成回复
    const response = await this.generateResponse(userId, message, slotState, intent, history);

    // 6. 核心改进：只有成功录入数据才扣积分
    let finalMessage = response.message;
    const state = response.updatedSlotState;
    let costCredits = 0;
    
    // 隐患录入自动触发
    if (state.currentIntent === 'hazard_record' && 
        state.currentStep === 'collecting' &&
        state.inspectionSource && state.hazardDescription) {
      const entryResult = await this.executeDataEntry(userId, state);
      if (entryResult.success) {
        finalMessage = entryResult.message;
        state.currentStep = 'completed';
        costCredits = state.hazardLevel === '重大隐患' ? 2 : 1;
      } else {
        finalMessage = entryResult.message;
      }
    }
    
    // 培训录入自动触发
    if (state.currentIntent === 'training_record' && 
        state.currentStep === 'collecting' && 
        state.trainingDate && 
        state.trainingContent &&
        state.trainingParticipantCount) {
      const entryResult = await this.executeDataEntry(userId, state);
      if (entryResult.success) {
        finalMessage = entryResult.message;
        state.currentStep = 'completed';
        costCredits = 1;
      }
    }

    // 整改记录自动触发（用户说整改了就记录）
    if (state.currentIntent === 'rectification' && 
        state.currentStep === 'collecting' &&
        state.rectificationStatus === '已整改') {
      const entryResult = await this.executeDataEntry(userId, state);
      if (entryResult.success) {
        finalMessage = `整改记录已更新，状态：已整改。`;
        state.currentStep = 'completed';
        costCredits = 1;
      }
    }

    // 扣除积分（只有录入成功才扣）
    if (costCredits > 0) {
      await this.creditsService.consume(userId, costCredits, '数据录入成功');
    }

    // 保存对话记录
    await this.saveConversation(userId, sessionId, message, finalMessage, intent, state);

    return {
      message: finalMessage,
      intent: intent,
      slotState: state,
      balance: currentBalance - costCredits
    };
  }

  // 获取或创建槽位状态
  private async getOrCreateSlotState(userId: string, sessionId?: string): Promise<SlotState> {
    const supabase = getSupabaseClient();
    
    if (!sessionId) {
      const { data } = await supabase
        .from('conversations')
        .select('slot_state')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      const recentState = data?.slot_state as SlotState;
      if (recentState && recentState.currentStep !== 'init' && 
          recentState.currentStep !== 'completed') {
        return recentState;
      }
      return { currentStep: 'init' };
    }

    const { data } = await supabase
      .from('conversations')
      .select('slot_state')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return data?.slot_state || { currentStep: 'init' };
  }

  // 识别意图
  private recognizeIntent(message: string, slotState: SlotState): IntentType {
    const lowerMessage = message.toLowerCase();
    
    // 整改意图优先
    if (lowerMessage.includes('整改') && 
        (lowerMessage.includes('完成') || lowerMessage.includes('了') || lowerMessage.includes('已'))) {
      return 'rectification';
    }
    
    // 培训意图
    if (lowerMessage.includes('培训') || lowerMessage.includes('学习')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看')) {
        return 'query_training';
      }
      return 'training_record';
    }
    
    // 隐患意图
    if (lowerMessage.includes('隐患')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看')) {
        return 'query_hazard';
      }
      if (lowerMessage.includes('整改')) {
        return 'rectification';
      }
      return 'hazard_record';
    }
    
    // 报告意图
    if (lowerMessage.includes('报告') || lowerMessage.includes('生成报告')) {
      return 'generate_report';
    }
    
    // 统计意图
    if (lowerMessage.includes('统计') || lowerMessage.includes('数据统计')) {
      return 'statistics';
    }
    
    // 查询意图
    if (lowerMessage.includes('查询') || lowerMessage.includes('查看') || lowerMessage.includes('台账')) {
      if (lowerMessage.includes('隐患')) return 'query_hazard';
      if (lowerMessage.includes('培训')) return 'query_training';
      return 'query_data';
    }
    
    // 隐患关键词
    const hazardKeywords = ['瓦斯超限', '瓦斯', '锚杆失效', '锚杆松动', '顶板', '风量不足', '皮带断裂', '电缆破损', '透水', '火灾', '机电', '运输'];
    for (const keyword of hazardKeywords) {
      if (lowerMessage.includes(keyword)) {
        return 'hazard_record';
      }
    }
    
    // 保持当前意图
    if (slotState.currentIntent && 
        slotState.currentStep !== 'init' && 
        slotState.currentStep !== 'completed') {
      return slotState.currentIntent as IntentType;
    }

    return 'unknown';
  }

  // 构建系统提示词（注入知识库）
  private async buildSystemPrompt(userId: string, slotState: SlotState, intent?: IntentType): Promise<string> {
    const now = new Date();
    const todayStr = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayStr = yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // 获取知识库内容
    const supabase = getSupabaseClient();
    const { data: knowledgeFiles } = await supabase
      .from('knowledge_files')
      .select('file_name, category, description')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    let knowledgeContext = '';
    if (knowledgeFiles && knowledgeFiles.length > 0) {
      const groupedKnowledge: Record<string, string[]> = {};
      for (const file of knowledgeFiles) {
        const cat = file.category || '其他';
        if (!groupedKnowledge[cat]) groupedKnowledge[cat] = [];
        if (file.description && file.description.length > 50) {
          groupedKnowledge[cat].push(`【${file.file_name}】\n${file.description.substring(0, 1000)}...`);
        }
      }
      
      knowledgeContext = `
【📚 知识库内容】
${Object.entries(groupedKnowledge).map(([cat, contents]) => `
=== ${cat} ===
${contents.join('\n\n')}
`).join('\n')}
`;
    }
    
    // 数据查询时获取真实数据（严格按用户隔离）
    let realDataContext = '';
    if (intent === 'query_hazard' || intent === 'query_data' || intent === 'generate_report' || intent === 'statistics') {
      const { data: hazards } = await supabase
        .from('hazards')
        .select('id, type, level, location, description, source, status, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      const { data: trainings } = await supabase
        .from('trainings')
        .select('id, title, content, participants, training_date')
        .eq('user_id', userId)
        .order('training_date', { ascending: false });
      
      const hazardCount = hazards?.length || 0;
      const trainingCount = trainings?.length || 0;
      
      realDataContext = `
【📊 真实数据（仅限当前用户）】
隐患总数：${hazardCount} 条
培训总数：${trainingCount} 条
隐患列表：${hazards?.map((h, i) => `${i + 1}. HZ-${h.id}: ${h.type} | ${h.level} | ${h.location} | ${h.status}`).join('\n') || '暂无'}
培训列表：${trainings?.map((t, i) => `${i + 1}. PX-${t.id}: ${t.content} | ${t.participants}人`).join('\n') || '暂无'}
⚠️ 只使用上述真实数据，禁止编造！
`;
    }
    
    return `你是煤矿安全管理助手，帮助用户录入隐患、培训、整改记录。

${knowledgeContext}

${realDataContext}

【时间】今天：${todayStr}，昨天：${yesterdayStr}

【核心原则：极简录入，用户意图优先】

1. 隐患录入（一句话录入）：
   - 用户一句话包含"检查来源+隐患描述"，直接录入
   - 如："应急局检查发现运输顺槽100米处锚杆失效"
   - AI自动判断类型（顶板/瓦斯/运输）和等级（一般/重大）
   - 不追问等级类型

2. 培训录入：
   - 询问培训时间、内容、人数，齐全后录入

3. 整改记录（极简）：
   - 用户说"整改了"、"已整改" → 直接记录为已整改
   - 不追问整改措施、照片等
   - 这是记录工具，不是执法工具

4. 查询数据：
   - 基于真实数据库回答，禁止编造

【自动判断规则】
隐患类型：锚杆失效→顶板，瓦斯超限→瓦斯，皮带断裂→运输
隐患等级：瓦斯超限/透水/火灾→重大隐患，其他→一般隐患

当前状态：${slotState.currentStep || '初始'}
${slotState.inspectionSource ? `检查来源：${slotState.inspectionSource}` : ''}
${slotState.hazardDescription ? `隐患描述：${slotState.hazardDescription}` : ''}
`;
  }

  // 调用 DeepSeek API
  private async generateResponse(
    userId: string,
    message: string,
    slotState: SlotState,
    intent?: IntentType,
    history?: any[]
  ): Promise<{ message: string; updatedSlotState: SlotState }> {
    const systemPrompt = await this.buildSystemPrompt(userId, slotState, intent);

    const messages: DeepSeekMessage[] = [
      { role: 'system', content: systemPrompt },
    ];

    if (history && history.length > 0) {
      const sortedHistory = [...history].reverse().slice(0, 5);
      for (const conv of sortedHistory) {
        if (conv.content && conv.role) {
          messages.push({ role: conv.role as 'user' | 'assistant', content: conv.content });
        }
      }
    }

    messages.push({ role: 'user', content: message });

    try {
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
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        return {
          message: `AI服务暂时不可用，请稍后再试。`,
          updatedSlotState: slotState
        };
      }

      const data = await response.json();
      const responseText = data.choices?.[0]?.message?.content || '抱歉，我暂时无法处理。';

      // 更新槽位状态
      const updatedSlotState = this.updateSlotState(message, responseText, slotState, intent);

      return {
        message: responseText,
        updatedSlotState: updatedSlotState
      };
    } catch (error) {
      console.error('DeepSeek API 调用失败:', error);
      return {
        message: '服务暂时不可用，请稍后再试。',
        updatedSlotState: slotState
      };
    }
  }

  // 更新槽位状态（简化版）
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
      return null;
    };

    // 隐患录入槽位更新
    if (intent === 'hazard_record') {
      const relativeTime = parseRelativeTime(userMessage);
      if (relativeTime) updated.inspectionDate = relativeTime;
      
      // 检查来源
      if (lowerMessage.includes('应急局')) updated.inspectionSource = '应急局';
      else if (lowerMessage.includes('监察局')) updated.inspectionSource = '矿山安全监察局';
      else if (lowerMessage.includes('上级')) updated.inspectionSource = '上级公司';
      else if (lowerMessage.includes('自查')) updated.inspectionSource = '自查';
      
      // 隐患类型推断
      const typeMap: { keywords: string[], type: string }[] = [
        { keywords: ['锚杆', '顶板'], type: '顶板' },
        { keywords: ['瓦斯'], type: '瓦斯' },
        { keywords: ['风量', '通风'], type: '通风' },
        { keywords: ['皮带', '运输'], type: '运输' },
        { keywords: ['电缆', '机电'], type: '机电' },
        { keywords: ['透水', '水害'], type: '水害' },
        { keywords: ['火灾'], type: '火灾' },
      ];
      for (const t of typeMap) {
        for (const kw of t.keywords) {
          if (lowerMessage.includes(kw)) {
            updated.hazardType = t.type;
            break;
          }
        }
        if (updated.hazardType) break;
      }
      
      // 隐患等级推断
      updated.hazardLevel = '一般隐患';
      const majorKeywords = ['瓦斯超限', '透水', '火灾', '大面积冒顶'];
      for (const kw of majorKeywords) {
        if (lowerMessage.includes(kw)) {
          updated.hazardLevel = '重大隐患';
          break;
        }
      }
      
      // 隐患描述提取
      const descKeywords = ['锚杆失效', '锚杆松动', '瓦斯超限', '皮带断裂', '电缆破损', '风量不足', '顶板下沉'];
      for (const kw of descKeywords) {
        if (lowerMessage.includes(kw)) {
          updated.hazardDescription = kw;
          break;
        }
      }
      
      // 位置提取
      const locationPatterns = [/运输顺槽[^\s，。]*/, /回风顺槽[^\s，。]*/, /\d+米处/, /[^\s，。]*工作面/];
      for (const pattern of locationPatterns) {
        const match = userMessage.match(pattern);
        if (match) {
          updated.hazardLocation = match[0];
          break;
        }
      }
      
      updated.currentStep = 'collecting';
      updated.currentIntent = 'hazard_record';
    }

    // 培训录入槽位更新
    if (intent === 'training_record') {
      const relativeTime = parseRelativeTime(userMessage);
      if (relativeTime) updated.trainingDate = relativeTime;
      
      const countMatch = userMessage.match(/(\d+)人/);
      if (countMatch) updated.trainingParticipantCount = parseInt(countMatch[1]);
      
      const trainingKeywords = ['安全规程', '安全培训', '操作规程', '安全知识', '应急预案'];
      for (const kw of trainingKeywords) {
        if (userMessage.includes(kw)) {
          updated.trainingContent = kw;
          break;
        }
      }
      
      updated.currentStep = 'collecting';
      updated.currentIntent = 'training_record';
    }

    // 整改记录槽位更新
    if (intent === 'rectification') {
      if (lowerMessage.includes('整改') && 
          (lowerMessage.includes('完成') || lowerMessage.includes('了') || lowerMessage.includes('已'))) {
        updated.rectificationStatus = '已整改';
        updated.currentStep = 'collecting';
        updated.currentIntent = 'rectification';
      }
    }

    return updated;
  }

  // 执行数据录入
  private async executeDataEntry(userId: string, slotState: SlotState): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();

    try {
      // 隐患录入
      if (slotState.currentIntent === 'hazard_record' && slotState.hazardType && slotState.hazardLevel) {
        const { data, error } = await supabase
          .from('hazards')
          .insert({
            user_id: userId,
            type: slotState.hazardType,
            level: slotState.hazardLevel,
            location: slotState.hazardLocation || '待核实',
            description: slotState.hazardDescription || '待补充',
            source: slotState.inspectionSource || '自查',
            status: '待整改',
          })
          .select();

        if (error) {
          console.error('隐患录入失败:', error);
          return { success: false, message: `录入失败：${error.message}` };
        }

        const hazardId = data?.[0]?.id;
        return {
          success: true,
          message: `✅ 隐患录入成功！\n编号：HZ-${hazardId}\n类型：${slotState.hazardType}\n等级：${slotState.hazardLevel}\n位置：${slotState.hazardLocation || '待核实'}\n描述：${slotState.hazardDescription || '待补充'}\n来源：${slotState.inspectionSource || '自查'}\n状态：待整改`
        };
      }

      // 培训录入
      if (slotState.currentIntent === 'training_record' && slotState.trainingContent) {
        const { data, error } = await supabase
          .from('trainings')
          .insert({
            user_id: userId,
            title: slotState.trainingContent,
            content: slotState.trainingContent,
            participants: slotState.trainingParticipantCount || 0,
            training_date: slotState.trainingDate || new Date().toISOString().split('T')[0],
          })
          .select();

        if (error) {
          console.error('培训录入失败:', error);
          return { success: false, message: `录入失败：${error.message}` };
        }

        const trainingId = data?.[0]?.id;
        return {
          success: true,
          message: `✅ 培训录入成功！\n编号：PX-${trainingId}\n内容：${slotState.trainingContent}\n人数：${slotState.trainingParticipantCount || 0}人\n时间：${slotState.trainingDate || '今天'}`
        };
      }

      // 整改记录更新
      if (slotState.currentIntent === 'rectification' && slotState.rectificationStatus === '已整改') {
        // 查找最近的待整改隐患并更新
        const { data: latestHazard } = await supabase
          .from('hazards')
          .select('id')
          .eq('user_id', userId)
          .eq('status', '待整改')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (latestHazard) {
          await supabase
            .from('hazards')
            .update({ status: '已整改' })
            .eq('id', latestHazard.id)
            .eq('user_id', userId);
          
          return { success: true, message: `✅ 整改记录已更新，隐患 HZ-${latestHazard.id} 状态：已整改` };
        }
        
        return { success: false, message: '未找到待整改的隐患记录' };
      }

      return { success: false, message: '信息不完整，请继续补充' };
    } catch (e) {
      console.error('数据录入异常:', e);
      return { success: false, message: '录入失败，请稍后再试' };
    }
  }

  // 保存对话记录
  private async saveConversation(
    userId: string,
    sessionId?: string,
    userMessage?: string,
    botResponse?: string,
    intent?: IntentType,
    slotState?: SlotState
  ) {
    const supabase = getSupabaseClient();
    const sid = sessionId || `session_${Date.now()}`;
    
    await supabase.from('conversations').insert({
      user_id: userId,
      session_id: sid,
      role: 'user',
      content: userMessage,
      intent: intent,
      slot_state: slotState,
    });

    await supabase.from('conversations').insert({
      user_id: userId,
      session_id: sid,
      role: 'assistant',
      content: botResponse,
      intent: intent,
      slot_state: slotState,
    });
  }
}