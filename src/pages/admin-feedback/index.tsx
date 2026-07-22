import { View, Text } from '@tarojs/components'
import { Textarea } from '@/components/ui/textarea'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface FeedbackItem {
  id: number
  user_id: string
  type: string
  content: string
  status: string
  reply?: string
  created_at: string
}

export default function AdminFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [replyContent, setReplyContent] = useState('')
  const [replyingId, setReplyingId] = useState<number | null>(null)

  useEffect(() => {
    loadFeedbacks()
  }, [])

  const loadFeedbacks = async () => {
    setLoading(true)
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: `/api/feedback/all?userId=${userId}&page=1&limit=50`,
        method: 'GET'
      })
      
      if (res.data?.code === 200) {
        setFeedbacks(res.data.data?.list || [])
      } else {
        Taro.showToast({ title: res.data?.msg || '加载失败', icon: 'none' })
      }
    } catch (error) {
      console.error('加载反馈失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleFeedback = async (feedbackId: number, status: string) => {
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: '/api/feedback/handle',
        method: 'POST',
        data: {
          userId,
          feedbackId,
          status,
          reply: status === 'handled' ? replyContent : undefined
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '处理成功', icon: 'success' })
        setReplyingId(null)
        setReplyContent('')
        loadFeedbacks()
      } else {
        Taro.showToast({ title: res.data?.msg || '处理失败', icon: 'none' })
      }
    } catch (error) {
      console.error('处理反馈失败:', error)
      Taro.showToast({ title: '处理失败', icon: 'none' })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-700">待处理</Badge>
      case 'handled':
        return <Badge className="bg-green-100 text-green-700">已处理</Badge>
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700">已驳回</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <Text className="text-white text-lg font-bold">用户反馈管理</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {loading ? (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm text-gray-500 text-center">加载中...</Text>
            </CardContent>
          </Card>
        ) : feedbacks.length === 0 ? (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm text-gray-500 text-center">暂无用户反馈</Text>
            </CardContent>
          </Card>
        ) : (
          feedbacks.map((item) => (
            <Card key={item.id} className="mb-4">
              <CardContent className="p-4">
                <View className="flex flex-row items-start justify-between mb-2">
                  <View className="flex flex-row items-center gap-2">
                    <Badge className={item.type === 'complaint' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}>
                      {item.type === 'complaint' ? '投诉' : '建议'}
                    </Badge>
                    {getStatusBadge(item.status)}
                  </View>
                  <Text className="text-xs text-gray-400">{item.created_at?.split('T')[0]}</Text>
                </View>
                
                <Text className="block text-sm text-gray-800 mb-2">{item.content}</Text>
                
                {item.reply && (
                  <View className="bg-green-50 rounded-lg p-2 mt-2">
                    <Text className="block text-xs text-green-600">管理员回复：</Text>
                    <Text className="block text-sm text-green-800">{item.reply}</Text>
                  </View>
                )}

                {item.status === 'pending' && (
                  <View className="flex flex-col gap-2 mt-3">
                    {replyingId === item.id ? (
                      <View className="bg-gray-50 rounded-xl p-2">
                        <Textarea
                          style={{ width: '100%', minHeight: '80px', backgroundColor: 'transparent' }}
                          placeholder="输入回复内容..."
                          value={replyContent}
                          onInput={(e) => setReplyContent(e.detail.value)}
                        />
                        <View className="flex flex-row gap-2 mt-2">
                          <Button size="sm" className="bg-[#10B981]" onClick={() => handleFeedback(item.id, 'handled')}>
                            <Text className="text-white text-xs">提交回复</Text>
                          </Button>
                          <Button size="sm" className="bg-gray-300" onClick={() => { setReplyingId(null); setReplyContent(''); }}>
                            <Text className="text-gray-600 text-xs">取消</Text>
                          </Button>
                        </View>
                      </View>
                    ) : (
                      <View className="flex flex-row gap-2">
                        <Button size="sm" className="bg-[#1E3A5F]" onClick={() => setReplyingId(item.id)}>
                          <Text className="text-white text-xs">回复</Text>
                        </Button>
                        <Button size="sm" className="bg-[#EF4444]" onClick={() => handleFeedback(item.id, 'rejected')}>
                          <Text className="text-white text-xs">驳回</Text>
                        </Button>
                      </View>
                    )}
                  </View>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </View>
    </View>
  )
}