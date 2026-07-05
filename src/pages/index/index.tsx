import { useState, useEffect } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { Button } from '@/components/ui/button'
import {
  Shield, Mic, MicOff, Send, Copy, Gift,
  FileText, Upload, Settings
} from 'lucide-react-taro'
import { Network } from '@/network'

// 定义快捷操作
const QUICK_ACTIONS = [
  { id: 'hazard', label: '隐患录入', color: '#EF4444' },
  { id: 'training', label: '培训录入', color: '#3B82F6' },
  { id: 'rectify', label: '整改记录', color: '#10B981' },
  { id: 'query', label: '查询台账', color: '#8B5CF6' },
  { id: 'report', label: '生成报告', color: '#F59E0B' },
  { id: 'stats', label: '数据统计', color: '#6366F1' }
]

// 底部功能栏
const BOTTOM_ACTIONS = [
  { id: 'batch', label: '批量录入', icon: Upload },
  { id: 'knowledge', label: '知识库', icon: FileText },
  { id: 'credits', label: '积分', icon: Gift },
  { id: 'settings', label: '设置', icon: Settings }
]

export default function Index() {
  const [messages, setMessages] = useState<Array<{
    role: 'user' | 'assistant'
    content: string
    confirmData?: any
  }>>([
    {
      role: 'assistant',
      content: '您好！我是煤矿安全管理助手，请告诉我您需要做什么：\n\n• 录入隐患\n• 录入培训记录\n• 录入整改记录\n• 查询台账\n• 生成安全报告'
    }
  ])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [creditBalance, setCreditBalance] = useState(0)
  const [isRecording, setIsRecording] = useState(false)
  const [userId, setUserId] = useState('')

  useEffect(() => {
    const storedUserId = Taro.getStorageSync('userId')
    if (storedUserId) {
      setUserId(storedUserId)
      fetchBalance(storedUserId)
    }
  }, [])

  const fetchBalance = async (uid: string) => {
    try {
      const res = await Network.request({ url: `/api/credits/balance?userId=${uid}` })
      console.log('积分余额响应:', res.data)
      const balance = res.data?.data?.balance || res.data?.balance || 0
      setCreditBalance(balance)
    } catch (e) {
      console.error('获取积分失败:', e)
    }
  }

  const sendMessage = async () => {
    if (!inputText.trim() || loading) return

    const userMessage = inputText.trim()
    setInputText('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const res = await Network.request({
        url: '/api/chat/message',
        method: 'POST',
        data: { userId, message: userMessage }
      })
      console.log('对话响应:', res.data)

      const response = res.data
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.message || '抱歉，我暂时无法处理您的请求。',
        confirmData: response.confirmData
      }])

      // 更新积分余额
      if (response.balance) {
        setCreditBalance(response.balance)
      }
    } catch (e) {
      console.error('发送消息失败:', e)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '抱歉，服务暂时不可用，请稍后再试。'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = (actionId: string) => {
    const prompts = {
      hazard: '我想录入一条隐患记录',
      training: '我想录入一条培训记录',
      rectify: '我想录入一条整改记录',
      query: '我想查询台账数据',
      report: '请帮我生成安全报告',
      stats: '我想查看数据统计'
    }
    setInputText(prompts[actionId] || '')
    setTimeout(() => sendMessage(), 100)
  }

  const goToCredits = () => {
    Taro.navigateTo({ url: '/pages/credits/index' })
  }

  const handleConfirm = () => {
    setInputText('确认录入')
    setTimeout(() => sendMessage(), 100)
  }

  const handleModify = () => {
    setInputText('我需要修改')
    setTimeout(() => sendMessage(), 100)
  }

  const handleCancel = () => {
    setInputText('取消录入')
    setTimeout(() => sendMessage(), 100)
  }

  const copyToClipboard = (text: string) => {
    Taro.setClipboardData({ data: text }).then(() => {
      Taro.showToast({ title: '已复制', icon: 'success' })
    })
  }

  const startRecording = () => {
    setIsRecording(true)
    Taro.showToast({ title: '开始录音...', icon: 'none' })
  }

  const stopRecording = () => {
    setIsRecording(false)
    Taro.showToast({ title: '录音结束', icon: 'none' })
  }

  const renderMessage = (msg: any) => {
    if (msg.role === 'user') {
      return (
        <View className="flex justify-end mb-4">
          <View className="max-w-[80%] bg-[#1E3A5F] text-white rounded-2xl px-4 py-3">
            <Text className="block text-base">{msg.content}</Text>
          </View>
        </View>
      )
    }

    return (
      <View className="flex justify-start mb-4">
        <View className="max-w-[85%] bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100">
          <View className="flex items-center mb-2">
            <View className="w-8 h-8 rounded-full bg-[#1E3A5F] flex items-center justify-center mr-2">
              <Text className="text-white text-sm font-bold">AI</Text>
            </View>
            <Text className="text-sm text-gray-500">安全管理助手</Text>
          </View>
          
          <Text className="block text-base text-gray-800 leading-relaxed">{msg.content}</Text>
          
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

  // 底部区域总高度计算：快捷操作约55px + 输入区域约62px + 功能栏约44px = 约161px
  // 加上 TabBar 约50px = 约211px
  const BOTTOM_HEIGHT = '230px' // 底部固定区域高度 + TabBar

  return (
    <View style={{ height: '100vh', backgroundColor: '#F5F5F5', position: 'relative' }}>
      {/* 顶部导航栏 - 固定 */}
      <View 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '52px',
          backgroundColor: '#1E3A5F',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          zIndex: 100
        }}
      >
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

      {/* 消息列表区域 - 添加顶部和底部 padding 避免被固定元素遮挡 */}
      <ScrollView
        scrollY
        style={{
          marginTop: '52px', // 顶部导航栏高度
          marginBottom: BOTTOM_HEIGHT, // 底部固定区域高度
          padding: '16px',
          height: `calc(100vh - 52px - ${BOTTOM_HEIGHT})`
        }}
        scrollWithAnimation
      >
        {messages.map(msg => renderMessage(msg))}
        
        {loading && (
          <View className="flex justify-start mb-4">
            <View className="bg-white rounded-2xl px-4 py-3 shadow-sm">
              <Text className="text-gray-500">正在思考中...</Text>
            </View>
          </View>
        )}
        
        <View style={{ height: '20px' }} />
      </ScrollView>

      {/* 底部区域 - 固定在 TabBar 上方 */}
      <View 
        style={{
          position: 'fixed',
          bottom: '50px', // TabBar 高度
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          borderTop: '1px solid #E5E5E5',
          zIndex: 99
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

          {/* 输入框 - 使用 Input 组件 */}
            <Input
              className="flex-1 bg-[#F5F5F5] rounded-full border-none px-4 py-2"
              placeholder="输入消息或点击快捷操作..."
              value={inputText}
              onInput={e => setInputText(e.detail.value)}
              onConfirm={sendMessage}
            />

          <View
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#1E3A5F',
              marginLeft: '8px'
            }}
            onClick={sendMessage}
          >
            <Send size={20} color="#fff" />
          </View>
        </View>

        {/* 底部功能栏 */}
        <View style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          padding: '8px 16px',
          backgroundColor: '#FAFAFA'
        }}
        >
          {BOTTOM_ACTIONS.map(action => (
            <View
              key={action.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
              }}
              onClick={() => {
                if (action.id === 'batch') {
                  Taro.navigateTo({ url: '/pages/batch-import/index' })
                } else if (action.id === 'knowledge') {
                  Taro.navigateTo({ url: '/pages/knowledge/index' })
                } else if (action.id === 'credits') {
                  Taro.navigateTo({ url: '/pages/credits/index' })
                } else if (action.id === 'settings') {
                  Taro.navigateTo({ url: '/pages/settings/index' })
                }
              }}
            >
              <action.icon size={18} color="#666" />
              <Text style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>
                {action.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}