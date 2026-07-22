import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Calendar, Users, Clock, FileText } from 'lucide-react-taro'
import { Network } from '@/network'

export default function AddTraining() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [participants, setParticipants] = useState('')
  const [duration, setDuration] = useState('')
  const [trainingDate, setTrainingDate] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!title || !content || !participants || !duration || !trainingDate) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const userInfo = Taro.getStorageSync('userInfo')
      const res = await Network.request({
        url: '/api/trainings',
        method: 'POST',
        data: {
          title,
          content,
          participants: Number(participants),
          duration: Number(duration),
          training_date: trainingDate,
          user_id: userInfo?.id
        }
      })
      console.log('Add training response:', res.data)

      if (res.data?.code === 200) {
        Taro.showToast({ title: '录入成功', icon: 'success' })
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '录入失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Add training failed:', err)
      Taro.showToast({ title: '录入失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      <View className="px-4 py-4">
        <Card>
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center">
                <Users size={18} color="#3B82F6" className="mr-2" />
                <Text>培训录入</Text>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-4">
              {/* 培训主题 */}
              <View className="flex flex-col gap-2">
                <Label>培训主题</Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="请输入培训主题"
                    value={title}
                    onInput={(e) => setTitle(e.detail.value)}
                  />
                </View>
              </View>

              {/* 培训内容 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <FileText size={16} color="#666666" className="mr-1" />
                    <Text>培训内容</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg p-3">
                  <Textarea
                    style={{ width: '100%', minHeight: '100px', backgroundColor: 'transparent' }}
                    placeholder="请详细描述培训内容..."
                    value={content}
                    onInput={(e) => setContent(e.detail.value)}
                  />
                </View>
              </View>

              {/* 培训日期 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <Calendar size={16} color="#666666" className="mr-1" />
                    <Text>培训日期</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="请输入培训日期（如：2024-01-25）"
                    value={trainingDate}
                    onInput={(e) => setTrainingDate(e.detail.value)}
                  />
                </View>
              </View>

              {/* 参训人数 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <Users size={16} color="#666666" className="mr-1" />
                    <Text>参训人数</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    type="number"
                    placeholder="请输入参训人数"
                    value={participants}
                    onInput={(e) => setParticipants(e.detail.value)}
                  />
                </View>
              </View>

              {/* 培训时长 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <Clock size={16} color="#666666" className="mr-1" />
                    <Text>培训时长（分钟）</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    type="number"
                    placeholder="请输入培训时长"
                    value={duration}
                    onInput={(e) => setDuration(e.detail.value)}
                  />
                </View>
              </View>

              {/* 提交按钮 */}
              <Button
                className="w-full bg-[#3B82F6] text-white"
                disabled={loading}
                onClick={handleSubmit}
              >
                <Text>{loading ? '提交中...' : '提交培训记录'}</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      </View>
    </View>
  )
}