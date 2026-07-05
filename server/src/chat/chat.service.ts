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
  currentIntent?: string; // 当前意图（hazard_record/training_record/rectification/report/query）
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

    // 3. 获取对话历史（最近10条）
    const history = await this.getHistory(userId, sessionId, 10);

    // 4. 识别意图
    const intent = this.recognizeIntent(message, slotState);

    // 5. 生成回复（传入历史对话）
    const response = await this.generateResponse(userId, message, slotState, intent, history);

    // 5.5. 自动录入逻辑：关键信息收集完成后自动录入（无需用户确认）
    let finalMessage = response.message;
    const state = response.updatedSlotState;
    
    // 隐患录入自动触发：检查来源 + 隐患描述都有，且还在收集阶段
    if (state.currentIntent === 'hazard_record' && 
        state.currentStep === 'collecting' && 
        state.inspectionSource && 
        state.hazardDescription &&
        state.hazardType && 
        state.hazardLevel) {
      // 自动触发录入
      const entryResult = await this.executeDataEntry(userId, state);
      if (entryResult.success) {
        finalMessage = entryResult.message;
        response.updatedSlotState.currentStep = 'completed';
        response.updatedSlotState.confirmData = false;
      } else {
        finalMessage = entryResult.message;
      }
    }
    
    // 培训录入自动触发：培训时间 + 培训内容 + 培训人数都有
    if (state.currentIntent === 'training_record' && 
        state.currentStep === 'collecting' && 
        state.trainingDate && 
        state.trainingContent &&
        state.trainingParticipantCount) {
      const entryResult = await this.executeDataEntry(userId, state);
      if (entryResult.success) {
        finalMessage = entryResult.message;
        response.updatedSlotState.currentStep = 'completed';
        response.updatedSlotState.confirmData = false;
      } else {
        finalMessage = entryResult.message;
      }
    }

    // 6. 扣除积分（每次对话消耗1积分）
    await this.creditsService.consume(userId, 1, '对话交互');

    // 7. 保存对话记录
    await this.saveConversation(userId, sessionId, message, finalMessage, intent, response.updatedSlotState);

    // 8. 返回结果
    return {
      message: finalMessage,
      intent: intent,
      slotState: response.updatedSlotState,
      balance: currentBalance - 1
    };
  }

  // 获取或创建槽位状态（如果无sessionId，获取用户最近的会话状态）
  private async getOrCreateSlotState(userId: string, sessionId?: string): Promise<SlotState> {
    const supabase = getSupabaseClient();
    
    // 如果没有sessionId，获取用户最近的会话状态（保持对话连续性）
    if (!sessionId) {
      const { data } = await supabase
        .from('conversations')
        .select('slot_state')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      // 如果有最近的会话状态且未完成，继续使用；否则创建新状态
      const recentState = data?.slot_state as SlotState;
      // completed 或 done 都视为完成，创建新状态
      if (recentState && recentState.currentStep !== 'init' && 
          recentState.currentStep !== 'completed' && 
          recentState.currentStep !== 'done') {
        return recentState;
      }
      return { currentStep: 'init' };
    }

    // 有sessionId时，获取该会话的状态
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
    
    // 首先检查是否有明确的意图切换关键词（优先级最高）
    // 培训录入关键词 - 明确表达培训意图时，强制切换
    if (lowerMessage.includes('培训') || lowerMessage.includes('学习')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看')) {
        return 'query_training';
      }
      return 'training_record';
    }
    
    // 隐患录入关键词 - 明确表达隐患意图时，强制切换
    if (lowerMessage.includes('隐患')) {
      if (lowerMessage.includes('查询') || lowerMessage.includes('查看') || lowerMessage.includes('搜索')) {
        return 'query_hazard';
      }
      if (lowerMessage.includes('整改')) {
        return 'rectification';
      }
      return 'hazard_record';
    }
    
    // 报告生成关键词 - 明确表达报告意图时，强制切换
    if (lowerMessage.includes('报告') || lowerMessage.includes('生成报告')) {
      return 'generate_report';
    }
    
    // 数据查询关键词
    if (lowerMessage.includes('统计') || lowerMessage.includes('数据统计') || lowerMessage.includes('统计概览')) {
      return 'statistics';
    }
    
    if (lowerMessage.includes('查询') || lowerMessage.includes('查看') || lowerMessage.includes('台账')) {
      if (lowerMessage.includes('隐患') || lowerMessage.includes('问题')) {
        return 'query_hazard';
      }
      if (lowerMessage.includes('培训') || lowerMessage.includes('学习')) {
        return 'query_training';
      }
      return 'query_data'; // 通用查询意图
    }
    
    // 整改关键词
    if (lowerMessage.includes('整改')) {
      return 'rectification';
    }
    
    // 如果当前正在进行槽位填充，且没有明确意图切换，保持当前意图（避免上下文丢失）
    if (slotState.currentIntent && 
        slotState.currentStep !== 'init' && 
        slotState.currentStep !== 'done' &&
        slotState.currentStep !== 'confirm') {
      // 用户回答问题，继续当前意图
      return slotState.currentIntent as IntentType;
    }
    
    // 根据当前步骤判断
    if (slotState.currentStep === 'confirm') {
      if (lowerMessage.includes('确认') || lowerMessage.includes('是的') || lowerMessage.includes('对') || lowerMessage.includes('录入')) {
        return slotState.expectingInput as IntentType;
      }
      if (lowerMessage.includes('修改') || lowerMessage.includes('不对')) {
        return 'unknown';
      }
      // 确认阶段的其他回答，继续当前意图
      return (slotState.currentIntent as IntentType) || 'unknown';
    }

    // 隐患描述关键词（直接包含隐患类型关键词）
    const hazardKeywords = ['瓦斯超限', '瓦斯', '锚杆失效', '锚杆松动', '顶板', '风量不足', '皮带断裂', '电缆破损', '透水', '火灾', '机电', '运输'];
    for (const keyword of hazardKeywords) {
      if (lowerMessage.includes(keyword)) {
        return 'hazard_record';
      }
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

  // 构建系统提示词（支持注入真实数据和知识库内容）
  private async buildSystemPrompt(userId: string, slotState: SlotState, intent?: IntentType): Promise<string> {
    // 获取当前日期信息
    const now = new Date();
    const todayStr = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayStr = yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowStr = tomorrow.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // 📚 获取知识库内容（每次对话都检索）
    const supabase = getSupabaseClient();
    const { data: knowledgeFiles } = await supabase
      .from('knowledge_files')
      .select('file_name, category, description')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    // 构建知识库上下文
    let knowledgeContext = '';
    if (knowledgeFiles && knowledgeFiles.length > 0) {
      // 按分类分组
      const groupedKnowledge: Record<string, string[]> = {};
      for (const file of knowledgeFiles) {
        const cat = file.category || '其他';
        if (!groupedKnowledge[cat]) groupedKnowledge[cat] = [];
        if (file.description && file.description.length > 50) {
          groupedKnowledge[cat].push(`【${file.file_name}】\n${file.description.substring(0, 2000)}...`);
        }
      }
      
      knowledgeContext = `
【📚 知识库参考资料（AI必须优先参考）】

以下是管理员上传的知识库内容，你在回答问题时必须优先参考这些资料：

${Object.entries(groupedKnowledge).map(([cat, contents]) => `
=== ${cat} ===
${contents.join('\n\n')}
`).join('\n')}

⚠️ 重要：当用户问题涉及法律法规、判定标准、模板格式时，必须优先引用上述知识库内容！
`;
    }
    
    // 当用户查询数据时，获取真实数据库数据
    let realDataContext = '';
    if (intent === 'query_hazard' || intent === 'query_data' || intent === 'generate_report' || intent === 'statistics') {
      const supabase = getSupabaseClient();
      
      console.log('🔍 [buildSystemPrompt] 查询数据 userId:', userId, 'intent:', intent);
      
      // 查询隐患数据（使用 text 类型转换匹配）
      // 注意：Supabase 不支持直接 cast，需要使用 filter 或 raw SQL
      // 使用 or 条件匹配多个可能的 UUID 格式
      const { data: hazards, error: hazardError } = await supabase
        .from('hazards')
        .select('id, type, level, location, description, source, status, created_at')
        .filter('user_id', 'eq', userId)  // 尝试精确匹配
        .order('created_at', { ascending: false });
      
      // 如果精确匹配失败，尝试使用 RPC 或直接查询所有数据
      let finalHazards = hazards;
      if (hazardError || !hazards || hazards.length === 0) {
        // 尝试查询所有数据，然后在内存中过滤
        const { data: allHazards } = await supabase
          .from('hazards')
          .select('id, type, level, location, description, source, status, created_at, user_id')
          .order('created_at', { ascending: false });
        
        if (allHazards) {
          // 在内存中过滤，转换 UUID 为字符串后比较
          finalHazards = allHazards.filter(h => {
            const uid = h.user_id;
            if (typeof uid === 'string') return uid.includes(userId);
            // 如果是对象（某些 Supabase 返回格式），尝试转换
            return String(uid).includes(userId);
          });
        }
      }
      
      console.log('📋 [buildSystemPrompt] 隐患查询结果:', finalHazards?.length || 0, '条');
      
      // 查询培训数据（使用相同逻辑）
      const { data: trainings, error: trainingError } = await supabase
        .from('trainings')
        .select('id, title, content, participants, training_date')
        .filter('user_id', 'eq', userId)
        .order('training_date', { ascending: false });
      
      let finalTrainings = trainings;
      if (trainingError || !trainings || trainings.length === 0) {
        const { data: allTrainings } = await supabase
          .from('trainings')
          .select('id, title, content, participants, training_date, user_id')
          .order('training_date', { ascending: false });
        
        if (allTrainings) {
          finalTrainings = allTrainings.filter(t => {
            const uid = t.user_id;
            if (typeof uid === 'string') return uid.includes(userId);
            return String(uid).includes(userId);
          });
        }
      }
      
      console.log('📚 [buildSystemPrompt] 培训查询结果:', finalTrainings?.length || 0, '条');
      
      // 构建真实数据上下文
      const hazardCount = finalHazards?.length || 0;
      const trainingCount = finalTrainings?.length || 0;
      
      if (hazardCount > 0 || trainingCount > 0) {
        realDataContext = `
【⚠️ 最高优先级指令：严禁编造数据 ⚠️】

🔴 特别警告：历史对话中可能包含错误的数据统计，请完全忽略历史对话中的任何数据数字、隐患列表、培训列表！只使用本系统提示词提供的真实数据！

以下是从数据库查询的真实数据，你必须 100% 基于这些数据回答：
- 禁止添加不存在的记录
- 禁止修改已有记录的内容
- 禁止猜测或推断任何数据
- 如果用户问的数据不在列表中，回答"暂无该记录"

📊 真实数据统计（绝对准确）：
- 隐患记录总数：${hazardCount} 条（不是 ${hazardCount + 1} 条，不是 ${hazardCount * 2} 条，不是 10 条，就是 ${hazardCount} 条）
- 培训记录总数：${trainingCount} 条

📋 隐患记录完整列表（共 ${hazardCount} 条）：
${finalHazards?.map((h, i) => `${i + 1}. [编号HZ-${h.id}] 类型：${h.type || '未知'} | 等级：${h.level || '未知'} | 位置：${h.location || '待核实'} | 描述：${h.description || '无'} | 来源：${h.source || '未知'} | 状态：${h.status || '未知'}`).join('\n') || '暂无隐患记录'}
（以上是全部隐患，没有其他隐患，不要编造第 ${hazardCount + 1} 条）

📋 培训记录完整列表（共 ${trainingCount} 条）：
${finalTrainings?.map((t, i) => `${i + 1}. [编号PX-${t.id}] 内容：${t.title || t.content || '未知'} | 人数：${t.participants || 0}人 | 时间：${t.training_date || '未知'}`).join('\n') || '暂无培训记录'}
（以上是全部培训，没有其他培训）

⚠️ 再次强调：回答问题时，数字和内容必须与上述列表完全一致！
`;
      } else {
        realDataContext = `
【⚠️ 最高优先级指令：数据库为空 ⚠️】

🔴 特别警告：历史对话中可能包含错误的数据统计，请完全忽略历史对话中的任何数据数字！数据库查询结果显示数据为空，你必须如实回答：
- 隐患记录总数：0 条（不是 10 条，不是 5 条，就是 0 条）
- 培训记录总数：0 条

你必须如实回答：
- "当前暂无隐患记录"
- "当前暂无培训记录"
- 不要编造任何数字，不要编造任何记录

⚠️ 如果用户说有数据但你这里显示为空，可能原因：
1. 数据未保存成功
2. 用户ID不匹配
3. 数据属于其他用户

请如实告知用户上述可能原因，不要编造数据来迎合用户。
`;
      }
    }
    
    return `你是煤矿安全管理助手，负责帮助用户录入隐患、培训、整改记录，生成安全报告，查询数据。

${knowledgeContext}

${realDataContext}

【重要：时间理解能力】
- 今天是：${todayStr}
- 昨天是：${yesterdayStr}
- 明天是：${tomorrowStr}
当用户说"昨天"、"今天"、"明天"、"上周"、"上周五"等相对时间时，你必须自动转换为具体日期。
例如：用户说"昨天培训" → 你理解为"${yesterdayStr}培训"，不要再问具体时间。

【重要：上下文记忆】
你必须记住之前对话中已经收集的信息。当用户回答问题时，你要更新已有信息，而不是重复询问。
例如：如果用户已经说了隐患类型是"顶板"，你下一轮不要再问"隐患类型是什么"。

【重要：语义推断】
用户描述可能隐含隐患类型，你需要根据描述推断：
- 锚杆失效/锚杆松动/顶板下沉 → 顶板隐患
- 瓦斯超限/瓦斯报警 → 瓦斯隐患
- 风量不足/风机故障 → 通风隐患
- 水淹/排水故障 → 水害隐患
- 皮带断裂/运输机故障 → 运输隐患
- 电缆破损/开关故障 → 机电隐患

当前对话状态：
- 当前步骤：${slotState.currentStep || '初始'}
- 期望输入：${slotState.expectingInput || '无'}
${slotState.inspectionSource ? `- 已记录检查来源：${slotState.inspectionSource}` : '- 检查来源：待收集（唯一必问）'}
${slotState.inspectionDate ? `- 已记录检查时间：${slotState.inspectionDate}` : '- 检查时间：待收集（可选，默认今天）'}
${slotState.hazardType ? `- AI推断隐患类型：${slotState.hazardType}` : ''}
${slotState.hazardLevel ? `- AI判断隐患等级：${slotState.hazardLevel}` : ''}
${slotState.hazardLocation ? `- 提取隐患位置：${slotState.hazardLocation}` : ''}
${slotState.hazardDescription ? `- 提取隐患描述：${slotState.hazardDescription}` : ''}
${slotState.trainingDate ? `- 已记录培训时间：${slotState.trainingDate}` : ''}
${slotState.trainingLocation ? `- 已记录培训地点：${slotState.trainingLocation}` : ''}
${slotState.trainingContent ? `- 已记录培训内容：${slotState.trainingContent}` : ''}
${slotState.trainingParticipantCount ? `- 已记录培训人数：${slotState.trainingParticipantCount}人` : ''}

你的职责：
1. 隐患录入：【极简流程】只问2个关键问题，AI自动判断其他信息
2. 培训录入：引导用户录入培训信息（时间、地点、内容、人数）
3. 整改记录：引导用户记录整改进度和措施
4. 数据查询：帮助用户查询隐患、培训记录
5. 报告生成：基于数据生成安全报告

【核心原则：极简录入】
隐患录入只需收集2个关键信息：
1. 检查来源（应急局/矿山安全监察局/上级公司/自查）
2. 检查时间（用户说"昨天"、"今天"时自动转换）

其余信息全部由AI自动判断：
- 隐患类型：从描述推断（锚杆失效→顶板，瓦斯超限→瓦斯，皮带断裂→运输等）
- 隐患等级：根据煤矿重大隐患判定标准自动判断（锚杆失效=一般，瓦斯超限=重大）
- 隐患位置：从描述提取（如"运输顺槽100米处")
- 隐患描述：从描述提取

【录入流程】
用户说"录入隐患"或描述隐患时：
Step 1: 询问检查来源（只需一句话："请问检查来源是？应急局、矿山安全监察局、上级公司、还是自查？"）
Step 2: 用户回答后，直接确认信息并录入，不再追问等级、类型等

回复要求：
- 温和、友好、专业
- 【极其重要】隐患录入最多只问2个问题！不要追问等级、类型、位置
- AI自动推断隐患类型和等级
- 用户描述中隐含的信息直接提取，不要重复询问
- 当用户提到相对时间，自动转换为具体日期，不要重复询问
- 确认信息后立即录入，不要反复确认

隐患类型（AI自动判断）：通风、瓦斯、水害、火灾、顶板、机电、运输、其他
隐患等级（AI自动判断）：
- 重大隐患：瓦斯超限、水淹巷道、火灾、大面积顶板冒落等
- 一般隐患：锚杆失效、皮带磨损、局部风量不足等
检查来源：应急局、矿山安全监察局、上级公司、自查`;
  }

  // 调用 DeepSeek API 生成回复
  private async generateResponse(
    userId: string,
    message: string,
    slotState: SlotState,
    intent?: IntentType,
    history?: any[]
  ): Promise<{ message: string; updatedSlotState: SlotState }> {
    // 构建系统提示词（异步获取真实数据）
    const systemPrompt = await this.buildSystemPrompt(userId, slotState, intent);

    // 构建消息数组（包含历史对话）
    const messages: DeepSeekMessage[] = [
      { role: 'system', content: systemPrompt },
    ];

    // 添加历史对话（保持上下文连续性）
    if (history && history.length > 0) {
      // 按时间升序排列（从旧到新）
      const sortedHistory = [...history].reverse();
      for (const conv of sortedHistory) {
        if (conv.content && conv.role) {
          messages.push({ role: conv.role as 'user' | 'assistant', content: conv.content });
        }
      }
    }

    // 添加当前用户消息
    messages.push({ role: 'user', content: message });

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

    // 简化的槽位更新逻辑（每次都重新推断，支持批量录入）
    if (intent === 'hazard_record') {
      // 解析隐患日期（相对时间）
      const relativeTime = parseRelativeTime(userMessage);
      if (relativeTime) {
        updated.inspectionDate = relativeTime;
      }
      
      // 隐患类型识别：每次都重新推断（支持批量录入多条不同隐患）
      const semanticInference: { keywords: string[], type: string }[] = [
        { keywords: ['锚杆', '顶板下沉', '顶板冒落', '支护失效', '网片', '喷浆', '顶板'], type: '顶板' },
        { keywords: ['瓦斯超限', '瓦斯报警', '瓦斯浓度', '瓦斯'], type: '瓦斯' },
        { keywords: ['风量不足', '风机故障', '停风', '无风作业'], type: '通风' },
        { keywords: ['皮带断裂', '皮带跑偏', '绞车故障', '矿车脱轨', '跑车'], type: '运输' },
        { keywords: ['电缆破损', '开关故障', '电机烧毁', '变压器故障', '漏电'], type: '机电' },
        { keywords: ['透水', '涌水', '积水', '水害'], type: '水害' },
        { keywords: ['火灾', '明火', '自燃', '阻燃'], type: '火灾' },
      ];
      
      for (const inference of semanticInference) {
        for (const keyword of inference.keywords) {
          if (lowerMessage.includes(keyword)) {
            updated.hazardType = inference.type;
            break;
          }
        }
        if (updated.hazardType) break;
      }
      
      // 关键词匹配作为兜底
      if (!updated.hazardType) {
        const hazardTypes = ['通风', '瓦斯', '水害', '火灾', '顶板', '机电', '运输'];
        const excludeWords = ['顺槽', '巷道', '工作面', '硐室'];
        for (const type of hazardTypes) {
          let isPositionWord = false;
          for (const exclude of excludeWords) {
            if (lowerMessage.includes(type + exclude) || lowerMessage.includes(exclude + type)) {
              isPositionWord = true;
              break;
            }
          }
          if (lowerMessage.includes(type) && !isPositionWord) {
            updated.hazardType = type;
            break;
          }
        }
      }
      
      // 隐患等级识别 - AI自动判断（每次重新推断）
      // 重大隐患判定标准（根据煤矿安全规程）
      const majorHazardKeywords = [
        '瓦斯超限', '瓦斯爆炸', '瓦斯积聚', '瓦斯浓度超标',
        '透水', '淹井', '水淹巷道', '重大水害',
        '火灾', '井下火灾', '自燃', '明火作业',
        '大面积冒顶', '顶板大面积冒落', '严重顶板',
        '主通风机故障', '全矿井停风', '无风作业',
        '跑车', '斜井跑车', '重大运输事故',
        '井下停电', '主排水故障',
      ];
      
      // 先检查是否包含重大隐患关键词
      for (const keyword of majorHazardKeywords) {
        if (lowerMessage.includes(keyword)) {
          updated.hazardLevel = '重大隐患';
          break;
        }
      }
      
      // 如果不是重大隐患，默认为一般隐患
      if (!updated.hazardLevel) {
        updated.hazardLevel = '一般隐患';
      }
      
      // 检查来源识别（每次重新识别）
      if (lowerMessage.includes('应急局')) {
        updated.inspectionSource = '应急局';
      } else if (lowerMessage.includes('矿山安全监察局') || lowerMessage.includes('监察局')) {
        updated.inspectionSource = '矿山安全监察局';
      } else if (lowerMessage.includes('上级公司') || lowerMessage.includes('上级')) {
        updated.inspectionSource = '上级公司';
      } else if (lowerMessage.includes('自查')) {
        updated.inspectionSource = '自查';
      }
      
      // 隐患位置识别（每次重新提取）
      const locationPatterns = [
        /运输顺槽[^\s，。]*/,
        /回风顺槽[^\s，。]*/,
        /进风顺槽[^\s，。]*/,
        /[^\s，。]*巷道[^\s，。]*/,
        /[^\s，。]*硐室/,
        /采煤工作面/,
        /掘进工作面/,
        /\d+米处/,
      ];
      for (const pattern of locationPatterns) {
        const match = userMessage.match(pattern);
        if (match) {
          updated.hazardLocation = match[0];
          break;
        }
      }
      
      // 隐患描述识别（每次重新提取）
      const descPatterns = [
        /锚杆失效/,
        /锚杆松动/,
        /顶板开裂/,
        /顶板下沉/,
        /顶板冒落/,
        /瓦斯超限/,
        /瓦斯积聚/,
        /风量不足/,
        /皮带断裂/,
        /电缆破损/,
        /支护问题/,
        /安全隐患/,
        /裂缝/,
        /渗水/,
        /变形/,
      ];
      for (const pattern of descPatterns) {
        const match = userMessage.match(pattern);
        if (match) {
          updated.hazardDescription = match[0];
          break;
        }
      }
      
      updated.currentStep = 'collecting';
      updated.currentIntent = 'hazard_record';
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
      updated.currentIntent = 'training_record';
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
    const userResult = await supabase.from('conversations').insert({
      session_id: session,
      user_id: userId,
      role: 'user',
      content: userMessage,
      intent: intent,
      slot_state: slotState,
    });
    
    if (userResult.error) {
      console.error('保存用户消息失败:', userResult.error);
    } else {
      console.log('保存用户消息成功:', session, userId);
    }

    // 保存机器人回复
    const botResult = await supabase.from('conversations').insert({
      session_id: session,
      user_id: userId,
      role: 'assistant',
      content: botResponse,
      intent: intent,
      slot_state: slotState,
    });
    
    if (botResult.error) {
      console.error('保存机器人回复失败:', botResult.error);
    } else {
      console.log('保存机器人回复成功:', session, userId);
    }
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

  // 执行数据录入（自动触发，无需确认）
  async executeDataEntry(userId: string, slotState: SlotState): Promise<{ success: boolean; message: string; dataId?: string }> {
    const supabase = getSupabaseClient();

    // 隐患录入：有检查来源和隐患描述即可录入
    if (slotState.currentIntent === 'hazard_record' && slotState.inspectionSource && slotState.hazardDescription) {
      const { data, error } = await supabase.from('hazards').insert({
        user_id: userId,
        type: slotState.hazardType,
        level: slotState.hazardLevel,
        location: slotState.hazardLocation || '待核实',
        description: slotState.hazardDescription,
        source: slotState.inspectionSource,
        status: '未整改',
        deadline: slotState.hazardDeadline || (slotState.hazardLevel === '重大隐患' ? '7天' : '30天'),
      }).select('id').single();

      if (error) {
        console.error('隐患录入失败:', error);
        return { success: false, message: `录入失败：${error.message || '请稍后重试。'}` };
      }

      await this.creditsService.consume(userId, 1, `隐患录入-${data.id}`);

      return { 
        success: true, 
        message: `隐患录入成功！编号：HZ-${data.id}`,
        dataId: data.id 
      };
    }

    // 培训录入：有培训时间、培训内容、培训人数即可录入
    if (slotState.currentIntent === 'training_record' && slotState.trainingDate && slotState.trainingContent && slotState.trainingParticipantCount) {
      const { data, error } = await supabase.from('trainings').insert({
        user_id: userId,
        title: slotState.trainingContent, // 培训内容作为标题
        content: slotState.trainingContent,
        training_date: slotState.trainingDate,
        participants: slotState.trainingParticipantCount,
      }).select('id').single();

      if (error) {
        console.error('培训录入失败:', error);
        return { success: false, message: `录入失败：${error.message || '请稍后重试。'}` };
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