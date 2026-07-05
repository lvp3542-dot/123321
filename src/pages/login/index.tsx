import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Shield, Smartphone, Crown } from 'lucide-react-taro'
import { Network } from '@/network'

export default function Login() {
  const [loading, setLoading] = useState(false)

  // 微信一键登录
  const handleWechatLogin = async () => {
    setLoading(true)
    try {
      // 1. 获取微信登录凭证
      const loginRes = await Taro.login()
      console.log('Taro.login result:', loginRes)
      
      if (!loginRes.code) {
        Taro.showToast({ title: '微信登录失败', icon: 'none' })
        setLoading(false)
        return
      }

      // 2. 发送 code 到后端换取 openid 和用户信息
      const res = await Network.request({
        url: '/api/auth/wechat-login',
        method: 'POST',
        data: { code: loginRes.code }
      })
      console.log('Wechat login response:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const loginData = res.data.data
        
        // 3. 存储用户信息
        Taro.setStorageSync('userInfo', {
          nickName: loginData.nickName,
          avatarUrl: loginData.avatarUrl,
          isAdmin: loginData.isAdmin,
          openid: loginData.openid,
        })
        Taro.setStorageSync('userId', loginData.userId)
        
        // 4. 显示登录结果
        if (loginData.isAdmin) {
          Taro.showToast({ title: '管理员登录成功！', icon: 'success' })
        } else if (loginData.isNewUser) {
          Taro.showToast({ title: `新用户赠送500积分！`, icon: 'success', duration: 2000 })
        } else {
          Taro.showToast({ title: `登录成功，积分：${loginData.credits}`, icon: 'success' })
        }
        
        // 5. 跳转到主页
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Wechat login failed:', err)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // H5 端模拟登录（开发测试用）
  const handleMockLogin = async () => {
    setLoading(true)
    try {
      // 生成模拟 openid
      const mockOpenid = `mock_openid_${Date.now()}`
      
      const res = await Network.request({
        url: '/api/auth/wechat-login',
        method: 'POST',
        data: { code: 'mock_code', openid: mockOpenid }
      })
      console.log('Mock login response:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const loginData = res.data.data
        
        Taro.setStorageSync('userInfo', {
          nickName: loginData.nickName,
          avatarUrl: loginData.avatarUrl,
          isAdmin: loginData.isAdmin,
          openid: loginData.openid,
        })
        Taro.setStorageSync('userId', loginData.userId)
        
        if (loginData.isAdmin) {
          Taro.showToast({ title: '管理员登录成功！', icon: 'success' })
        } else if (loginData.isNewUser) {
          Taro.showToast({ title: `新用户赠送500积分！`, icon: 'success', duration: 2000 })
        } else {
          Taro.showToast({ title: `登录成功，积分：${loginData.credits}`, icon: 'success' })
        }
        
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Mock login failed:', err)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 开发者管理员登录（测试用）
  const handleDevAdminLogin = async () => {
    setLoading(true)
    try {
      // 直接使用管理员账户
      const adminUserId = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
      
      Taro.setStorageSync('userId', adminUserId)
      Taro.setStorageSync('userInfo', {
        nick_name: '超级管理员',
        avatar_url: '',
        is_admin: true
      })
      
      Taro.showToast({ title: '管理员登录成功！', icon: 'success' })
      
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/index/index' })
      }, 1000)
    } catch (err) {
      console.error('Dev admin login failed:', err)
      Taro.showToast({ title: '登录失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 检测是否在小程序环境
  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部 Logo */}
      <View className="flex flex-col items-center pt-16 pb-12">
        <View className="bg-[#1E3A5F] rounded-full p-5 mb-4">
          <Shield size={56} color="#ffffff" />
        </View>
        <Text className="block text-[#1E3A5F] text-2xl font-bold">煤矿安全管理</Text>
        <Text className="block text-gray-500 text-sm mt-2">安全生产 · 规范管理</Text>
      </View>

      {/* 登录卡片 */}
      <View className="px-6 flex-1">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>
              <Text className="block text-center text-lg">欢迎使用</Text>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-4">
              {/* 提示说明 */}
              <View className="flex flex-col items-center py-2">
                <Text className="block text-gray-600 text-center text-sm">
                  使用微信一键登录{'\n'}
                  新用户自动获得500积分
                </Text>
              </View>

              {/* 微信登录按钮 */}
              <Button 
                className="w-full bg-[#07C160] hover:bg-[#06AD56] text-white py-3 rounded-xl"
                onClick={isMiniApp ? handleWechatLogin : handleMockLogin}
                disabled={loading}
              >
                <View className="flex flex-row items-center justify-center gap-2">
                  <Smartphone size={20} color="#ffffff" />
                  <Text className="text-white text-base font-medium">
                    {loading ? '登录中...' : '微信一键登录'}
                  </Text>
                </View>
              </Button>

              {/* H5 端开发者登录 */}
              {!isMiniApp && (
                <View className="flex flex-col gap-3">
                  <View className="flex flex-row items-center">
                    <View className="flex-1 h-[1px] bg-gray-200" />
                    <Text className="block text-gray-400 text-xs px-3">开发者测试</Text>
                    <View className="flex-1 h-[1px] bg-gray-200" />
                  </View>
                  
                  <Button 
                    className="w-full bg-[#1E3A5F] text-white py-2 rounded-lg"
                    onClick={handleDevAdminLogin}
                    disabled={loading}
                  >
                    <View className="flex flex-row items-center justify-center gap-2">
                      <Crown size={16} color="#ffffff" />
                      <Text className="text-white text-sm">管理员登录（测试）</Text>
                    </View>
                  </Button>
                  
                  <Text className="block text-gray-400 text-xs text-center">
                    点击上方按钮可直接使用管理员账户登录{'\n'}
                    用于测试管理后台功能
                  </Text>
                </View>
              )}

              {/* 安全提示 */}
              <View className="flex flex-col items-center py-3 border-t border-gray-100">
                <Text className="block text-gray-400 text-xs text-center">
                  登录即表示您同意遵守平台规则{'\n'}
                  每个微信号仅能获得一次新用户积分赠送
                </Text>
              </View>
            </View>
          </CardContent>
        </Card>
      </View>

      {/* 底部版权 */}
      <View className="flex flex-col items-center py-4">
        <Text className="block text-gray-400 text-xs">煤矿安全管理助手 v1.0</Text>
      </View>
    </View>
  )
}