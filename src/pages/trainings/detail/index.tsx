import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Calendar, Clock, Award } from 'lucide-react-taro'
import { Network } from '@/network'

interface Training {
  id: number
  title: string
  type: string
  participants: number
  duration: number
  content: string
  effect_score: number
  training_date: string
}

export default function TrainingDetailPage() {
  const [training, setTraining] = useState<Training | null>(null)
  const [loading, setLoading] = useState(true)

  const userId = Taro.getStorageSync('userId') || ''
  const trainingId = Taro.getCurrentInstance().router?.params?.id

  useEffect(() => {
    if (!userId) {
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }
    loadTraining()
  }, [userId, trainingId])

  const loadTraining = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: `/api/trainings/${trainingId}`,
        method: 'GET'
      })
      console.log('Training response:', res.data)
      setTraining(res.data.data)
    } catch (error) {
      console.error('Load training error:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'safety':
        return <Badge variant="destructive"><Text>安全培训</Text></Badge>
      case 'skill':
        return <Badge variant="default"><Text>技能培训</Text></Badge>
      case 'awareness':
        return <Badge variant="outline"><Text>意识培训</Text></Badge>
      default:
        return <Badge><Text>{type}</Text></Badge>
    }
  }

  if (loading) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (!training) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">未找到培训信息</Text>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 基本信息 */}
      <Card className="m-4">
        <CardContent className="py-4">
          <View className="flex flex-row justify-between items-start mb-4">
            <Text className="block text-xl font-semibold text-[#1E3A5F]">{training.title}</Text>
            {getTypeBadge(training.type)}
          </View>
          
          <View className="flex flex-col gap-3">
            <View className="flex flex-row items-center">
              <Calendar size={18} color="#666666" className="mr-2" />
              <Text className="block text-gray-600">培训日期：{training.training_date}</Text>
            </View>
            
            <View className="flex flex-row items-center">
              <Users size={18} color="#666666" className="mr-2" />
              <Text className="block text-gray-600">参与人数：{training.participants} 人</Text>
            </View>
            
            <View className="flex flex-row items-center">
              <Clock size={18} color="#666666" className="mr-2" />
              <Text className="block text-gray-600">培训时长：{training.duration} 小时</Text>
            </View>
            
            <View className="flex flex-row items-center">
              <Award size={18} color="#666666" className="mr-2" />
              <Text className="block text-gray-600">效果评分：{training.effect_score}/10</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 培训内容 */}
      <Card className="mx-4 mb-4">
        <CardContent className="py-4">
          <Text className="block text-lg font-semibold text-[#1E3A5F] mb-3">培训内容</Text>
          <Text className="block text-gray-700 text-sm leading-relaxed">{training.content}</Text>
        </CardContent>
      </Card>
    </View>
  )
}