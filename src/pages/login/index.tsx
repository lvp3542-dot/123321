import { View, Text, Button as WxButton, Input as WxInput, Image as WxImage } from '@tarojs/components'
/* eslint-disable import/no-duplicates */
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Shield, Smartphone, User, CircleCheck } from 'lucide-react-taro'
import { Network } from '@/network'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'login' | 'setup'>('login')
  const [loginData, setLoginData] = useState<any>(null)
  const [nickName, setNickName] = useState('')
  const [userAvatarUrl, setUserAvatarUrl] = useState('')

  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  const handleWechatLogin = async () => {
    setLoading(true)
    try {
      const loginRes = await Taro.login()
      console.log('Taro.login result:', loginRes)
      
      if (!loginRes.code) {
        Taro.showToast({ title: '微信登录失败，请重试', icon: 'none' })
        setLoading(false)
        return
      }

      const res = await Network.request({
        url: '/api/auth/wechat-login',
        method: 'POST',
        data: { code: loginRes.code }
      })
      console.log('Wechat login response:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const data = res.data.data
        setLoginData(data)
        
        if (data.nickName && data.nickName !== '微信用户') {
          completeLogin(data)
        } else {
          setStep('setup')
          Taro.showToast({ title: '请设置您的昵称', icon: 'none' })
        }
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败，请重试', icon: 'none' })
      }
    } catch (err) {
      console.error('Wechat login failed:', err)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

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
        const data = res.data.data
        setLoginData(data)
        setStep('setup')
        Taro.showToast({ title: '请设置您的昵称', icon: 'none' })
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

  const handleChooseAvatar = (e: any) => {
    const chosenAvatarUrl = e.detail.avatarUrl
    console.log('选择的头像:', chosenAvatarUrl)
    setUserAvatarUrl(chosenAvatarUrl)
  }

  const handleCompleteSetup = async () => {
    if (!nickName.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/auth/update-profile',
        method: 'POST',
        data: { 
          userId: loginData.userId, 
          nickName: nickName.trim()
        }
      })

      if (res.data?.code === 200) {
        if (userAvatarUrl) {
          await Network.uploadFile({
            url: '/api/auth/upload-avatar',
            filePath: userAvatarUrl,
            name: 'avatar',
            formData: { userId: loginData.userId }
          })
        }

        completeLogin({
          ...loginData,
          nickName: nickName.trim(),
          avatarUrl: userAvatarUrl || loginData.avatarUrl
        })
      } else {
        Taro.showToast({ title: '设置失败，请重试', icon: 'none' })
      }
    } catch (err) {
      console.error('Update profile failed:', err)
      completeLogin({
        ...loginData,
        nickName: nickName.trim()
      })
    } finally {
      setLoading(false)
    }
  }

  const completeLogin = (data: any) => {
    Taro.setStorageSync('userInfo', {
      nickName: data.nickName || '微信用户',
      avatarUrl: data.avatarUrl,
      isAdmin: data.isAdmin,
      openid: data.openid,
      credits: data.credits || 500,
    })
    Taro.setStorageSync('userId', data.userId)
    
    if (data.isAdmin) {
      Taro.showToast({ title: '管理员登录成功！', icon: 'success' })
    } else if (data.isNewUser) {
      Taro.showToast({ title: '欢迎加入！获得500积分', icon: 'success', duration: 2000 })
    } else {
      Taro.showToast({ title: `登录成功，积分：${data.credits}`, icon: 'success' })
    }
    
    setTimeout(() => {
      Taro.switchTab({ url: '/pages/index/index' })
    }, 1500)
  }

  const handleSkipSetup = () => {
    completeLogin(loginData)
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {step === 'login' ? (
        <>
          <View className="flex flex-col items-center pt-16 pb-12">
            <View className="bg-[#1E3A5F] rounded-full p-5 mb-4">
              <Shield size={56} color="#ffffff" />
            </View>
            <Text className="block text-[#1E3A5F] text-2xl font-bold">煤矿安全管理</Text>
            <Text className="block text-gray-500 text-sm mt-2">安全生产 · 规范管理</Text>
          </View>

          <View className="px-6 flex-1">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>
                  <Text className="block text-center text-lg">欢迎使用</Text>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <View className="flex flex-col gap-4">
                  <View className="flex flex-col items-center py-2">
                    <Text className="block text-gray-600 text-center text-sm">
                      点击下方按钮使用微信登录{'\n'}
                      新用户自动获得500积分
                    </Text>
                  </View>

                  <Button 
                    className="w-full bg-[#07C160] hover:bg-[#06AD56] text-white py-4 rounded-xl"
                    onClick={isMiniApp ? handleWechatLogin : handleMockLogin}
                    disabled={loading}
                  >
                    <View className="flex flex-row items-center justify-center gap-2">
                      <Smartphone size={24} color="#ffffff" />
                      <Text className="text-white text-lg font-medium">
                        {loading ? '登录中...' : '微信一键登录'}
                      </Text>
                    </View>
                  </Button>

                  {!isMiniApp && (
                    <View className="flex flex-col items-center py-2">
                      <Text className="block text-gray-400 text-xs text-center">
                        当前为 H5 开发环境{'\n'}
                        点击上方按钮模拟登录
                      </Text>
                    </View>
                  )}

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

          <View className="flex flex-col items-center py-4">
            <Text className="block text-gray-400 text-xs">煤矿安全管理助手 v1.0</Text>
          </View>
        </>
      ) : (
        <>
          <View className="flex flex-col items-center pt-16 pb-8">
            <CircleCheck size={56} color="#10B981" />
            <Text className="block text-[#1E3A5F] text-xl font-bold mt-4">登录成功！</Text>
            <Text className="block text-gray-500 text-sm mt-2">请设置您的昵称</Text>
          </View>

          <View className="px-6 flex-1">
            <Card className="shadow-lg">
              <CardContent className="p-6">
                <View className="flex flex-col gap-6">
                  {/* 头像选择（小程序端使用微信原生头像选择能力） */}
                  {isMiniApp && (
                    <View className="flex flex-col items-center">
                      <Text className="block text-gray-500 text-sm mb-3">选择头像（可选）</Text>
                      {/* 微信小程序 chooseAvatar 必须使用原生 Button */}
                      <WxButton 
                        openType="chooseAvatar"
                        onChooseAvatar={handleChooseAvatar}
                        style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: '#f3f4f6', border: '2px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 0 }}
                      >
                        {userAvatarUrl ? (
                          <WxImage src={userAvatarUrl} style={{ width: '100%', height: '100%', borderRadius: '50%' }} mode="aspectFill" />
                        ) : (
                          <User size={40} color="#999" />
                        )}
                      </WxButton>
                    </View>
                  )}

                  {/* 昵称输入 */}
                  <View className="flex flex-col">
                    <Text className="block text-gray-500 text-sm mb-2">您的昵称</Text>
                    {isMiniApp ? (
                      // 微信小程序 nickname 类型必须使用原生 Input
                      <View className="bg-gray-100 rounded-lg px-4 py-3">
                        <WxInput 
                          type="nickname"
                          style={{ width: '100%', backgroundColor: 'transparent' }}
                          placeholder="请输入昵称"
                          value={nickName}
                          onInput={(e: any) => setNickName(e.detail.value)}
                        />
                      </View>
                    ) : (
                      <View className="bg-gray-100 rounded-lg px-4 py-3">
                        <Input 
                          className="w-full bg-transparent"
                          placeholder="请输入昵称"
                          value={nickName}
                          onInput={(e: any) => setNickName(e.detail.value)}
                        />
                      </View>
                    )}
                  </View>

                  <Button 
                    className="w-full bg-[#1E3A5F] text-white py-4 rounded-xl"
                    onClick={handleCompleteSetup}
                    disabled={loading || !nickName.trim()}
                  >
                    <Text className="text-white text-lg font-medium">
                      {loading ? '设置中...' : '完成设置'}
                    </Text>
                  </Button>

                  <Button 
                    variant="outline"
                    className="w-full py-3 rounded-xl"
                    onClick={handleSkipSetup}
                  >
                    <Text className="text-gray-600">跳过，稍后设置</Text>
                  </Button>
                </View>
              </CardContent>
            </Card>
          </View>
        </>
      )}
    </View>
  )
}