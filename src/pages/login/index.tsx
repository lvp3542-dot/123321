import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Shield, User, Lock } from 'lucide-react-taro'
import { Network } from '@/network'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isRegister, setIsRegister] = useState(false)

  const handleLogin = async () => {
    if (!username || !password) {
      Taro.showToast({ title: '请输入用户名和密码', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/auth/login',
        method: 'POST',
        data: { username, password }
      })
      console.log('Login response:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        Taro.setStorageSync('userInfo', res.data.data.user)
        Taro.setStorageSync('token', res.data.data.token)
        Taro.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/index/index' })
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Login failed:', err)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!username || !password) {
      Taro.showToast({ title: '请输入用户名和密码', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/auth/register',
        method: 'POST',
        data: { username, password, role: 'safety_officer' }
      })
      console.log('Register response:', res.data)

      if (res.data?.code === 200) {
        Taro.showToast({ title: '注册成功，请登录', icon: 'success' })
        setIsRegister(false)
        setPassword('')
      } else {
        Taro.showToast({ title: res.data?.msg || '注册失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Register failed:', err)
      Taro.showToast({ title: '注册失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部 Logo */}
      <View className="flex flex-col items-center pt-12 pb-8">
        <View className="bg-[#1E3A5F] rounded-full p-4 mb-4">
          <Shield size={48} color="#ffffff" />
        </View>
        <Text className="block text-[#1E3A5F] text-xl font-bold">煤矿安全管理</Text>
        <Text className="block text-gray-500 text-sm mt-2">安全生产 · 规范管理</Text>
      </View>

      {/* 登录表单 */}
      <View className="px-4">
        <Card>
          <CardHeader>
            <CardTitle>
              <Text className="block text-center">{isRegister ? '注册账号' : '用户登录'}</Text>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-4">
              {/* 用户名 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <User size={16} color="#666666" className="mr-1" />
                    <Text>用户名</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="请输入用户名"
                    value={username}
                    onInput={(e) => setUsername(e.detail.value)}
                  />
                </View>
              </View>

              {/* 密码 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <Lock size={16} color="#666666" className="mr-1" />
                    <Text>密码</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    password
                    placeholder="请输入密码"
                    value={password}
                    onInput={(e) => setPassword(e.detail.value)}
                  />
                </View>
              </View>

              {/* 按钮 */}
              <Button
                className="w-full bg-[#1E3A5F] text-white"
                disabled={loading}
                onClick={isRegister ? handleRegister : handleLogin}
              >
                <Text>{loading ? '处理中...' : (isRegister ? '注册' : '登录')}</Text>
              </Button>

              {/* 切换 */}
              <View className="flex flex-row justify-center">
                <Button variant="ghost" size="sm" onClick={() => setIsRegister(!isRegister)}>
                  <Text className="text-[#1E3A5F]">
                    {isRegister ? '已有账号？点击登录' : '没有账号？点击注册'}
                  </Text>
                </Button>
              </View>
            </View>
          </CardContent>
        </Card>
      </View>

      {/* 底部提示 */}
      <View className="flex flex-col items-center py-8">
        <Text className="block text-gray-400 text-xs">安全第一 · 预防为主</Text>
      </View>
    </View>
  )
}