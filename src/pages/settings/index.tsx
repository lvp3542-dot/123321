import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, User, Bell, Shield, LogOut } from 'lucide-react-taro'

export default function SettingsPage() {
  const userInfo = Taro.getStorageSync('userInfo')

  const handleLogout = () => {
    Taro.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('userInfo')
          Taro.redirectTo({ url: '/pages/login/index' })
        }
      }
    })
  }

  const goToUserInfo = () => {
    Taro.showToast({ title: '用户信息页面开发中', icon: 'none' })
  }

  const goToNotificationSettings = () => {
    Taro.showToast({ title: '通知设置开发中', icon: 'none' })
  }

  const goToSecuritySettings = () => {
    Taro.showToast({ title: '安全设置开发中', icon: 'none' })
  }

  return (
    <View className="flex flex-col min-h-screen bg-[#F5F5F5]">
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <View className="mr-3" onClick={() => Taro.navigateBack()}>
          <ArrowLeft size={24} color="#fff" />
        </View>
        <Text className="text-white text-lg font-bold">设置</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 用户信息 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex items-center justify-between" onClick={goToUserInfo}>
              <View className="flex items-center">
                <User size={24} color="#1E3A5F" />
                <View className="ml-3">
                  <Text className="block text-base font-medium text-gray-800">
                    {userInfo?.username || '未登录'}
                  </Text>
                  <Text className="block text-xs text-gray-500">
                    {userInfo?.role || '普通用户'}
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-gray-400">点击修改</Text>
            </View>
          </CardContent>
        </Card>

        {/* 设置选项 */}
        <Card className="mb-4">
          <CardContent className="p-0">
            <View className="flex items-center p-4 border-b border-gray-100" onClick={goToNotificationSettings}>
              <Bell size={20} color="#666" />
              <Text className="ml-3 text-sm text-gray-800">通知设置</Text>
            </View>
            <View className="flex items-center p-4 border-b border-gray-100" onClick={goToSecuritySettings}>
              <Shield size={20} color="#666" />
              <Text className="ml-3 text-sm text-gray-800">安全设置</Text>
            </View>
          </CardContent>
        </Card>

        {/* 退出登录 */}
        <Button 
          className="w-full bg-[#EF4444] text-white"
          onClick={handleLogout}
        >
          <LogOut size={20} color="#fff" className="mr-2" />
          <Text>退出登录</Text>
        </Button>

        {/* 版本信息 */}
        <View className="text-center mt-8">
          <Text className="text-xs text-gray-400">煤矿安全管理助手 v1.0.0</Text>
        </View>
      </View>
    </View>
  )
}