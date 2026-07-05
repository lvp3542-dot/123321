import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Shield, Smartphone, Phone } from 'lucide-react-taro'
import { Network } from '@/network'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [phone, setPhone] = useState('')

  // 通用登录成功处理
  const handleLoginSuccess = (loginData: {
    userId: string
    isNewUser: boolean
    nickName: string
    avatarUrl?: string
    isAdmin: boolean
    openid?: string
    phone?: string
    credits: number
  }) => {
    // 存储用户信息
    Taro.setStorageSync('userInfo', {
      nickName: loginData.nickName,
      avatarUrl: loginData.avatarUrl,
      isAdmin: loginData.isAdmin,
      openid: loginData.openid,
      phone: loginData.phone,
    })
    Taro.setStorageSync('userId', loginData.userId)
    
    // 显示登录结果
    if (loginData.isAdmin) {
      Taro.showToast({ title: '管理员登录成功！', icon: 'success' })
    } else if (loginData.isNewUser) {
      Taro.showToast({ title: `新用户赠送500积分！`, icon: 'success', duration: 2000 })
    } else {
      Taro.showToast({ title: `登录成功，积分：${loginData.credits}`, icon: 'success' })
    }
    
    // 跳转到主页
    setTimeout(() => {
      Taro.switchTab({ url: '/pages/index/index' })
    }, 1500)
  }

  // 手机号登录
  const handlePhoneLogin = async () => {
    if (!phone.trim()) {
      Taro.showToast({ title: '请输入手机号', icon: 'none' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '手机号格式不正确', icon: 'none' })
      return
    }
    
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/auth/phone-login',
        method: 'POST',
        data: { phone }
      })
      console.log('Phone login response:', res.data)
      
      if (res.data?.code === 200 && res.data?.data) {
        handleLoginSuccess(res.data.data)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Phone login failed:', err)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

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
        handleLoginSuccess(res.data.data)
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
      const mockOpenid = `mock_openid_${Date.now()}`
      
      const res = await Network.request({
        url: '/api/auth/wechat-login',
        method: 'POST',
        data: { code: 'mock_code', openid: mockOpenid }
      })
      console.log('Mock login response:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        handleLoginSuccess(res.data.data)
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
              {/* 手机号登录 */}
              <View className="flex flex-col gap-3">
                <View className="flex flex-row items-center">
                  <View className="flex-1 h-[1px] bg-gray-200" />
                  <Text className="block text-gray-500 text-sm px-3">管理员/测试登录</Text>
                  <View className="flex-1 h-[1px] bg-gray-200" />
                </View>
                
                <View className="bg-gray-50 rounded-xl px-4 py-3">
                  <Input
                    type="number"
                    placeholder="请输入手机号"
                    value={phone}
                    onInput={(e) => setPhone(e.detail.value)}
                    maxlength={11}
                  />
                </View>
                
                <Button 
                  className="w-full bg-[#1E3A5F] text-white py-3 rounded-xl"
                  onClick={handlePhoneLogin}
                  disabled={loading}
                >
                  <View className="flex flex-row items-center justify-center gap-2">
                    <Phone size={20} color="#ffffff" />
                    <Text className="text-white text-base font-medium">
                      {loading ? '登录中...' : '手机号登录'}
                    </Text>
                  </View>
                </Button>
                
                <Text className="block text-gray-400 text-xs text-center">
                  管理员手机号：13689132888{'\n'}
                  登录后自动获得管理员权限
                </Text>
              </View>

              {/* 分割线 */}
              <View className="flex flex-row items-center py-2">
                <View className="flex-1 h-[1px] bg-gray-200" />
                <Text className="block text-gray-400 text-xs px-3">普通用户</Text>
                <View className="flex-1 h-[1px] bg-gray-200" />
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
              
              <Text className="block text-gray-400 text-xs text-center">
                新用户自动获得500积分
              </Text>

              {/* 安全提示 */}
              <View className="flex flex-col items-center py-3 border-t border-gray-100">
                <Text className="block text-gray-400 text-xs text-center">
                  登录即表示您同意遵守平台规则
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