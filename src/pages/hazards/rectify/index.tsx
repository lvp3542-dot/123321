import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { TriangleAlert } from 'lucide-react-taro'
import { Network } from '@/network'

interface Rectification {
  id: number
  hazard_id: number
  measure: string
  progress: number
  status: string
  created_at: string
}

interface Hazard {
  id: number
  type: string
  level: string
  location: string
  description: string
  status: string
}

export default function RectifyPage() {
  const [hazard, setHazard] = useState<Hazard | null>(null)
  const [rectifications, setRectifications] = useState<Rectification[]>([])
  const [loading, setLoading] = useState(true)
  const [newMeasure, setNewMeasure] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const userId = Taro.getStorageSync('userId') || ''
  const hazardId = Taro.getCurrentInstance().router?.params?.id

  useEffect(() => {
    if (!userId) {
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }
    loadData()
  }, [userId, hazardId])

  const loadData = async () => {
    setLoading(true)
    try {
      // 加载隐患详情
      const hazardRes = await Network.request({
        url: `/api/hazards/${hazardId}`,
        method: 'GET'
      })
      console.log('Hazard response:', hazardRes.data)
      setHazard(hazardRes.data.data)

      // 加载整改记录
      const rectRes = await Network.request({
        url: `/api/rectifications`,
        method: 'GET',
        data: { hazard_id: hazardId }
      })
      console.log('Rectifications response:', rectRes.data)
      setRectifications(rectRes.data.data || [])
    } catch (error) {
      console.error('Load data error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!newMeasure.trim()) {
      Taro.showToast({ title: '请输入整改措施', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      await Network.request({
        url: '/api/rectifications',
        method: 'POST',
        data: {
          hazard_id: Number(hazardId),
          user_id: userId,
          measure: newMeasure.trim(),
          progress: 0
        }
      })
      Taro.showToast({ title: '提交成功', icon: 'success' })
      setNewMeasure('')
      loadData()
    } catch (error) {
      console.error('Submit error:', error)
      Taro.showToast({ title: '提交失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleComplete = async () => {
    try {
      await Network.request({
        url: `/api/rectifications/hazard/${hazardId}/complete`,
        method: 'POST'
      })
      Taro.showToast({ title: '整改完成', icon: 'success' })
      loadData()
    } catch (error) {
      console.error('Complete error:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const getLevelBadge = (level: string) => {
    switch (level) {
      case 'high':
        return <Badge variant="destructive"><Text>高风险</Text></Badge>
      case 'medium':
        return <Badge variant="default"><Text>中风险</Text></Badge>
      case 'low':
        return <Badge variant="outline"><Text>低风险</Text></Badge>
      default:
        return <Badge><Text>{level}</Text></Badge>
    }
  }

  if (loading) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">加载中...</Text>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 隐患信息 */}
      <Card className="m-4">
        <CardContent className="py-4">
          <View className="flex flex-row items-center mb-3">
            <TriangleAlert size={20} color="#1E3A5F" className="mr-2" />
            <Text className="block text-lg font-semibold text-[#1E3A5F]">隐患信息</Text>
          </View>
          {hazard && (
            <View className="flex flex-col gap-2">
              <View className="flex flex-row justify-between items-center">
                <Text className="block text-gray-800">{hazard.type}</Text>
                {getLevelBadge(hazard.level)}
              </View>
              <Text className="block text-gray-600 text-sm">地点：{hazard.location}</Text>
              <Text className="block text-gray-500 text-sm">{hazard.description}</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 整改记录 */}
      <Card className="mx-4 mb-4">
        <CardContent className="py-4">
          <Text className="block text-lg font-semibold text-[#1E3A5F] mb-3">整改记录</Text>
          {rectifications.length === 0 ? (
            <View className="flex items-center justify-center py-8">
              <Text className="block text-gray-400">暂无整改记录</Text>
            </View>
          ) : (
            <View className="flex flex-col gap-3">
              {rectifications.map((rect) => (
                <Card key={rect.id}>
                  <CardContent className="py-3">
                    <View className="flex flex-col gap-2">
                      <Text className="block text-gray-800 text-sm">{rect.measure}</Text>
                      <Progress value={rect.progress} className="h-2" />
                      <View className="flex flex-row justify-between items-center">
                        <Text className="block text-gray-500 text-xs">进度：{rect.progress}%</Text>
                        <Badge variant={rect.status === 'completed' ? 'secondary' : 'default'}>
                          <Text>{rect.status === 'completed' ? '已完成' : '进行中'}</Text>
                        </Badge>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 新增整改 */}
      {hazard?.status !== 'completed' && (
        <Card className="mx-4 mb-4">
          <CardContent className="py-4">
            <Text className="block text-lg font-semibold text-[#1E3A5F] mb-3">新增整改措施</Text>
            <Textarea
              className="bg-gray-50 rounded-lg p-3 w-full"
              placeholder="请输入整改措施..."
              value={newMeasure}
              onInput={(e) => setNewMeasure(e.detail.value)}
            />
            <View className="flex flex-row gap-3 mt-3">
              <Button
                className="flex-1 bg-[#1E3A5F] text-white"
                disabled={submitting}
                onClick={handleSubmit}
              >
                <Text>{submitting ? '提交中...' : '提交整改'}</Text>
              </Button>
              {rectifications.length > 0 && (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={handleComplete}
                >
                  <Text>完成整改</Text>
                </Button>
              )}
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}