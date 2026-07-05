import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, ScrollView } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Mic, Shield, Gift, Copy, MessageCircle, Settings, Upload, BookOpen, FileText, ChartBarBig, CircleAlert, GraduationCap, Check, Search, MicOff } from 'lucide-react-taro'
import { Network } from '@/network'

// 快捷操作按钮配置
const QUICK_ACTIONS = [
  { id: 'hazard', label: '隐患录入', icon: CircleAlert, color: '#EF4444' },
  { id: 'training', label: '培训录入', icon: GraduationCap, color: '#22C55E' },
  { id: 'rectify', label: '整改记录', icon: Check, color: '#3B82F6' },
  { id: 'query', label: '查询台账', icon: Search, color: '#8B5CF6' },
  { id: 'report', label: '生成报告', icon: FileText, color: '#F97316' },
  { id: 'stats', label: '数据统计', icon: ChartBarBig, color: '#06B6D4' }
]

interface Message {
  role: 'user' | 'assistant'
  content: string
  confirmData?: Record<string, unknown>
}

export default function Index() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '您好！我是煤矿安全管理助手。请问您需要：\n1. 录入隐患信息\n2. 录入培训记录\n3. 查询台账\n4. 生成安全报告\n\n请直接告诉我您的需求，我会一步步引导您完成操作。'
    }
  ])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [creditBalance, setCreditBalance] = useState(500)
  const [isRecording, setIsRecording] = useState(false)

  useEffect(() => {
    // 获取用户信息和积分余额
    const userId = Taro.getStorageSync('userId')
    if (userId) {
      fetchCreditBalance(userId)
    }
  }, [])

  const fetchCreditBalance = async (userId: string) => {
    try {
      const res = await Network.request({
        url: `/api/credits/balance/${userId}`
      })
      console.log('积分余额响应:', res.data)
      const data = res.data as { data?: { balance?: number }; balance?: number }
      const balance = data.data?.balance ?? data.balance ?? 500
      setCreditBalance(balance)
    } catch (error) {
      console.error('获取积分余额失败:', error)
    }
  }

  const sendMessage = async () => {
    if (!inputText.trim()) return
    if (creditBalance <= 0) {
      Taro.showToast({ title: '积分不足，请充值', icon: 'none' })
      return
    }

    const userMessage = inputText.trim()
    setInputText('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const userId = Taro.getStorageSync('userId') || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
      const res = await Network.request({
        url: '/api/chat/message',
        method: 'POST',
        data: { userId, message: userMessage }
      })
      console.log('对话响应:', res.data)
      
      const data = res.data as { data?: { reply?: string; confirmData?: Record<string, unknown> }; reply?: string; confirmData?: Record<string, unknown> }
      const reply = data.data?.reply ?? data.reply ?? '服务暂时不可用'
      const confirmData = data.data?.confirmData ?? data.confirmData
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: reply,
        confirmData
      }])
      
      fetchCreditBalance(userId)
    } catch (error) {
      console.error('发送消息失败:', error)
      Taro.showToast({ title: '发送失败', icon: 'error' })
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '抱歉，服务暂时不可用，请稍后再试。'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = (actionId: string) => {
    const prompts: Record<string, string> = {
      hazard: '我想录入一条隐患',
      training: '我想录入一条培训记录',
      rectify: '我想记录一条隐患的整改情况',
      query: '我想查询台账',
      report: '我想生成一份安全报告',
      stats: '我想查看数据统计'
    }
    setInputText(prompts[actionId] || '')
    setTimeout(() => sendMessage(), 100)
  }

  const handleConfirm = () => {
    setInputText('确认录入')
    setTimeout(() => sendMessage(), 100)
  }

  const handleModify = () => {
    setInputText('我需要修改，')
    Taro.showToast({ title: '请输入修改内容', icon: 'none' })
  }

  const handleCancel = () => {
    setInputText('取消录入')
    setTimeout(() => sendMessage(), 100)
  }

  const startRecording = () => {
    const isWeapp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP
    if (!isWeapp) {
      Taro.showToast({ title: '语音功能仅在小程序中可用', icon: 'none' })
      return
    }
    
    setIsRecording(true)
    const recorderManager = Taro.getRecorderManager()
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
      {/* 顶部导航栏 - 固定高度 */}
      <View className="bg-[#1E3A5F] px-4 py-3 flex items-center justify-between" style={{ height: '52px' }}>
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

      {/* 消息列表区域 - 使用 style 设置高度，确保滚动正常 */}
      <ScrollView
        scrollY
        style={{ flex: 1, paddingLeft: '16px', paddingRight: '16px', paddingTop: '8px', paddingBottom: '8px' }}
        scrollWithAnimation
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
        
        {/* 底部留白，确保最后一条消息能完整显示 */}
        <View style={{ height: '20px' }} />
      </ScrollView>

      {/* 底部区域 - 使用 flex，不用 fixed */}
      <View style={{
        backgroundColor: '#fff',
        borderTop: '1px solid #E5E5E5',
        paddingBottom: 'env(safe-area-inset-bottom)'
      }}
      >
        {/* 快捷操作按钮 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          padding: '10px 4px',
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
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: action.color + '15'
                }}
              >
                <Shield size={18} color={action.color} />
              </View>
              <Text
                style={{
                  fontSize: '12px',
                  color: '#555',
                  marginTop: '3px',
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
          padding: '10px 12px'
        }}
        >
          {/* 语音按钮 */}
          <View
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isRecording ? '#EF4444' : '#F5F5F5',
              marginRight: '8px'
            }}
            onClick={isRecording ? stopRecording : startRecording}
          >
            {isRecording ? <MicOff size={20} color="#fff" /> : <Mic size={20} color="#666" />}
          </View>

          {/* 输入框 */}
          <View style={{
            flex: 1,
            backgroundColor: '#F5F5F5',
            borderRadius: '21px',
            padding: '8px 16px'
          }}
          >
            <Input
              style={{ width: '100%', fontSize: '15px', backgroundColor: 'transparent' }}
              placeholder="输入消息或点击上方快捷操作..."
              value={inputText}
              onInput={(e) => setInputText(e.detail.value)}
            />
          </View>

          {/* 发送按钮 */}
          <View
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: '#1E3A5F',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: '8px'
            }}
            onClick={sendMessage}
          >
            <MessageCircle size={20} color="#fff" />
          </View>
        </View>

        {/* 底部功能栏 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          alignItems: 'center',
          padding: '8px 16px',
          backgroundColor: '#FAFAFA',
          borderTop: '1px solid #E5E5E5'
        }}
        >
          <View
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            onClick={goToBatchImport}
          >
            <Upload size={18} color="#666" />
            <Text style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>批量录入</Text>
          </View>
          <View
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            onClick={goToKnowledge}
          >
            <BookOpen size={18} color="#666" />
            <Text style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>知识库</Text>
          </View>
          <View
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            onClick={goToCredits}
          >
            <Gift size={18} color="#F97316" />
            <Text style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>积分</Text>
          </View>
          <View
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            onClick={goToSettings}
          >
            <Settings size={18} color="#666" />
            <Text style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>设置</Text>
          </View>
        </View>
      </View>
    </View>
  )
}