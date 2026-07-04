import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, Calendar, MapPin, ChevronRight, FileText, Users } from 'lucide-react-taro'
import { Network } from '@/network'

// 隐患类型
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

// 培训类型
interface Training {
  id: number
  title: string
  content: string
  participants: number
  duration: number
  training_date: string
  effect_score: number
}

export default function Records() {
  const [activeTab, setActiveTab] = useState('hazards')
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [trainings, setTrainings] = useState<Training[]>([])
  const [searchKeyword, setSearchKeyword] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchData()
  }, [activeTab])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (activeTab === 'hazards') {
        const res = await Network.request({
          url: '/api/hazards',
          method: 'GET'
        })
        console.log('Hazards response:', res.data)
        if (res.data?.code === 200 && res.data?.data) {
          setHazards(res.data.data)
        }
      } else {
        const res = await Network.request({
          url: '/api/trainings',
          method: 'GET'
        })
        console.log('Trainings response:', res.data)
        if (res.data?.code === 200 && res.data?.data) {
          setTrainings(res.data.data)
        }
      }
    } catch (err) {
      console.error('Fetch data failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchKeyword) {
      fetchData()
      return
    }

    setLoading(true)
    try {
      if (activeTab === 'hazards') {
        const res = await Network.request({
          url: '/api/hazards/search',
          method: 'GET',
          data: { keyword: searchKeyword }
        })
        if (res.data?.code === 200 && res.data?.data) {
          setHazards(res.data.data)
        }
      } else {
        const res = await Network.request({
          url: '/api/trainings/search',
          method: 'GET',
          data: { keyword: searchKeyword }
        })
        if (res.data?.code === 200 && res.data?.data) {
          setTrainings(res.data.data)
        }
      }
    } catch (err) {
      console.error('Search failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDetail = (type: string, id: number) => {
    if (type === 'hazard') {
      Taro.navigateTo({ url: `/pages/hazards/detail/index?id=${id}` })
    } else {
      Taro.navigateTo({ url: `/pages/trainings/detail/index?id=${id}` })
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="destructive"><Text>待处理</Text></Badge>
      case 'rectifying':
        return <Badge variant="default"><Text>整改中</Text></Badge>
      case 'completed':
        return <Badge variant="secondary"><Text>已完成</Text></Badge>
      default:
        return <Badge><Text>{status}</Text></Badge>
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 搜索栏 */}
      <View className="bg-white px-4 py-3 border-b border-gray-200">
        <View className="flex flex-row items-center gap-2">
          <View className="flex-1 bg-gray-50 rounded-lg px-3 py-2">
            <Input
              className="w-full bg-transparent"
              placeholder="搜索隐患或培训记录..."
              value={searchKeyword}
              onInput={(e) => setSearchKeyword(e.detail.value)}
            />
          </View>
          <Button size="sm" onClick={handleSearch}>
            <Search size={16} color="#ffffff" className="mr-1" />
            <Text className="text-white text-sm">搜索</Text>
          </Button>
        </View>
      </View>

      {/* Tab 切换 */}
      <View className="bg-white px-4 py-2">
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val)}>
          <TabsList className="w-full">
            <TabsTrigger value="hazards" className="flex-1">
              <Text>隐患台账</Text>
            </TabsTrigger>
            <TabsTrigger value="trainings" className="flex-1">
              <Text>培训台账</Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 数据列表 */}
      <View className="flex-1 overflow-auto px-4 py-3">
        {loading ? (
          <View className="flex items-center justify-center h-32">
            <Text className="block text-gray-500">加载中...</Text>
          </View>
        ) : activeTab === 'hazards' ? (
          hazards.length === 0 ? (
            <View className="flex flex-col items-center justify-center h-32">
              <FileText size={32} color="#999999" />
              <Text className="block text-gray-500 text-sm mt-2">暂无隐患记录</Text>
            </View>
          ) : (
            <View className="flex flex-col gap-3">
              {hazards.map((hazard) => (
                <Card key={hazard.id} onClick={() => handleDetail('hazard', hazard.id)}>
                  <CardContent className="py-3">
                    <View className="flex flex-row justify-between items-start">
                      <View className="flex flex-col gap-1 flex-1">
                        <View className="flex flex-row items-center gap-2">
                          {getLevelBadge(hazard.level)}
                          {getStatusBadge(hazard.status)}
                        </View>
                        <Text className="block text-gray-800 text-sm font-medium">{hazard.type}</Text>
                        <View className="flex flex-row items-center text-gray-500">
                          <MapPin size={14} color="#999999" className="mr-1" />
                          <Text className="text-xs">{hazard.location}</Text>
                        </View>
                        <View className="flex flex-row items-center text-gray-500">
                          <Calendar size={14} color="#999999" className="mr-1" />
                          <Text className="text-xs">{hazard.created_at?.substring(0, 10)}</Text>
                        </View>
                      </View>
                      <ChevronRight size={20} color="#999999" />
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>
          )
        ) : (
          trainings.length === 0 ? (
            <View className="flex flex-col items-center justify-center h-32">
              <Users size={32} color="#999999" />
              <Text className="block text-gray-500 text-sm mt-2">暂无培训记录</Text>
            </View>
          ) : (
            <View className="flex flex-col gap-3">
              {trainings.map((training) => (
                <Card key={training.id} onClick={() => handleDetail('training', training.id)}>
                  <CardContent className="py-3">
                    <View className="flex flex-row justify-between items-start">
                      <View className="flex flex-col gap-1 flex-1">
                        <Text className="block text-gray-800 text-sm font-medium">{training.title}</Text>
                        <View className="flex flex-row items-center text-gray-500">
                          <Calendar size={14} color="#999999" className="mr-1" />
                          <Text className="text-xs">{training.training_date}</Text>
                        </View>
                        <View className="flex flex-row items-center text-gray-500">
                          <Users size={14} color="#999999" className="mr-1" />
                          <Text className="text-xs">{training.participants} 人参与 · {training.duration} 分钟</Text>
                        </View>
                      </View>
                      <ChevronRight size={20} color="#999999" />
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>
          )
        )}
      </View>
    </View>
  )
}