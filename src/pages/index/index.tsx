import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { TriangleAlert, Shield, Calendar, FileText, TrendingUp, Users } from 'lucide-react-taro'
import { Network } from '@/network'

// 概览数据类型
interface OverviewData {
  totalHazards: number
  pendingHazards: number
  rectifyingHazards: number
  completedHazards: number
  totalTrainings: number
  totalReports: number
}

// 用户信息
interface UserInfo {
  id: string
  username: string
  role: string
}

export default function Index() {
  const [overview, setOverview] = useState<OverviewData>({
    totalHazards: 0,
    pendingHazards: 0,
    rectifyingHazards: 0,
    completedHazards: 0,
    totalTrainings: 0,
    totalReports: 0
  })
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkLogin()
    fetchOverview()
  }, [])

  const checkLogin = () => {
    const user = Taro.getStorageSync('userInfo')
    if (!user) {
      Taro.redirectTo({ url: '/pages/login/index' })
    } else {
      setUserInfo(user)
    }
  }

  const fetchOverview = async () => {
    try {
      const res = await Network.request({
        url: '/api/overview',
        method: 'GET'
      })
      console.log('Overview response:', res.data)
      if (res.data?.code === 200 && res.data?.data) {
        setOverview(res.data.data)
      }
    } catch (err) {
      console.error('Fetch overview failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleNavigate = (url: string) => {
    Taro.navigateTo({ url })
  }

  const handleLogout = () => {
    Taro.removeStorageSync('userInfo')
    Taro.removeStorageSync('token')
    Taro.redirectTo({ url: '/pages/login/index' })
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
      {/* 顶部用户信息 */}
      <View className="bg-[#1E3A5F] px-4 py-3">
        <View className="flex flex-row items-center justify-between">
          <View className="flex flex-row items-center">
            <Users size={24} color="#ffffff" className="mr-2" />
            <Text className="block text-white text-base">{userInfo?.username || '用户'}</Text>
            <Badge variant="outline" className="ml-2">
              <Text className="text-xs">{userInfo?.role === 'admin' ? '管理员' : '安全员'}</Text>
            </Badge>
          </View>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <Text className="text-white text-sm">退出</Text>
          </Button>
        </View>
      </View>

      {/* 概览数据 */}
      <View className="px-4 py-3">
        <Card>
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center">
                <TrendingUp size={18} color="#1E3A5F" className="mr-2" />
                <Text className="block text-base">安全概览</Text>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="grid grid-cols-2 gap-3">
              <View className="bg-orange-50 rounded-lg p-3">
                <Text className="block text-orange-600 text-2xl font-bold">{overview.pendingHazards}</Text>
                <Text className="block text-gray-600 text-sm">待处理隐患</Text>
              </View>
              <View className="bg-blue-50 rounded-lg p-3">
                <Text className="block text-blue-600 text-2xl font-bold">{overview.rectifyingHazards}</Text>
                <Text className="block text-gray-600 text-sm">整改中</Text>
              </View>
              <View className="bg-green-50 rounded-lg p-3">
                <Text className="block text-green-600 text-2xl font-bold">{overview.completedHazards}</Text>
                <Text className="block text-gray-600 text-sm">已完成整改</Text>
              </View>
              <View className="bg-purple-50 rounded-lg p-3">
                <Text className="block text-purple-600 text-2xl font-bold">{overview.totalTrainings}</Text>
                <Text className="block text-gray-600 text-sm">培训记录</Text>
              </View>
            </View>
          </CardContent>
        </Card>
      </View>

      {/* 快捷操作 */}
      <View className="px-4 py-3">
        <Text className="block text-gray-700 text-base font-semibold mb-3">快捷操作</Text>
        <View className="grid grid-cols-2 gap-3">
          <Card className="bg-white" onClick={() => handleNavigate('/pages/hazards/add/index')}>
            <CardContent className="flex flex-col items-center py-4">
              <TriangleAlert size={32} color="#F97316" />
              <Text className="block text-gray-700 text-sm mt-2">记录隐患</Text>
            </CardContent>
          </Card>
          <Card className="bg-white" onClick={() => handleNavigate('/pages/trainings/add/index')}>
            <CardContent className="flex flex-col items-center py-4">
              <Calendar size={32} color="#3B82F6" />
              <Text className="block text-gray-700 text-sm mt-2">记录培训</Text>
            </CardContent>
          </Card>
          <Card className="bg-white" onClick={() => handleNavigate('/pages/hazards/rectify/index')}>
            <CardContent className="flex flex-col items-center py-4">
              <Shield size={32} color="#10B981" />
              <Text className="block text-gray-700 text-sm mt-2">隐患整改</Text>
            </CardContent>
          </Card>
          <Card className="bg-white" onClick={() => handleNavigate('/pages/reports/generate/index')}>
            <CardContent className="flex flex-col items-center py-4">
              <FileText size={32} color="#8B5CF6" />
              <Text className="block text-gray-700 text-sm mt-2">生成报告</Text>
            </CardContent>
          </Card>
        </View>
      </View>

      {/* 最近隐患提醒 */}
      {overview.pendingHazards > 0 && (
        <View className="px-4 py-3">
          <Card className="bg-orange-50 border border-orange-200">
            <CardContent className="flex flex-row items-center py-3">
              <TriangleAlert size={20} color="#F97316" className="mr-2" />
              <Text className="block text-orange-700 text-sm">
                当前有 {overview.pendingHazards} 条隐患待处理，请及时整改
              </Text>
            </CardContent>
          </Card>
        </View>
      )}
    </View>
  )
}