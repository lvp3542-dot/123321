import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { User, Bell, Shield, LogOut, Crown, Gift, Upload, MessageCircle, FileCheck } from 'lucide-react-taro'
import { Network } from '@/network'

export default function SettingsPage() {
  const [userInfo, setUserInfo] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [credits, setCredits] = useState(0)

  useEffect(() => {
    loadUserInfo()
  }, [])

  const loadUserInfo = async () => {
    // 从本地存储获取
    const storedUserInfo = Taro.getStorageSync('userInfo')
    const storedUserId = Taro.getStorageSync('userId')
    
    console.log('storedUserInfo:', storedUserInfo)
    console.log('storedUserId:', storedUserId)
    
    if (storedUserInfo) {
      setUserInfo(storedUserInfo)
      setIsAdmin(storedUserInfo.isAdmin || false)
    }
    
    // 从后端获取最新数据
    if (storedUserId) {
      try {
        const res = await Network.request({
          url: `/api/auth/user-info?userId=${storedUserId}`,
          method: 'GET'
        })
        console.log('user-info response:', res.data)
        
        if (res.data?.data) {
          const data = res.data.data
          setUserInfo({
            nickName: data.nickName || storedUserInfo?.nickName || '微信用户',
            avatarUrl: data.avatarUrl,
            isAdmin: data.isAdmin || false,
            openid: data.openid,
          })
          setIsAdmin(data.isAdmin || false)
          setCredits(data.credits || 0)
          
          // 更新本地存储
          Taro.setStorageSync('userInfo', {
            nickName: data.nickName || storedUserInfo?.nickName || '微信用户',
            avatarUrl: data.avatarUrl,
            isAdmin: data.isAdmin || false,
            openid: data.openid,
          })
        }
      } catch (error) {
        console.error('获取用户信息失败:', error)
      }
    }
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('userInfo')
          Taro.removeStorageSync('userId')
          Taro.redirectTo({ url: '/pages/login/index' })
        }
      }
    })
  }

  const goToUserInfo = () => {
    Taro.navigateTo({ url: '/pages/profile/index' })
  }

  const goToNotificationSettings = () => {
    Taro.navigateTo({ url: '/pages/notification-settings/index' })
  }

  const goToSecuritySettings = () => {
    Taro.navigateTo({ url: '/pages/security-settings/index' })
  }

  const goToAdminPage = () => {
    Taro.navigateTo({ url: '/pages/admin/index' })
  }

  const goToKnowledge = () => {
    Taro.navigateTo({ url: '/pages/knowledge/index' })
  }

  const goToCredits = () => {
    Taro.navigateTo({ url: '/pages/credits/index' })
  }

  const goToBatchImport = () => {
    Taro.navigateTo({ url: '/pages/batch-import/index' })
  }

  const goToFeedback = () => {
    Taro.navigateTo({ url: '/pages/feedback/index' })
  }

  const goToExemption = () => {
    Taro.navigateTo({ url: '/pages/exemption/index' })
  }

  // 显示昵称
  const displayName = userInfo?.nickName || '微信用户'
  // 显示角色
  const displayRole = isAdmin ? '管理员' : '普通用户'

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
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
                    {displayName}
                  </Text>
                  <View className="flex items-center">
                    {isAdmin && <Crown size={14} color="#F59E0B" className="mr-1" />}
                    <Text className="block text-xs text-gray-500">
                      {displayRole} · 积分: {credits}
                    </Text>
                  </View>
                </View>
              </View>
              <Text className="text-xs text-gray-400">点击修改</Text>
            </View>
          </CardContent>
        </Card>

        {/* 功能入口 */}
        <Card className="mb-4">
          <CardContent className="p-0">
            <View className="flex items-center p-4 border-b border-gray-100" onClick={goToBatchImport}>
              <Upload size={20} color="#3B82F6" />
              <Text className="ml-3 text-sm text-gray-800">批量录入</Text>
              <Text className="ml-auto text-xs text-gray-400">快速导入数据</Text>
            </View>
            {/* 知识库入口 - 仅管理员可见 */}
            {isAdmin && (
              <View className="flex items-center p-4 border-b border-gray-100 bg-yellow-50" onClick={goToKnowledge}>
                <Crown size={20} color="#F59E0B" />
                <Text className="ml-3 text-sm text-yellow-700 font-medium">知识库管理</Text>
                <Text className="ml-auto text-xs text-yellow-600">管理员专用</Text>
              </View>
            )}
            <View className="flex items-center p-4" onClick={goToCredits}>
              <Gift size={20} color="#F59E0B" />
              <Text className="ml-3 text-sm text-gray-800">积分管理</Text>
              <Text className="ml-auto text-xs text-gray-400">充值/余额</Text>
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
            <View className="flex items-center p-4 border-b border-gray-100" onClick={goToFeedback}>
              <MessageCircle size={20} color="#3B82F6" />
              <Text className="ml-3 text-sm text-gray-800">投诉或建议</Text>
              <Text className="ml-auto text-xs text-gray-400">反馈问题</Text>
            </View>
            <View className="flex items-center p-4" onClick={goToExemption}>
              <FileCheck size={20} color="#10B981" />
              <Text className="ml-3 text-sm text-gray-800">免责声明</Text>
              <Text className="ml-auto text-xs text-gray-400">使用须知</Text>
            </View>
          </CardContent>
        </Card>

        {/* 管理后台入口（仅管理员可见） */}
        {isAdmin && (
          <Card className="mb-4">
            <CardContent className="p-0">
              <View className="flex items-center p-4 bg-yellow-50" onClick={goToAdminPage}>
                <Crown size={20} color="#F59E0B" />
                <Text className="ml-3 text-sm font-medium text-yellow-700">管理后台</Text>
                <View className="ml-auto flex flex-row items-center gap-1">
                  <Text className="text-xs text-yellow-600">管理员专用</Text>
                </View>
              </View>
            </CardContent>
          </Card>
        )}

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
          <Text className="block text-xs text-gray-400 mt-1">
            AI 对话时自动检索知识库内容
          </Text>
        </View>
      </View>
    </View>
  )
}