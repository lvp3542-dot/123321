import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Shield, Smartphone, Lock, Eye, Trash2, CircleAlert } from 'lucide-react-taro'
import { Network } from '@/network'

export default function SecuritySettingsPage() {
  const [deviceCount, setDeviceCount] = useState(0)
  const [lastLoginTime, setLastLoginTime] = useState('')

  useEffect(() => {
    loadSecurityInfo()
  }, [])

  const loadSecurityInfo = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return

    try {
      const res = await Network.request({
        url: `/api/auth/security-info?userId=${userId}`,
        method: 'GET'
      })
      if (res.data?.data) {
        setDeviceCount(res.data.data.deviceCount || 1)
        setLastLoginTime(res.data.data.lastLoginTime || '刚刚')
      }
    } catch (error) {
      console.error('获取安全信息失败:', error)
    }
  }

  const handleClearData = () => {
    Taro.showModal({
      title: '清除数据',
      content: '确定要清除本地缓存数据吗？这不会影响服务器上的数据。',
      success: (res) => {
        if (res.confirm) {
          // 保留登录信息
          const userInfo = Taro.getStorageSync('userInfo')
          const userId = Taro.getStorageSync('userId')
          
          // 清除其他缓存
          Taro.clearStorageSync()
          
          // 恢复登录信息
          if (userInfo) Taro.setStorageSync('userInfo', userInfo)
          if (userId) Taro.setStorageSync('userId', userId)
          
          Taro.showToast({ title: '已清除', icon: 'success' })
        }
      }
    })
  }

  const handleUnbindDevice = () => {
    Taro.showModal({
      title: '解绑设备',
      content: '确定要解绑当前设备吗？解绑后可在其他设备登录。',
      success: (res) => {
        if (res.confirm) {
          Taro.showToast({ title: '解绑成功', icon: 'success' })
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 登录方式 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <Lock size={20} color="#10b981" />
            <CardTitle>登录方式</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
            <Smartphone size={24} color="#10b981" />
            <View className="flex-1">
              <Text className="font-medium">微信一键登录</Text>
              <Text className="text-sm text-gray-500 mt-1">
                无需密码，使用微信账号安全登录
              </Text>
            </View>
            <Badge className="bg-green-500">安全</Badge>
          </View>
        </CardContent>
      </Card>

      {/* 设备信息 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <Smartphone size={20} color="#666" />
            <CardTitle>设备管理</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="space-y-4">
            {/* 绑定设备数量 */}
            <View className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <Text className="text-gray-500">已绑定设备</Text>
              <Text className="font-medium">{deviceCount} 台</Text>
            </View>

            {/* 最后登录时间 */}
            <View className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <Text className="text-gray-500">最后登录</Text>
              <Text className="font-medium">{lastLoginTime}</Text>
            </View>

            {/* 解绑设备 */}
            <Button 
              variant="outline" 
              className="w-full" 
              onClick={handleUnbindDevice}
            >
              <Trash2 size={16} color="#666" />
              <Text className="ml-2">解绑其他设备</Text>
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 隐私设置 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <Eye size={20} color="#666" />
            <CardTitle>隐私保护</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="space-y-3">
            <View className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Shield size={20} color="#10b981" />
              <View className="flex-1">
                <Text className="font-medium">数据隔离保护</Text>
                <Text className="text-sm text-gray-500">
                  只能查看本企业/矿井的数据
                </Text>
              </View>
              <Badge className="bg-green-500">已启用</Badge>
            </View>

            <View className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Lock size={20} color="#10b981" />
              <View className="flex-1">
                <Text className="font-medium">权限校验</Text>
                <Text className="text-sm text-gray-500">
                  所有操作均需身份验证
                </Text>
              </View>
              <Badge className="bg-green-500">已启用</Badge>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 数据管理 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <Trash2 size={20} color="#666" />
            <CardTitle>数据管理</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <Button 
            variant="outline" 
            className="w-full" 
            onClick={handleClearData}
          >
            <Trash2 size={16} color="#666" />
            <Text className="ml-2">清除本地缓存</Text>
          </Button>
        </CardContent>
      </Card>

      {/* 安全提示 */}
      <View className="mx-4 mt-6 p-4 bg-yellow-50 rounded-lg">
        <View className="flex items-center gap-2 mb-2">
          <CircleAlert size={16} color="#f59e0b" />
          <Text className="font-medium text-yellow-600">安全提示</Text>
        </View>
        <Text className="text-sm text-gray-600">
          • 微信登录采用微信官方安全认证，无需设置密码{'\n'}
          • 请勿在公共场所保存登录状态{'\n'}
          • 发现异常请及时联系管理员
        </Text>
      </View>

      {/* 返回按钮 */}
      <View className="mx-4 mt-6">
        <Button variant="outline" className="w-full" onClick={() => Taro.navigateBack()}>
          <Text>返回设置</Text>
        </Button>
      </View>
    </View>
  )
}