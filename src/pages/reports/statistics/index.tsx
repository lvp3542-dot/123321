import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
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
    monthlyTrend: { month: string; count: number }[]
  }
  trainings: {
    total: number
    participants: number
  }
}

export default function StatisticsPage() {
  const [stats, setStats] = useState<Statistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('本月')  // 本周/本月/本季度/自定义

  const userId = Taro.getStorageSync('userId') || ''

  useEffect(() => {
    if (!userId) {
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }
    loadStatistics()
  }, [userId, timeRange])

  const loadStatistics = async () => {
    setLoading(true)
    try {
      // 计算时间范围
      const now = new Date()
      let startDate = ''
      let endDate = now.toISOString().split('T')[0]
      
      if (timeRange === '本周') {
        const start = new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000)
        startDate = start.toISOString().split('T')[0]
      } else if (timeRange === '本月') {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
      } else if (timeRange === '本季度') {
        const quarter = Math.floor(now.getMonth() / 3)
        startDate = new Date(now.getFullYear(), quarter * 3, 1).toISOString().split('T')[0]
      } else {
        // 自定义（默认本月）
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
      }

      const res = await Network.request({
        url: '/api/reports/statistics',
        method: 'GET',
        data: { user_id: userId, start_date: startDate, end_date: endDate }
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
      {/* 时间筛选 */}
      <View className="flex flex-row gap-2 p-4 bg-white">
        {['本周', '本月', '本季度'].map(range => (
          <Button 
            key={range}
            size="sm"
            variant={timeRange === range ? 'default' : 'outline'}
            onClick={() => setTimeRange(range)}
          >
            <Text>{range}</Text>
          </Button>
        ))}
      </View>

      {/* 核心数字卡片 */}
      <View className="flex flex-row gap-3 mx-4 mt-4">
        <Card className="flex-1">
          <CardContent className="p-4 flex flex-col items-center">
            <TriangleAlert size={24} color="#f59e0b" />
            <Text className="block text-2xl font-bold mt-2">{stats.hazards.total}</Text>
            <Text className="block text-xs text-gray-500">隐患总数</Text>
          </CardContent>
        </Card>
        <Card className="flex-1">
          <CardContent className="p-4 flex flex-col items-center">
            <View className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
              <Text className="text-green-600 text-sm">✓</Text>
            </View>
            <Text className="block text-2xl font-bold mt-2">{stats.hazards.completed}</Text>
            <Text className="block text-xs text-gray-500">已整改</Text>
          </CardContent>
        </Card>
        <Card className="flex-1">
          <CardContent className="p-4 flex flex-col items-center">
            <View className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
              <Text className="text-red-600 text-sm">!</Text>
            </View>
            <Text className="block text-2xl font-bold mt-2">{stats.hazards.pending}</Text>
            <Text className="block text-xs text-gray-500">未整改</Text>
          </CardContent>
        </Card>
      </View>

      {/* 培训数据 */}
      <View className="flex flex-row gap-3 mx-4 mt-4">
        <Card className="flex-1">
          <CardContent className="p-4 flex flex-col items-center">
            <Users size={24} color="#3b82f6" />
            <Text className="block text-2xl font-bold mt-2">{stats.trainings.total}</Text>
            <Text className="block text-xs text-gray-500">培训次数</Text>
          </CardContent>
        </Card>
        <Card className="flex-1">
          <CardContent className="p-4 flex flex-col items-center">
            <Users size={24} color="#10b981" />
            <Text className="block text-2xl font-bold mt-2">{stats.trainings.participants}</Text>
            <Text className="block text-xs text-gray-500">参训人数</Text>
          </CardContent>
        </Card>
      </View>

      {/* 整改完成率 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <CardTitle>
            <Text>整改完成率</Text>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Progress value={completionRate} className="h-3" />
          <Text className="block text-gray-500 text-xs">{completionRate}%</Text>
        </CardContent>
      </Card>

      {/* 隐患类型分布 */}
      {Object.keys(stats.hazards.byType).length > 0 && (
        <Card className="mx-4 mt-4">
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center">
                <ChartBar size={20} color="#1E3A5F" className="mr-2" />
                <Text>隐患类型分布</Text>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {Object.entries(stats.hazards.byType)
              .sort((a, b) => b[1] - a[1])
              .map(([type, count]) => {
                const percent = stats.hazards.total > 0 ? Math.round((count / stats.hazards.total) * 100) : 0
                return (
                  <View key={type} className="flex flex-row justify-between items-center">
                    <Text className="block text-gray-600">{type}</Text>
                    <View className="flex flex-row items-center gap-2">
                      <Text className="text-gray-400 text-xs">{percent}%</Text>
                      <Badge variant="outline"><Text>{count}条</Text></Badge>
                    </View>
                  </View>
                )
              })}
          </CardContent>
        </Card>
      )}
    </View>
  )
}