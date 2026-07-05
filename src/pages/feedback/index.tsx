import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Network } from '@/network'

export default function FeedbackPage() {
  const [feedbackType, setFeedbackType] = useState<'complaint' | 'suggestion'>('suggestion')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!content.trim()) {
      Taro.showToast({ title: '请输入反馈内容', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      const userId = Taro.getStorageSync('userId')
      const res = await Network.request({
        url: '/api/feedback',
        method: 'POST',
        data: {
          userId,
          type: feedbackType,
          content: content.trim()
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '提交成功', icon: 'success' })
        setContent('')
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '提交失败', icon: 'none' })
      }
    } catch (error) {
      console.error('提交反馈失败:', error)
      Taro.showToast({ title: '提交失败，请稍后再试', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <Text className="text-white text-lg font-bold">投诉或建议</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 类型选择 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">反馈类型</Text>
            <View className="flex flex-row gap-3">
              <Button
                className={`flex-1 ${feedbackType === 'suggestion' ? 'bg-[#1E3A5F]' : 'bg-gray-200'}`}
                onClick={() => setFeedbackType('suggestion')}
              >
                <Text className={feedbackType === 'suggestion' ? 'text-white' : 'text-gray-600'}>建议</Text>
              </Button>
              <Button
                className={`flex-1 ${feedbackType === 'complaint' ? 'bg-[#EF4444]' : 'bg-gray-200'}`}
                onClick={() => setFeedbackType('complaint')}
              >
                <Text className={feedbackType === 'complaint' ? 'text-white' : 'text-gray-600'}>投诉</Text>
              </Button>
            </View>
          </CardContent>
        </Card>

        {/* 内容输入 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">反馈内容</Text>
            <View className="bg-gray-50 rounded-xl p-3">
              <Textarea
                style={{ width: '100%', minHeight: '150px', backgroundColor: 'transparent' }}
                placeholder="请详细描述您的投诉或建议..."
                maxlength={500}
                value={content}
                onInput={(e) => setContent(e.detail.value)}
              />
            </View>
            <Text className="block text-xs text-gray-400 mt-2 text-right">{content.length}/500</Text>
          </CardContent>
        </Card>

        {/* 提示信息 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-xs text-gray-500">
              您的反馈将直接提交给管理员，我们会认真对待每一条建议和投诉。
            </Text>
          </CardContent>
        </Card>

        {/* 提交按钮 */}
        <Button
          className="w-full bg-[#1E3A5F] text-white"
          onClick={handleSubmit}
          disabled={submitting}
        >
          <Text className="text-white">{submitting ? '提交中...' : '提交反馈'}</Text>
        </Button>
      </View>
    </View>
  )
}