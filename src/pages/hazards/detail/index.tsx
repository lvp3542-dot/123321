import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Calendar, FileText, CircleCheck } from 'lucide-react-taro'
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
  const [updating, setUpdating] = useState(false)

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

  // 完成整改 - 直接更新状态为已整改
  const handleCompleteRectification = async () => {
    if (!hazard || updating) return
    
    setUpdating(true)
    try {
      const res = await Network.request({
        url: `/api/hazards/${hazard.id}/rectify`,
        method: 'POST'
      })
      console.log('Rectify response:', res.data)
      if (res.data?.code === 200) {
        // 更新本地状态
        setHazard({ ...hazard, status: '已整改' })
        Taro.showToast({ title: '整改完成', icon: 'success' })
      } else {
        Taro.showToast({ title: '更新失败', icon: 'error' })
      }
    } catch (err) {
      console.error('Rectify failed:', err)
      Taro.showToast({ title: '更新失败', icon: 'error' })
    } finally {
      setUpdating(false)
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

  // 是否待整改
  const isPending = hazard && hazard.status !== '已整改' && hazard.status !== 'completed'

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
      <View className="px-4 py-4 flex-1">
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

      {/* 底部操作按钮 */}
      {isPending && (
        <View style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '16px', backgroundColor: '#fff', borderTop: '1px solid #e5e7eb' }}>
          <Button 
            className="w-full bg-green-600"
            onClick={handleCompleteRectification}
            disabled={updating}
          >
            <View className="flex flex-row items-center justify-center gap-2">
              <CircleCheck size={18} color="#fff" />
              <Text className="text-white font-medium">{updating ? '更新中...' : '完成整改'}</Text>
            </View>
          </Button>
        </View>
      )}
    </View>
  )
}