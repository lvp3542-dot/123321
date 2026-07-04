import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MapPin, Calendar, FileText, Pen } from 'lucide-react-taro'
import { Network } from '@/network'

interface Hazard {
  id: number
  type: string
  level: string
  location: string
  description: string
  status: string
  deadline: string
  created_at: string
}

interface Rectification {
  id: number
  measure: string
  progress: number
  status: string
  created_at: string
}

export default function HazardDetail() {
  const [hazard, setHazard] = useState<Hazard | null>(null)
  const [rectifications, setRectifications] = useState<Rectification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = Taro.getCurrentInstance().router?.params?.id
    if (id) {
      fetchDetail(Number(id))
    }
  }, [])

  const fetchDetail = async (id: number) => {
    try {
      const res = await Network.request({
        url: `/api/hazards/${id}`,
        method: 'GET'
      })
      console.log('Hazard detail response:', res.data)
      if (res.data?.code === 200 && res.data?.data) {
        setHazard(res.data.data.hazard)
        setRectifications(res.data.data.rectifications || [])
      }
    } catch (err) {
      console.error('Fetch detail failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleRectify = () => {
    Taro.navigateTo({ url: `/pages/hazards/rectify/index?id=${hazard?.id}` })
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="destructive"><Text>待处理</Text></Badge>
      case 'rectifying':
        return <Badge variant="default"><Text>整改中</Text></Badge>
      case 'completed':
        return <Badge variant="secondary"><Text>已完成</Text></Badge>
      case 'verified':
        return <Badge variant="outline"><Text>已验证</Text></Badge>
      default:
        return <Badge><Text>{status}</Text></Badge>
    }
  }

  if (loading) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (!hazard) {
    return (
      <View className="flex items-center justify-center h-full">
        <Text className="block text-gray-500">未找到隐患信息</Text>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 基本信息 */}
      <View className="px-4 py-4">
        <Card>
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center justify-between">
                <Text>隐患详情</Text>
                <View className="flex flex-row gap-2">
                  {getLevelBadge(hazard.level)}
                  {getStatusBadge(hazard.status)}
                </View>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-3">
              <Text className="block text-gray-800 text-base font-medium">{hazard.type}</Text>
              
              <View className="flex flex-row items-center text-gray-600">
                <MapPin size={16} color="#666666" className="mr-2" />
                <Text>发现地点：{hazard.location}</Text>
              </View>

              <View className="flex flex-row items-center text-gray-600">
                <Calendar size={16} color="#666666" className="mr-2" />
                <Text>发现时间：{hazard.created_at?.substring(0, 10)}</Text>
              </View>

              {hazard.deadline && (
                <View className="flex flex-row items-center text-gray-600">
                  <Calendar size={16} color="#666666" className="mr-2" />
                  <Text>整改期限：{hazard.deadline}</Text>
                </View>
              )}

              <View className="bg-gray-50 rounded-lg p-3 mt-2">
                <View className="flex flex-row items-center mb-2">
                  <FileText size={16} color="#666666" className="mr-2" />
                  <Text className="text-gray-700 font-medium">隐患描述</Text>
                </View>
                <Text className="block text-gray-600 text-sm">{hazard.description}</Text>
              </View>
            </View>
          </CardContent>
        </Card>
      </View>

      {/* 整改记录 */}
      <View className="px-4 py-2">
        <Text className="block text-gray-700 text-sm font-semibold">整改记录</Text>
      </View>
      <View className="px-4 pb-4">
        {rectifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-4">
              <Text className="block text-gray-500 text-sm">暂无整改记录</Text>
            </CardContent>
          </Card>
        ) : (
          <View className="flex flex-col gap-2">
            {rectifications.map((rect) => (
              <Card key={rect.id}>
                <CardContent className="py-3">
                  <View className="flex flex-row justify-between items-start">
                    <View className="flex flex-col gap-1 flex-1">
                      <Text className="block text-gray-800 text-sm">{rect.measure}</Text>
                      <Text className="block text-gray-500 text-xs">进度：{rect.progress}%</Text>
                    </View>
                    <Badge variant={rect.status === 'completed' ? 'secondary' : 'default'}>
                      <Text>{rect.status === 'completed' ? '已完成' : '进行中'}</Text>
                    </Badge>
                  </View>
                </CardContent>
              </Card>
            ))}
          </View>
        )}
      </View>

      {/* 操作按钮 */}
      {hazard.status !== 'verified' && (
        <View className="px-4 py-4">
          <Button className="w-full bg-[#1E3A5F]" onClick={handleRectify}>
            <Pen size={18} color="#ffffff" className="mr-2" />
            <Text className="text-white">开始整改</Text>
          </Button>
        </View>
      )}
    </View>
  )
}