import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TriangleAlert, Plus, MapPin, Clock, ChevronRight } from 'lucide-react-taro'
import { Network } from '@/network'

// 隐患数据类型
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

export default function HazardsList() {
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('未整改')

  useEffect(() => {
    fetchHazards()
  }, [activeTab])

  const fetchHazards = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/hazards',
        method: 'GET',
        data: { status: activeTab }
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

  const handleAdd = () => {
    Taro.navigateTo({ url: '/pages/hazards/add/index' })
  }

  const handleDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/hazards/detail/index?id=${id}` })
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case '重大隐患':
      case 'high': return 'bg-red-100 text-red-600'
      case '一般隐患':
      case 'medium': return 'bg-orange-100 text-orange-600'
      case 'low': return 'bg-yellow-100 text-yellow-600'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  const getLevelText = (level: string) => {
    switch (level) {
      case '重大隐患':
      case 'high': return '重大隐患'
      case '一般隐患':
      case 'medium': return '一般隐患'
      case 'low': return '低风险'
      default: return level
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '未整改':
      case 'pending':
        return <Badge variant="destructive"><Text>未整改</Text></Badge>
      case '整改中':
      case 'rectifying':
        return <Badge variant="default"><Text>整改中</Text></Badge>
      case '已整改':
      case 'completed':
        return <Badge variant="secondary"><Text>已整改</Text></Badge>
      case 'verified':
        return <Badge variant="outline"><Text>已验证</Text></Badge>
      default:
        return <Badge><Text>{status}</Text></Badge>
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部操作栏 */}
      <View className="bg-white px-4 py-3 flex flex-row items-center justify-between border-b border-gray-200">
        <Text className="block text-base font-semibold">隐患管理</Text>
        <Button size="sm" onClick={handleAdd}>
          <View className="flex flex-row items-center">
            <Plus size={16} color="#ffffff" className="mr-1" />
            <Text className="text-white text-sm">新增</Text>
          </View>
        </Button>
      </View>

      {/* 状态筛选 */}
      <View className="bg-white px-4 py-2">
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val)}>
          <TabsList className="w-full">
            <TabsTrigger value="未整改" className="flex-1">
              <Text>未整改</Text>
            </TabsTrigger>
            <TabsTrigger value="整改中" className="flex-1">
              <Text>整改中</Text>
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
                      <View className="flex flex-row items-center gap-2">
                        <Badge className={getLevelColor(hazard.level)}>
                          <Text className="text-xs">{getLevelText(hazard.level)}</Text>
                        </Badge>
                        {getStatusBadge(hazard.status)}
                      </View>
                      <Text className="block text-gray-800 text-sm font-medium">{hazard.type}</Text>
                      <View className="flex flex-row items-center text-gray-500">
                        <MapPin size={14} color="#999999" className="mr-1" />
                        <Text className="text-xs">{hazard.location}</Text>
                      </View>
                      {hazard.deadline && (
                        <View className="flex flex-row items-center text-gray-500">
                          <Clock size={14} color="#999999" className="mr-1" />
                          <Text className="text-xs">截止: {hazard.deadline}</Text>
                        </View>
                      )}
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