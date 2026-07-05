import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Mic, Send, FileText, ClipboardList, Gift, Settings, Copy, Shield } from 'lucide-react-taro'
import { Network } from '@/network'

// 消息类型
interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  intent?: string
  slots?: Record<string, string>
  confirmData?: Record<string, string>
}

// 快捷操作
const QUICK_ACTIONS = [
  { id: 'hazard', label: '隐患录入', icon: 'Shield', color: '#F97316' },
  { id: 'training', label: '培训录入', icon: 'Users', color: '#22C55E' },
  { id: 'rectify', label: '整改记录', icon: 'ClipboardList', color: '#3B82F6' },
  { id: 'query', label: '查询台账', icon: 'Search', color: '#8B5CF6' },
  { id: 'report', label: '生成报告', icon: 'FileText', color: '#EC4899' },
  { id: 'stats', label: '数据统计', icon: 'BarChart3', color: '#14B8A6' },
]

export default function Index() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputText, setInputText] = useState('')
  const [creditBalance, setCreditBalance] = useState(500)
  const [loading, setLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [userInfo, setUserInfo] = useState<{ id: string; username: string } | null>(null)
  const scrollViewRef = useRef<string>('scroll-view-' + Date.now())

  useEffect(() => {
    checkLogin()
    fetchCreditBalance()
    initWelcomeMessage()
  }, [])

  const checkLogin = () => {
    const user = Taro.getStorageSync('userInfo')
    if (!user) {
      Taro.redirectTo({ url: '/pages/login/index' })
    } else {
      setUserInfo(user)
    }
  }

  const fetchCreditBalance = async () => {
    try {
      const res = await Network.request({
        url: '/api/credits/balance',
        method: 'GET'
      })
      console.log('积分余额响应:', res.data)
      if (res.data?.data?.balance) {
        setCreditBalance(res.data.data.balance)
      }
    } catch (error) {
      console.log('获取积分失败，使用默认值:', error)
      setCreditBalance(500)
    }
  }

  const initWelcomeMessage = () => {
    const welcomeMsg: Message = {
      id: 'welcome-' + Date.now(),
      role: 'assistant',
      content: '您好！我是煤矿安全管理助手。\n\n今天有什么需要我帮您处理的？\n\n您可以直接描述需求，或点击下方快捷操作按钮。',
      timestamp: Date.now()
    }
    setMessages([welcomeMsg])
  }

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return

    const userMsg: Message = {
      id: 'user-' + Date.now(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    }
    setMessages(prev => [...prev, userMsg])
    setInputText('')
    setLoading(true)

    try {
      const res = await Network.request({
        url: '/api/chat/message',
        method: 'POST',
        data: { message: text, sessionId: userInfo?.id || 'default' }
      })
      console.log('聊天响应:', res.data)

      const assistantMsg: Message = {
        id: 'assistant-' + Date.now(),
        role: 'assistant',
        content: res.data?.data?.content || '抱歉，我暂时无法处理您的请求。',
        timestamp: Date.now(),
        intent: res.data?.data?.intent,
        slots: res.data?.data?.slots,
        confirmData: res.data?.data?.confirmData
      }
      setMessages(prev => [...prev, assistantMsg])

      // 更新积分余额
      if (res.data?.data?.creditUsed) {
        setCreditBalance(prev => Math.max(0, prev - res.data.data.creditUsed))
      }
    } catch (error) {
      console.error('发送消息失败:', error)
      const errorMsg: Message = {
        id: 'error-' + Date.now(),
        role: 'assistant',
        content: '网络连接失败，请稍后重试。',
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, errorMsg])
    }

    setLoading(false)
  }

  const handleQuickAction = (actionId: string) => {
    const actionTexts: Record<string, string> = {
      hazard: '我要录入一条隐患',
      training: '我要记录一次培训',
      rectify: '我要记录整改情况',
      query: '我要查询台账数据',
      report: '我要生成安全报告',
      stats: '我要查看数据统计'
    }
    sendMessage(actionTexts[actionId] || actionId)
  }

  const handleConfirm = () => {
    sendMessage('确认录入')
  }

  const handleModify = () => {
    sendMessage('我需要修改')
  }

  const handleCancel = () => {
    sendMessage('取消')
  }

  const startRecording = () => {
    setIsRecording(true)
    Taro.showToast({ title: '开始录音...', icon: 'none' })
    
    // 使用 RecorderManager 进行录音
    const recorderManager = Taro.getRecorderManager()
    
    recorderManager.onStart(() => {
      console.log('录音开始')
    })
    
    recorderManager.onStop((res) => {
      console.log('录音结束', res)
      setIsRecording(false)
      
      // 发送语音文件到后端进行识别
      handleVoiceRecognition(res.tempFilePath)
    })
    
    recorderManager.onError((err) => {
      console.error('录音错误:', err)
      setIsRecording(false)
      Taro.showToast({ title: '录音失败', icon: 'error' })
    })
    
    recorderManager.start({
      format: 'mp3',
      duration: 60000
    })
  }

  const stopRecording = () => {
    setIsRecording(false)
    const recorderManager = Taro.getRecorderManager()
    recorderManager.stop()
  }

  const handleVoiceRecognition = async (filePath: string) => {
    try {
      Taro.showToast({ title: '识别中...', icon: 'loading' })
      
      const res = await Network.uploadFile({
        url: '/api/chat/voice',
        filePath: filePath,
        name: 'audio'
      })
      
      console.log('语音识别结果:', res.data)
      
      // res.data 是字符串类型，需要解析
      const result = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
      if (result?.data?.text) {
        setInputText(result.data.text)
        Taro.showToast({ title: '识别成功', icon: 'success' })
      }
    } catch (error) {
      console.error('语音识别失败:', error)
      Taro.showToast({ title: '识别失败', icon: 'error' })
    }
  }

  const copyToClipboard = (text: string) => {
    Taro.setClipboardData({
      data: text,
      success: () => {
        Taro.showToast({ title: '已复制', icon: 'success' })
      }
    })
  }

  const goToCredits = () => {
    Taro.navigateTo({ url: '/pages/credits/index' })
  }

  const goToBatchImport = () => {
    Taro.navigateTo({ url: '/pages/batch-import/index' })
  }

  const goToKnowledge = () => {
    Taro.navigateTo({ url: '/pages/knowledge/index' })
  }

  const goToSettings = () => {
    Taro.navigateTo({ url: '/pages/settings/index' })
  }

  // 渲染消息气泡
  const renderMessage = (msg: Message) => {
    if (msg.role === 'user') {
      return (
        <View className="flex justify-end mb-4">
          <View className="max-w-[80%] bg-[#1E3A5F] text-white rounded-2xl px-4 py-3">
            <Text className="block text-base">{msg.content}</Text>
          </View>
        </View>
      )
    }

    // 助手消息
    return (
      <View className="flex justify-start mb-4">
        <View className="max-w-[85%] bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100">
          {/* 助手标识 */}
          <View className="flex items-center mb-2">
            <View className="w-8 h-8 rounded-full bg-[#1E3A5F] flex items-center justify-center mr-2">
              <Text className="text-white text-sm font-bold">AI</Text>
            </View>
            <Text className="text-sm text-gray-500">安全管理助手</Text>
          </View>
          
          {/* 消息内容 */}
          <Text className="block text-base text-gray-800 leading-relaxed">{msg.content}</Text>
          
          {/* 如果有待确认数据，显示确认按钮 */}
          {msg.confirmData && (
            <View className="mt-4 pt-3 border-t border-gray-200">
              <Text className="block text-sm text-gray-600 mb-3">请确认以上信息：</Text>
              <View className="flex flex-row gap-2">
                <Button size="sm" className="bg-[#22C55E] text-white" onClick={handleConfirm}>
                  <Text>确认录入</Text>
                </Button>
                <Button size="sm" variant="outline" onClick={handleModify}>
                  <Text>修改</Text>
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  <Text>取消</Text>
                </Button>
              </View>
            </View>
          )}
          
          {/* 一键复制按钮 */}
          <View className="mt-2 flex justify-end">
            <View 
              className="flex items-center px-2 py-1 rounded bg-gray-100"
              onClick={() => copyToClipboard(msg.content)}
            >
              <Copy size={14} color="#666" />
              <Text className="text-xs text-gray-500 ml-1">复制</Text>
            </View>
          </View>
        </View>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-screen bg-[#F5F5F5]">
      {/* 顶部导航栏 */}
      <View className="bg-[#1E3A5F] px-4 py-3 flex items-center justify-between">
        <View className="flex items-center">
          <View className="w-10 h-10 rounded-full bg-white flex items-center justify-center mr-2">
            <Shield size={24} color="#1E3A5F" />
          </View>
          <Text className="text-white text-lg font-bold">煤矿安全管理助手</Text>
        </View>
        <View className="flex items-center bg-white rounded-full px-3 py-1" onClick={goToCredits}>
          <Gift size={16} color="#F97316" />
          <Text className="text-sm font-semibold ml-1">{creditBalance}</Text>
        </View>
      </View>

      {/* 消息列表区域 - 添加底部padding避免被遮挡 */}
      <ScrollView
        scrollY
        className="flex-1 px-4 py-2"
        scrollIntoView={scrollViewRef.current}
        scrollWithAnimation
        style={{ paddingBottom: '280px' }}
      >
        {messages.map(msg => renderMessage(msg))}
        
        {/* 加载状态 */}
        {loading && (
          <View className="flex justify-start mb-4">
            <View className="bg-white rounded-2xl px-4 py-3 shadow-sm">
              <Text className="text-gray-500">正在思考中...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* 底部区域 - 固定在底部，避开 TabBar */}
      <View style={{
        position: 'fixed',
        bottom: '50px',
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderTop: '1px solid #E5E5E5',
        zIndex: 100,
        paddingBottom: '8px'
      }}
      >
        {/* 快捷操作按钮 - 紧凑布局 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          padding: '8px 4px',
          borderBottom: '1px solid #F0F0F0'
        }}
        >
          {QUICK_ACTIONS.slice(0, 6).map(action => (
            <View
              key={action.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: '48px'
              }}
              onClick={() => handleQuickAction(action.id)}
            >
              <View 
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: action.color + '20'
                }}
              >
                <Shield size={16} color={action.color} />
              </View>
              <Text
                style={{
                  fontSize: '11px',
                  color: '#666',
                  marginTop: '2px',
                  textAlign: 'center'
                }}
              >
                {action.label}
              </Text>
            </View>
          ))}
        </View>

        {/* 输入区域 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px'
        }}
        >
          {/* 语音按钮 */}
          <View
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isRecording ? '#EF4444' : '#F5F5F5'
            }}
            onClick={isRecording ? stopRecording : startRecording}
          >
            <Mic size={18} color={isRecording ? '#fff' : '#666'} />
          </View>

          {/* 输入框 */}
          <View style={{
            flex: 1,
            backgroundColor: '#F5F5F5',
            borderRadius: '20px',
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            minHeight: '36px'
          }}
          >
            <Input
              style={{ width: '100%', fontSize: '14px', backgroundColor: 'transparent' }}
              placeholder="请输入需求..."
              value={inputText}
              onInput={(e) => setInputText(e.detail.value)}
              onConfirm={() => sendMessage(inputText)}
            />
          </View>

          {/* 发送按钮 */}
          <View
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#1E3A5F',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={() => sendMessage(inputText)}
          >
            <Send size={18} color="#fff" />
          </View>
        </View>

        {/* 底部功能栏 - 紧凑布局 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          padding: '4px 8px',
          backgroundColor: '#FAFAFA'
        }}
        >
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={goToBatchImport}>
            <ClipboardList size={16} color="#888" />
            <Text style={{ fontSize: '10px', color: '#888', marginTop: '1px' }}>批量录入</Text>
          </View>
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={goToKnowledge}>
            <FileText size={16} color="#888" />
            <Text style={{ fontSize: '10px', color: '#888', marginTop: '1px' }}>知识库</Text>
          </View>
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={goToCredits}>
            <Gift size={16} color="#888" />
            <Text style={{ fontSize: '10px', color: '#888', marginTop: '1px' }}>积分</Text>
          </View>
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={goToSettings}>
            <Settings size={16} color="#888" />
            <Text style={{ fontSize: '10px', color: '#888', marginTop: '1px' }}>设置</Text>
          </View>
        </View>
      </View>
    </View>
  )
}