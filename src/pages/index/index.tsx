import { useState, useEffect } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { Button } from '@/components/ui/button'
import {
  Shield, Mic, MicOff, Send, Copy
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
  const [scrollIntoView, setScrollIntoView] = useState('')


  useEffect(() => {
    const storedUserId = Taro.getStorageSync('userId')
    // 验证 userId 是否为有效的 UUID 格式
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (storedUserId && uuidRegex.test(storedUserId)) {
      setUserId(storedUserId)
      fetchBalance(storedUserId)
    } else if (storedUserId) {
      // userId 格式不正确，清除旧数据并跳转到登录页
      console.warn('userId 格式不正确，需要重新登录')
      Taro.removeStorageSync('userId')
      Taro.removeStorageSync('userInfo')
      Taro.showToast({ title: '请重新登录', icon: 'none', duration: 2000 })
      setTimeout(() => {
        Taro.redirectTo({ url: '/pages/login/index' })
      }, 2000)
    }
  }, [])

  // 自动滚动到底部
  const scrollToBottom = () => {
    // 使用 scroll-into-view 属性滚动到底部
    setScrollIntoView('msg-bottom')
  }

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
    // 滚动到最新消息
    setTimeout(() => scrollToBottom(), 50)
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
      // 收到AI回复后自动滚动到底部
      setTimeout(() => scrollToBottom(), 100)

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
      setTimeout(() => scrollToBottom(), 100)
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

  const renderMessage = (msg: any, index: number) => {
    if (msg.role === 'user') {
      return (
        <View key={index} className="flex justify-end mb-4">
          <View className="max-w-[80%] bg-[#1E3A5F] text-white rounded-2xl px-4 py-3">
            <Text className="block text-base">{msg.content}</Text>
          </View>
        </View>
      )
    }

    return (
      <View key={index} className="flex justify-start mb-4">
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

  return (
    <View style={{ height: '100%', backgroundColor: '#F5F5F5', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部导航栏 */}
      <View 
        style={{
          height: '52px',
          backgroundColor: '#1E3A5F',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px'
        }}
      >
        <View className="flex items-center">
          <View className="w-10 h-10 rounded-full bg-white flex items-center justify-center mr-2">
            <Shield size={24} color="#1E3A5F" />
          </View>
          <Text className="text-white text-lg font-bold">煤矿安全管理助手</Text>
        </View>
        <View className="flex items-center bg-white rounded-full px-3 py-1">
          <Text className="text-sm font-semibold">积分: {creditBalance}</Text>
        </View>
      </View>

      {/* 消息列表区域 - 添加 scroll-into-view 属性 */}
      <ScrollView
        scrollY
        scrollIntoView={scrollIntoView}
        style={{
          padding: '16px',
          flex: 1
        }}
        scrollWithAnimation
      >
        {messages.map((msg, index) => renderMessage(msg, index))}
        
        {loading && (
          <View className="flex justify-start mb-4">
            <View className="bg-white rounded-2xl px-4 py-3 shadow-sm">
              <Text className="text-gray-500">正在思考中...</Text>
            </View>
          </View>
        )}
        
        {/* 底部锚点元素 */}
        <View id="msg-bottom" style={{ height: '20px' }} />
      </ScrollView>

      {/* 底部区域 */}
      <View 
        style={{
          backgroundColor: '#fff',
          borderTop: '1px solid #E5E5E5'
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
      </View>
    </View>
  )
}