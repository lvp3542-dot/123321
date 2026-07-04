import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { TriangleAlert, Users, ChartBar } from 'lucide-react-taro'
import { Network } from '@/network'

interface Statistics {
  hazards: {
    total: number
    pending: number
    rectifying: number
    completed: number
    byLevel: { high: number; medium: number; low: number }
    byType: Record<string, number>
  }
  trainings: {
    total: number
    participants: number
    duration: number
  }
}

export default function StatisticsPage() {
  const [stats, setStats] = useState<Statistics | null>(null)
  const [loading, setLoading] = useState(true)

  const userId = Taro.getStorageSync('userId') || ''

  useEffect(() => {
    if (!userId) {
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }
    loadStatistics()
  }, [userId])

  const loadStatistics = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/reports/statistics',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('Statistics response:', res.data)
      setStats(res.data.data)
    } catch (error) {
      console.error('Load statistics error:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (!stats) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">暂无统计数据</Text>
      </View>
    )
  }

  const completionRate = stats.hazards.total > 0 
    ? Math.round((stats.hazards.completed / stats.hazards.total) * 100) 
    : 0

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 隐患统计 */}
      <Card className="m-4">
        <CardHeader>
          <CardTitle>
            <View className="flex flex-row items-center">
              <TriangleAlert size={20} color="#1E3A5F" className="mr-2" />
              <Text>隐患统计</Text>
            </View>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* 总数 */}
          <View className="flex flex-row justify-between items-center">
            <Text className="block text-gray-600">隐患总数</Text>
            <Text className="block text-2xl font-bold text-[#1E3A5F]">{stats.hazards.total}</Text>
          </View>

          {/* 状态分布 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">状态分布</Text>
            <View className="flex flex-row gap-2">
              <Badge variant="destructive"><Text>待处理 {stats.hazards.pending}</Text></Badge>
              <Badge variant="default"><Text>整改中 {stats.hazards.rectifying}</Text></Badge>
              <Badge variant="secondary"><Text>已完成 {stats.hazards.completed}</Text></Badge>
            </View>
          </View>

          {/* 完成率 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">整改完成率</Text>
            <Progress value={completionRate} className="h-3" />
            <Text className="block text-gray-500 text-xs">{completionRate}%</Text>
          </View>

          {/* 等级分布 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">等级分布</Text>
            <View className="flex flex-row gap-2">
              <Badge variant="destructive"><Text>高风险 {stats.hazards.byLevel.high}</Text></Badge>
              <Badge variant="default"><Text>中风险 {stats.hazards.byLevel.medium}</Text></Badge>
              <Badge variant="outline"><Text>低风险 {stats.hazards.byLevel.low}</Text></Badge>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 培训统计 */}
      <Card className="mx-4 mb-4">
        <CardHeader>
          <CardTitle>
            <View className="flex flex-row items-center">
              <Users size={20} color="#1E3A5F" className="mr-2" />
              <Text>培训统计</Text>
            </View>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <View className="flex flex-row justify-between items-center">
            <Text className="block text-gray-600">培训次数</Text>
            <Text className="block text-xl font-bold text-[#1E3A5F]">{stats.trainings.total}</Text>
          </View>
          <View className="flex flex-row justify-between items-center">
            <Text className="block text-gray-600">参与人数</Text>
            <Text className="block text-xl font-bold text-[#1E3A5F]">{stats.trainings.participants}</Text>
          </View>
          <View className="flex flex-row justify-between items-center">
            <Text className="block text-gray-600">培训时长（小时）</Text>
            <Text className="block text-xl font-bold text-[#1E3A5F]">{stats.trainings.duration}</Text>
          </View>
        </CardContent>
      </Card>

      {/* 隐患类型分布 */}
      {Object.keys(stats.hazards.byType).length > 0 && (
        <Card className="mx-4 mb-4">
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center">
                <ChartBar size={20} color="#1E3A5F" className="mr-2" />
                <Text>隐患类型分布</Text>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {Object.entries(stats.hazards.byType).map(([type, count]) => (
              <View key={type} className="flex flex-row justify-between items-center">
                <Text className="block text-gray-600">{type}</Text>
                <Badge variant="outline"><Text>{count} 次</Text></Badge>
              </View>
            ))}
          </CardContent>
        </Card>
      )}
    </View>
  )
}