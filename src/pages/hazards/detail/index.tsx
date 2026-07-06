import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MapPin, Calendar, FileText } from 'lucide-react-taro'
import { Network } from '@/network'

interface Hazard {
  id: number
  hazard_no: string      // 编号
  source: string         // 检查来源
  type: string           // 隐患类型
  level: string          // 隐患等级
  location: string       // 隐患位置
  description: string    // 隐患描述
  status: string         // 整改状态：待整改 / 已整改
  inspection_date: string // 检查时间
  created_at: string
}

export default function HazardDetail() {
  const [hazard, setHazard] = useState<Hazard | null>(null)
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
        setHazard(res.data.data.hazard || res.data.data)
      }
    } catch (err) {
      console.error('Fetch detail failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const getLevelBadge = (level: string) => {
    switch (level) {
      case '重大隐患':
        return <Badge variant="destructive"><Text>重大隐患</Text></Badge>
      case '一般隐患':
        return <Badge variant="default"><Text>一般隐患</Text></Badge>
      default:
        return <Badge><Text>{level}</Text></Badge>
    }
  }

  // 状态只显示两种：待整改 / 已整改
  const getStatusBadge = (status: string) => {
    if (status === '已整改' || status === 'completed') {
      return <Badge variant="secondary"><Text>已整改</Text></Badge>
    }
    return <Badge variant="destructive"><Text>待整改</Text></Badge>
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
                <View className="flex flex-row items-center gap-2">
                  <Text className="text-gray-600">{hazard.hazard_no}</Text>
                  {getStatusBadge(hazard.status)}
                </View>
                <View className="flex flex-row gap-2">
                  {getLevelBadge(hazard.level)}
                </View>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-3">
              {/* 隐患类型 */}
              <Text className="block text-gray-800 text-base font-medium">{hazard.type}</Text>
              
              {/* 检查来源 */}
              <View className="flex flex-row items-center text-gray-600">
                <Text>检查来源：{hazard.source || '未填写'}</Text>
              </View>

              {/* 检查时间 */}
              <View className="flex flex-row items-center text-gray-600">
                <Calendar size={16} color="#666666" className="mr-2" />
                <Text>检查时间：{hazard.inspection_date?.substring(0, 10) || '未填写'}</Text>
              </View>

              {/* 隐患位置 */}
              <View className="flex flex-row items-center text-gray-600">
                <MapPin size={16} color="#666666" className="mr-2" />
                <Text>发现地点：{hazard.location || '未知'}</Text>
              </View>

              {/* 隐患描述 */}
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

      {/* 说明：整改通过AI对话完成 */}
      <View className="px-4 py-2">
        <View className="bg-blue-50 rounded-lg p-3">
          <Text className="block text-blue-600 text-sm">提示：在首页对话中说&ldquo;整改了&rdquo;即可更新整改状态</Text>
        </View>
      </View>
    </View>
  )
}