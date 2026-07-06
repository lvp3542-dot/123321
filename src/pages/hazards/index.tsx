import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TriangleAlert, MapPin, ChevronRight } from 'lucide-react-taro'
import { Network } from '@/network'

// 隐患数据类型 - 只保留必要字段
interface Hazard {
  id: number
  hazard_no: string      // 编号
  source: string         // 检查来源
  type: string           // 隐患类型（系统自动判断）
  level: string          // 隐患等级（系统自动判断）
  location: string       // 隐患位置（系统自动判断）
  description: string    // 隐患描述
  status: string         // 整改状态：待整改 / 已整改
  inspection_date: string // 检查时间
  created_at: string
}

export default function HazardsList() {
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('待整改')

  useEffect(() => {
    fetchHazards()
  }, [activeTab])

  const fetchHazards = async () => {
    setLoading(true)
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) {
        Taro.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      const res = await Network.request({
        url: '/api/hazards',
        method: 'GET',
        data: { userId, status: activeTab }
      })
      console.log('Hazards response:', res.data)
      if (res.data?.code === 200 && res.data?.data) {
        setHazards(res.data.data)
      }
    } catch (err) {
      console.error('Fetch hazards failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/hazards/detail/index?id=${id}` })
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case '重大隐患': return 'bg-red-100 text-red-600'
      case '一般隐患': return 'bg-orange-100 text-orange-600'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  // 状态只显示两种：待整改 / 已整改
  const getStatusBadge = (status: string) => {
    if (status === '已整改' || status === 'completed') {
      return <Badge variant="secondary"><Text>已整改</Text></Badge>
    }
    return <Badge variant="destructive"><Text>待整改</Text></Badge>
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部标题 */}
      <View className="bg-white px-4 py-3 flex flex-row items-center justify-between border-b border-gray-200">
        <Text className="block text-base font-semibold">隐患台账</Text>
      </View>

      {/* 状态筛选 - 只有两种状态 */}
      <View className="bg-white px-4 py-2">
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val)}>
          <TabsList className="w-full">
            <TabsTrigger value="待整改" className="flex-1">
              <Text>待整改</Text>
            </TabsTrigger>
            <TabsTrigger value="已整改" className="flex-1">
              <Text>已整改</Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 隐患列表 */}
      <View className="flex-1 overflow-auto px-4 py-3">
        {loading ? (
          <View className="flex items-center justify-center h-32">
            <Text className="block text-gray-500">加载中...</Text>
          </View>
        ) : hazards.length === 0 ? (
          <View className="flex flex-col items-center justify-center h-32">
            <TriangleAlert size={32} color="#999999" />
            <Text className="block text-gray-500 text-sm mt-2">暂无隐患记录</Text>
          </View>
        ) : (
          <View className="flex flex-col gap-3">
            {hazards.map((hazard) => (
              <Card key={hazard.id} onClick={() => handleDetail(hazard.id)}>
                <CardContent className="py-3">
                  <View className="flex flex-row justify-between items-start">
                    <View className="flex flex-col gap-1 flex-1">
                      {/* 编号和状态 */}
                      <View className="flex flex-row items-center gap-2">
                        <Text className="block text-gray-600 text-xs">{hazard.hazard_no}</Text>
                        {getStatusBadge(hazard.status)}
                      </View>
                      {/* 类型 + 等级 */}
                      <View className="flex flex-row items-center gap-2">
                        <Badge className={getLevelColor(hazard.level)}>
                          <Text className="text-xs">{hazard.level}</Text>
                        </Badge>
                        <Text className="block text-gray-800 text-sm">{hazard.type}</Text>
                      </View>
                      {/* 位置 */}
                      <View className="flex flex-row items-center text-gray-500">
                        <MapPin size={14} color="#999999" className="mr-1" />
                        <Text className="text-xs">{hazard.location || '未知位置'}</Text>
                      </View>
                      {/* 来源 + 时间 */}
                      <View className="flex flex-row items-center text-gray-500 mt-1">
                        <Text className="text-xs">{hazard.source} | {hazard.inspection_date?.substring(0, 10) || hazard.created_at?.substring(0, 10)}</Text>
                      </View>
                    </View>
                    <ChevronRight size={20} color="#999999" />
                  </View>
                </CardContent>
              </Card>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}