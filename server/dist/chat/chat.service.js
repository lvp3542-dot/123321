"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const common_1 = require("@nestjs/common");
const supabase_client_1 = require("../storage/supabase-client");
const credits_service_1 = require("../credits/credits.service");
const config_1 = require("@nestjs/config");
let ChatService = class ChatService {
    constructor(creditsService, configService) {
        this.creditsService = creditsService;
        this.configService = configService;
        this.deepseekBaseUrl = 'https://api.deepseek.com/v1';
        this.deepseekApiKey = this.configService.get('DEEPSEEK_API_KEY') || '';
    }
    async processMessage(userId, message, sessionId, context) {
        return this.handleMessage(userId, message, sessionId);
    }
    async processVoiceMessage(userId, audioBase64, sessionId) {
        const message = '语音识别暂未接入，请使用文字输入';
        return {
            message,
            needRecharge: false,
            balance: await this.creditsService.getBalance(userId).then(r => r.balance)
        };
    }
    async getHistory(userId, sessionId, limit = 5) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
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
        if (error)
            throw error;
        return data || [];
    }
    async clearHistory(userId, sessionId) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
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
    async executeQuickAction(userId, action, data) {
        const quickActions = {
            'quick_hazard': '我要录入隐患',
            'quick_training': '我要录入培训',
            'quick_query': '查询本月隐患',
            'quick_report': '生成周报',
            'quick_statistics': '查看统计',
            'quick_rectify': '整改完成'
        };
        return this.handleMessage(userId, quickActions[action] || data?.message || '');
    }
    async handleMessage(userId, message, sessionId) {
        const balanceResult = await this.creditsService.getBalance(userId);
        const currentBalance = balanceResult.balance;
        const slotState = await this.getOrCreateSlotState(userId, sessionId);
        const history = await this.getHistory(userId, sessionId, 5);
        const intent = this.recognizeIntent(message, slotState);
        let responseMessage = '';
        let costCredits = 0;
        if (intent === 'query') {
            responseMessage = await this.handleQuery(userId, message, slotState, history);
            costCredits = 0;
        }
        else if (intent === 'rectification') {
            responseMessage = await this.handleRectification(userId, message, slotState);
            costCredits = 0;
        }
        else if (intent === 'hazard_record') {
            const result = await this.handleHazardRecord(userId, message, slotState);
            responseMessage = result.message;
            costCredits = result.success ? (result.level === '重大隐患' ? 2 : 1) : 0;
        }
        else if (intent === 'training_record') {
            const result = await this.handleTrainingRecord(userId, message, slotState);
            responseMessage = result.message;
            costCredits = result.success ? 1 : 0;
        }
        else if (intent === 'generate_report') {
            responseMessage = await this.handleReport(userId, message, slotState, currentBalance);
        }
        else if (intent === 'export') {
            responseMessage = `导出Excel台账将消耗20积分，确认导出吗？`;
            slotState.expectingInput = 'confirm_export';
        }
        else if (intent === 'batch_import') {
            responseMessage = `批量导入将消耗50积分，请上传Excel文件。`;
        }
        else if (intent === 'knowledge_query') {
            responseMessage = await this.handleKnowledgeQuery(userId, message);
            costCredits = 0;
        }
        else {
            responseMessage = `没太听懂，可以换个说法试试，或者直接点下面的功能👇
[录入隐患] [录入培训] [查隐患] [查培训] [生成报告] [看统计]`;
        }
        if (costCredits > 0) {
            await this.creditsService.consume(userId, costCredits, '数据录入');
        }
        await this.saveConversation(userId, sessionId, message, responseMessage, intent, slotState);
        return {
            message: responseMessage,
            intent: intent,
            slotState: slotState,
            balance: currentBalance - costCredits
        };
    }
    recognizeIntent(message, slotState) {
        const lowerMessage = message.toLowerCase();
        const lawKeywords = ['法规', '法律', '标准', '判定', '处罚', '违法', '重大隐患判定', '怎么整改', '规定', '条例', '安全生产法', '煤矿安全规程', '规程', '依据', '条款', '算不算', '是不是', '认定', '属于', '构成'];
        for (const kw of lawKeywords) {
            if (lowerMessage.includes(kw))
                return 'knowledge_query';
        }
        const queryKeywords = ['多少', '几个', '怎么样', '看看', '查一下', '统计', '还有', '都有什么', '列出', '显示', '整改率', '隐患数', '培训了'];
        for (const kw of queryKeywords) {
            if (lowerMessage.includes(kw))
                return 'query';
        }
        if (lowerMessage.includes('应急局查') || lowerMessage.includes('自查的') || lowerMessage.includes('监察局查')) {
            return 'query';
        }
        const hasRectifyKeyword = lowerMessage.includes('整改');
        const hasAction = lowerMessage.includes('完成') || lowerMessage.includes('了') || lowerMessage.includes('已') || lowerMessage.includes('全部');
        const hasHazardId = /整改\s*(hz|HZ)?-?\d+/i.test(message) || /hz-?\d+/i.test(message);
        if (hasRectifyKeyword && (hasAction || hasHazardId)) {
            return 'rectification';
        }
        const sourceKeywords = ['应急局', '监察局', '上级', '自查', '检查'];
        const hazardKeywords = ['瓦斯', '锚杆', '顶板', '皮带', '电缆', '风量', '透水', '火灾', '隐患'];
        const hasSource = sourceKeywords.some(kw => lowerMessage.includes(kw));
        const hasHazard = hazardKeywords.some(kw => lowerMessage.includes(kw));
        if (hasSource && hasHazard)
            return 'hazard_record';
        if (lowerMessage.includes('隐患') && !lowerMessage.includes('查询') && !lowerMessage.includes('查看') && !lowerMessage.includes('规定') && !lowerMessage.includes('条例'))
            return 'hazard_record';
        if (lowerMessage.includes('培训') && !lowerMessage.includes('查询') && !lowerMessage.includes('查看') && !lowerMessage.includes('几次')) {
            return 'training_record';
        }
        if (lowerMessage.includes('报告') || lowerMessage.includes('周报') || lowerMessage.includes('月报') || lowerMessage.includes('年报') || lowerMessage.includes('总结')) {
            return 'generate_report';
        }
        if (lowerMessage.includes('导出') || lowerMessage.includes('excel') || lowerMessage.includes('下载') || lowerMessage.includes('台账')) {
            return 'export';
        }
        if (lowerMessage.includes('批量') && lowerMessage.includes('导入')) {
            return 'batch_import';
        }
        if (slotState.currentIntent && slotState.currentStep !== 'completed') {
            return slotState.currentIntent;
        }
        return 'unknown';
    }
    async handleQuery(userId, message, slotState, history) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const lowerMessage = message.toLowerCase();
        const parseTimeRange = (msg) => {
            const now = new Date();
            if (msg.includes('本周')) {
                const start = new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000);
                return { start, end: now, label: '本周' };
            }
            if (msg.includes('本月')) {
                const start = new Date(now.getFullYear(), now.getMonth(), 1);
                return { start, end: now, label: '本月' };
            }
            if (msg.includes('上周')) {
                const start = new Date(now.getTime() - (now.getDay() + 7) * 24 * 60 * 60 * 1000);
                const end = new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000);
                return { start, end, label: '上周' };
            }
            if (msg.includes('上月')) {
                const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const end = new Date(now.getFullYear(), now.getMonth(), 0);
                return { start, end, label: '上月' };
            }
            const start = new Date(now.getFullYear(), now.getMonth(), 1);
            return { start, end: now, label: '本月' };
        };
        const timeRange = parseTimeRange(lowerMessage);
        let hazardQuery = supabase
            .from('hazards')
            .select('id, type, level, location, description, source, status, created_at')
            .eq('user_id', userId);
        const hasTimeFilter = lowerMessage.includes('本周') || lowerMessage.includes('本月') ||
            lowerMessage.includes('上周') || lowerMessage.includes('上月') ||
            lowerMessage.includes('今年') || lowerMessage.includes('本月');
        if (hasTimeFilter) {
            const startDate = timeRange.start.toISOString().split('T')[0];
            const endDate = timeRange.end.toISOString().split('T')[0];
            hazardQuery = hazardQuery.gte('created_at', startDate).lte('created_at', endDate + 'T23:59:59');
        }
        if (lowerMessage.includes('顶板'))
            hazardQuery = hazardQuery.eq('type', '顶板');
        if (lowerMessage.includes('瓦斯'))
            hazardQuery = hazardQuery.eq('type', '瓦斯');
        if (lowerMessage.includes('运输'))
            hazardQuery = hazardQuery.eq('type', '运输');
        if (lowerMessage.includes('机电'))
            hazardQuery = hazardQuery.eq('type', '机电');
        if (lowerMessage.includes('通风'))
            hazardQuery = hazardQuery.eq('type', '通风');
        if (lowerMessage.includes('未整改') || lowerMessage.includes('待整改') || lowerMessage.includes('没整改')) {
            hazardQuery = hazardQuery.eq('status', '待整改');
        }
        if (lowerMessage.includes('已整改') || lowerMessage.includes('整改了')) {
            hazardQuery = hazardQuery.eq('status', '已整改');
        }
        if (lowerMessage.includes('应急局'))
            hazardQuery = hazardQuery.eq('source', '应急局');
        if (lowerMessage.includes('自查'))
            hazardQuery = hazardQuery.eq('source', '自查');
        if (lowerMessage.includes('监察局'))
            hazardQuery = hazardQuery.eq('source', '矿山安全监察局');
        const { data: hazards } = await hazardQuery.order('created_at', { ascending: false });
        let trainingQuery = supabase
            .from('trainings')
            .select('id, content, participants, training_date')
            .eq('user_id', userId);
        const { data: trainings } = await trainingQuery.order('training_date', { ascending: false });
        const hazardCount = hazards?.length || 0;
        const pendingCount = hazards?.filter(h => h.status === '待整改').length || 0;
        const completedCount = hazards?.filter(h => h.status === '已整改').length || 0;
        const rectificationRate = hazardCount > 0 ? Math.round((completedCount / hazardCount) * 100) : 0;
        const trainingCount = trainings?.length || 0;
        const totalParticipants = trainings?.reduce((sum, t) => sum + (t.participants || 0), 0) || 0;
        const typeCount = {};
        hazards?.forEach(h => {
            typeCount[h.type] = (typeCount[h.type] || 0) + 1;
        });
        if (lowerMessage.includes('多少') && (lowerMessage.includes('隐患') || lowerMessage.includes('条'))) {
            return `${timeRange.label}共${hazardCount}条隐患，已整改${completedCount}条，${pendingCount}条待整改，整改率${rectificationRate}%。`;
        }
        if (lowerMessage.includes('未整改') || lowerMessage.includes('没整改') || lowerMessage.includes('还有几条')) {
            if (pendingCount === 0)
                return '所有隐患都已整改完成，整改率100%。';
            const pendingList = hazards?.filter(h => h.status === '待整改').slice(0, 5).map(h => `HZ-${h.id} ${h.type}(${h.location})`).join('、');
            return `还有${pendingCount}条待整改：${pendingList}${pendingCount > 5 ? '...' : ''}`;
        }
        if (lowerMessage.includes('整改率')) {
            return `整改率${rectificationRate}%，${hazardCount}条隐患中已整改${completedCount}条，待整改${pendingCount}条。`;
        }
        if (lowerMessage.includes('顶板') || lowerMessage.includes('瓦斯') || lowerMessage.includes('运输')) {
            const type = lowerMessage.includes('顶板') ? '顶板' : lowerMessage.includes('瓦斯') ? '瓦斯' : '运输';
            const count = typeCount[type] || 0;
            const typeCompleted = hazards?.filter(h => h.type === type && h.status === '已整改').length || 0;
            return `${type}隐患${count}条，已整改${typeCompleted}条，${count - typeCompleted}条待整改。`;
        }
        if (lowerMessage.includes('应急局查') || lowerMessage.includes('自查的')) {
            const source = lowerMessage.includes('应急局') ? '应急局' : '自查';
            const sourceCount = hazards?.filter(h => h.source === source).length || 0;
            const sourceList = hazards?.filter(h => h.source === source).slice(0, 3).map(h => `HZ-${h.id}`).join('、');
            return `${source}检查发现${sourceCount}条隐患：${sourceList || '暂无'}。`;
        }
        if (lowerMessage.includes('培训') && (lowerMessage.includes('几次') || lowerMessage.includes('多少'))) {
            return `${timeRange.label}培训了${trainingCount}次，共${totalParticipants}人参加。`;
        }
        if (lowerMessage.includes('怎么样') || lowerMessage.includes('情况')) {
            const topTypes = Object.entries(typeCount).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, c]) => `${t}(${c}条)`).join('和');
            return `${timeRange.label}${hazardCount}条隐患，已改${completedCount}条，${pendingCount}条待改。主要是${topTypes || '暂无'}，整改率${rectificationRate}%。`;
        }
        if (lowerMessage.includes('看看') || lowerMessage.includes('列出') || lowerMessage.includes('显示')) {
            if (hazardCount === 0)
                return '暂无隐患记录。';
            const list = hazards?.slice(0, 5).map(h => `HZ-${h.id} | ${h.type} | ${h.level} | ${h.location} | ${h.status}`).join('\n');
            return `${timeRange.label}隐患列表（共${hazardCount}条）：\n${list}${hazardCount > 5 ? '\n...' : ''}`;
        }
        return `${timeRange.label}数据：隐患${hazardCount}条（待整改${pendingCount}），培训${trainingCount}次（${totalParticipants}人），整改率${rectificationRate}%。`;
    }
    async handleRectification(userId, message, slotState) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const lowerMessage = message.toLowerCase();
        const { data: pendingHazards } = await supabase
            .from('hazards')
            .select('id, type, location')
            .eq('user_id', userId)
            .eq('status', '待整改')
            .order('created_at', { ascending: false });
        const count = pendingHazards?.length || 0;
        if (count === 0) {
            return '没有待整改的隐患，全部已完成。';
        }
        if (count === 1 && pendingHazards) {
            const hazard = pendingHazards[0];
            await supabase
                .from('hazards')
                .update({ status: '已整改' })
                .eq('id', hazard.id)
                .eq('user_id', userId);
            return `✅ HZ-${hazard.id} 已更新为已整改`;
        }
        const hazardIdMatch = message.match(/(?:hz|HZ)?-?(\d+)/i);
        if (hazardIdMatch) {
            const targetId = parseInt(hazardIdMatch[1]);
            const targetHazard = pendingHazards?.find(h => h.id === targetId);
            if (targetHazard) {
                await supabase
                    .from('hazards')
                    .update({ status: '已整改' })
                    .eq('id', targetId)
                    .eq('user_id', userId);
                return `✅ HZ-${targetId} 已更新为已整改`;
            }
            else {
                return `HZ-${targetId} 不在待整改列表中，请检查编号。`;
            }
        }
        if (lowerMessage.includes('全部')) {
            const ids = pendingHazards?.map(h => h.id) || [];
            for (const id of ids) {
                await supabase
                    .from('hazards')
                    .update({ status: '已整改' })
                    .eq('id', id)
                    .eq('user_id', userId);
            }
            return `✅ 已全部整改完成，共${count}条隐患`;
        }
        const hazardList = pendingHazards?.map(h => `HZ-${h.id}(${h.type}-${h.location})`).join('、');
        return `有${count}条待整改隐患：${hazardList}\n请说要整改哪条（如"整改HZ-12"），或说"全部整改"一次性完成。`;
    }
    async handleHazardRecord(userId, message, slotState) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const lowerMessage = message.toLowerCase();
        let source = '自查';
        if (lowerMessage.includes('应急局'))
            source = '应急局';
        else if (lowerMessage.includes('监察局'))
            source = '矿山安全监察局';
        else if (lowerMessage.includes('上级'))
            source = '上级公司';
        const now = new Date();
        let inspectionDate = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
        if (lowerMessage.includes('昨天')) {
            const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            inspectionDate = yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
        }
        let type = '其他';
        const typeMap = [
            { keywords: ['锚杆', '顶板', '冒顶', '片帮'], type: '顶板' },
            { keywords: ['瓦斯', '一氧化碳'], type: '瓦斯' },
            { keywords: ['风量', '通风', '风机'], type: '通风' },
            { keywords: ['皮带', '运输', '绞车'], type: '运输' },
            { keywords: ['电缆', '机电', '电气'], type: '机电' },
            { keywords: ['透水', '水害', '排水'], type: '水害' },
            { keywords: ['火灾', '防火'], type: '火灾' },
        ];
        for (const t of typeMap) {
            for (const kw of t.keywords) {
                if (lowerMessage.includes(kw)) {
                    type = t.type;
                    break;
                }
            }
            if (type !== '其他')
                break;
        }
        let level = '一般隐患';
        const majorKeywords = ['瓦斯超限', '透水', '火灾', '大面积冒顶', '主要通风机故障', '安全出口堵塞'];
        for (const kw of majorKeywords) {
            if (lowerMessage.includes(kw)) {
                level = '重大隐患';
                break;
            }
        }
        let description = '';
        const descKeywords = ['锚杆失效', '锚杆松动', '瓦斯超限', '皮带断裂', '电缆破损', '风量不足', '顶板下沉', '通风不畅'];
        for (const kw of descKeywords) {
            if (lowerMessage.includes(kw)) {
                description = kw;
                break;
            }
        }
        if (!description) {
            description = `${type}问题`;
        }
        let location = '待核实';
        const locationPatterns = [/运输顺槽[^\s，。]*/, /回风顺槽[^\s，。]*/, /\d+米处/, /[^\s，。]*工作面/, /进风井/, /回风井/];
        for (const pattern of locationPatterns) {
            const match = message.match(pattern);
            if (match) {
                location = match[0];
                break;
            }
        }
        const { data, error } = await supabase
            .from('hazards')
            .insert({
            user_id: userId,
            type,
            level,
            location,
            description,
            source,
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
            level,
            message: `✅ 录好了 HZ-${hazardId} | ${location} ${description} | ${type} · ${level} | 待整改`
        };
    }
    async handleTrainingRecord(userId, message, slotState) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const now = new Date();
        let trainingDate = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
        if (message.includes('昨天')) {
            const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            trainingDate = yesterday.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
        }
        const countMatch = message.match(/(\d+)人/);
        const participants = countMatch ? parseInt(countMatch[1]) : 0;
        let content = '';
        const contentKeywords = ['安全规程', '安全培训', '操作规程', '安全知识', '应急预案', '顶板安全', '瓦斯防治'];
        for (const kw of contentKeywords) {
            if (message.includes(kw)) {
                content = kw;
                break;
            }
        }
        if (!content)
            content = '安全培训';
        if (content && participants > 0) {
            const { data, error } = await supabase
                .from('trainings')
                .insert({
                user_id: userId,
                content,
                participants,
                training_date: trainingDate,
            })
                .select();
            if (error) {
                return { success: false, message: `录入失败：${error.message}` };
            }
            const trainingId = data?.[0]?.id;
            return { success: true, message: `✅ 录好了 PX-${trainingId} | ${trainingDate} | ${content} | ${participants}人` };
        }
        if (participants === 0) {
            return { success: false, message: '培训人数是多少？' };
        }
        return { success: false, message: '培训内容是什么？' };
    }
    async handleReport(userId, message, slotState, balance) {
        const lowerMessage = message.toLowerCase();
        let reportType = '周报';
        let credits = 5;
        if (lowerMessage.includes('月报')) {
            reportType = '月报';
            credits = 10;
        }
        if (lowerMessage.includes('年报') || lowerMessage.includes('年度')) {
            reportType = '年报';
            credits = 50;
        }
        return `生成${reportType}将消耗${credits}积分（当前余额${balance}），确认生成吗？`;
    }
    async handleKnowledgeQuery(userId, message) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const { data: knowledgeFiles } = await supabase
            .from('knowledge_files')
            .select('file_name, category, description')
            .eq('is_active', true)
            .order('created_at', { ascending: false });
        if (!knowledgeFiles || knowledgeFiles.length === 0) {
            return '知识库暂无内容，请联系管理员上传法规文件。';
        }
        const knowledgeContext = knowledgeFiles
            .filter(f => f.description && f.description.length > 50)
            .map(f => `【${f.file_name}】\n${f.description.substring(0, 500)}`)
            .join('\n\n');
        const systemPrompt = `你是煤矿安全法规专家，基于以下知识库内容回答用户问题，先给结论再引依据，用大白话解释：

【知识库内容】
${knowledgeContext}

回答要求：
1. 先给结论，再引依据（说"根据《xxx》规定"）
2. 专业内容翻成大白话
3. 不说"根据知识库"这种废话`;
        try {
            const response = await fetch(`${this.deepseekBaseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.deepseekApiKey}`,
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: message }
                    ],
                    temperature: 0.7,
                    max_tokens: 300,
                }),
            });
            const data = await response.json();
            return data.choices?.[0]?.message?.content || '抱歉，暂无法回答这个问题。';
        }
        catch (error) {
            console.error('知识库查询失败:', error);
            return '服务暂时不可用，请稍后再试。';
        }
    }
    async getOrCreateSlotState(userId, sessionId) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
        const { data } = await supabase
            .from('conversations')
            .select('slot_state')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        const recentState = data?.slot_state;
        if (recentState && recentState.currentStep !== 'completed') {
            return recentState;
        }
        return { currentStep: 'init' };
    }
    async saveConversation(userId, sessionId, userMessage, botResponse, intent, slotState) {
        const supabase = (0, supabase_client_1.getSupabaseClient)();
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
};
exports.ChatService = ChatService;
exports.ChatService = ChatService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [credits_service_1.CreditsService,
        config_1.ConfigService])
], ChatService);
//# sourceMappingURL=chat.service.js.map