import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { User, Building, Building2, Coins, Pencil, Save, Crown, Key, Phone } from 'lucide-react-taro'
import { Network } from '@/network'

interface UserProfile {
  id: string
  nick_name: string
  avatar_url: string
  enterprise_id: string
  mine_id: string
  is_admin: boolean
  phone?: string
}

interface UserCredits {
  balance: number
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [credits, setCredits] = useState<UserCredits | null>(null)
  const [editing, setEditing] = useState(false)
  const [nickName, setNickName] = useState('')
  const [loading, setLoading] = useState(false)
  const [openid, setOpenid] = useState('')
  const [userPhone, setUserPhone] = useState('')

  useEffect(() => {
    loadUserData()
    // 从本地存储获取 openid 和 phone
    const userInfo = Taro.getStorageSync('userInfo')
    if (userInfo?.openid) {
      setOpenid(userInfo.openid)
    }
    if (userInfo?.phone) {
      setUserPhone(userInfo.phone)
    }
  }, [])

  const loadUserData = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }

    try {
      // 获取用户资料
      const profileRes = await Network.request({
        url: `/api/auth/profile?userId=${userId}`,
        method: 'GET'
      })
      if (profileRes.data?.data) {
        setProfile(profileRes.data.data)
        setNickName(profileRes.data.data.nick_name || '')
      }

      // 获取积分余额
      const creditsRes = await Network.request({
        url: '/api/credits/balance',
        method: 'GET'
      })
      if (creditsRes.data?.data) {
        setCredits(creditsRes.data.data)
      }
    } catch (error) {
      console.error('获取用户数据失败:', error)
    }
  }

  const handleSaveNickName = async () => {
    if (!nickName.trim()) {
      Taro.showToast({ title: '昵称不能为空', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const userId = Taro.getStorageSync('userId')
      const res = await Network.request({
        url: '/api/auth/update-profile',
        method: 'POST',
        data: { userId, nickName }
      })

      const responseData = res.data as { code?: number; msg?: string; data?: unknown }
      if (responseData.code === 200) {
        Taro.showToast({ title: '保存成功', icon: 'success' })
        setEditing(false)
        // 更新本地存储
        const userInfo = Taro.getStorageSync('userInfo') || {}
        userInfo.nickName = nickName
        Taro.setStorageSync('userInfo', userInfo)
        loadUserData()
      } else {
        Taro.showToast({ title: responseData.msg || '保存失败', icon: 'none' })
      }
    } catch (error) {
      console.error('保存昵称失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleChooseAvatar = async () => {
    try {
      const res = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      const tempFilePath = res.tempFilePaths[0]
      Taro.showToast({ title: '上传中...', icon: 'loading' })

      // 上传头像到服务器
      const uploadRes = await Network.uploadFile({
        url: '/api/auth/upload-avatar',
        filePath: tempFilePath,
        name: 'avatar'
      })

      console.log('uploadRes:', uploadRes)
      if (uploadRes.statusCode === 200) {
        Taro.showToast({ title: '头像更新成功', icon: 'success' })
        loadUserData()
      } else {
        Taro.showToast({ title: '上传失败', icon: 'none' })
      }
    } catch (error) {
      console.error('上传头像失败:', error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    }
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 头部卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-6">
          <View className="flex items-center justify-between">
            <View className="flex items-center gap-4">
              {/* 头像 */}
              <View className="relative" onClick={handleChooseAvatar}>
                {profile?.avatar_url ? (
                  <Image 
                    src={profile.avatar_url} 
                    className="w-16 h-16 rounded-full"
                    mode="aspectFill"
                  />
                ) : (
                  <View className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                    <User size={32} color="#999" />
                  </View>
                )}
                <View className="absolute bottom-0 right-0 bg-blue-500 rounded-full p-1">
                  <Pencil size={12} color="#fff" />
                </View>
              </View>

              {/* 昵称 */}
              <View className="flex-1">
                {editing ? (
                  <View className="flex items-center gap-2">
                    <Input
                      value={nickName}
                      onInput={(e) => setNickName(e.detail.value)}
                      placeholder="请输入昵称"
                      className="bg-white"
                    />
                    <Button size="sm" onClick={handleSaveNickName} disabled={loading}>
                      <Save size={16} color="#fff" />
                    </Button>
                  </View>
                ) : (
                  <View className="flex items-center gap-2" onClick={() => setEditing(true)}>
                    <Text className="text-lg font-medium">{profile?.nick_name || '未设置昵称'}</Text>
                    <Pencil size={16} color="#999" />
                  </View>
                )}
                
                {profile?.is_admin && (
                  <Badge className="mt-2 bg-yellow-500">
                    <Crown size={12} color="#ffffff" />
                    <Text className="ml-1 text-xs">管理员</Text>
                  </Badge>
                )}
              </View>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 基本信息 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <View className="space-y-4">
            {/* 所属企业 */}
            <View className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Building size={20} color="#666" />
              <Text className="text-gray-500">所属企业</Text>
              <Text className="flex-1 text-right font-medium">
                {profile?.enterprise_id || '未设置'}
              </Text>
            </View>

            {/* 所属矿井 */}
            <View className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Building2 size={20} color="#666" />
              <Text className="text-gray-500">所属矿井</Text>
              <Text className="flex-1 text-right font-medium">
                {profile?.mine_id || '未设置'}
              </Text>
            </View>

            {/* 积分余额 */}
            <View className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <Coins size={20} color="#1890ff" />
              <Text className="text-gray-500">积分余额</Text>
              <Text className="flex-1 text-right font-medium text-blue-600">
                {credits?.balance || 0}
              </Text>
            </View>

            {/* 用户标识 (openid) */}
            <View className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Key size={20} color="#666" />
              <Text className="text-gray-500">用户标识</Text>
              <Text className="flex-1 text-right font-medium text-sm text-gray-600 truncate max-w-[200px]">
                {openid || '未获取'}
              </Text>
            </View>

            {/* 手机号 */}
            {(userPhone || profile?.phone) && (
              <View className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                <Phone size={20} color="#52c41a" />
                <Text className="text-gray-500">手机号</Text>
                <Text className="flex-1 text-right font-medium text-green-600">
                  {userPhone || profile?.phone || '未绑定'}
                </Text>
              </View>
            )}
          </View>
        </CardContent>
      </Card>

      {/* 管理员配置提示 */}
      {!profile?.is_admin && openid && (
        <View className="mx-4 mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <Text className="block text-sm font-medium text-yellow-700 mb-2">如何成为管理员？</Text>
          <Text className="block text-xs text-yellow-600">
            请将您的用户标识（openid）发送给系统管理员，配置完成后即可获得管理员权限。{'\n'}
            您的用户标识：{openid}
          </Text>
        </View>
      )}

      {/* 操作按钮 */}
      <View className="mx-4 mt-4 space-y-3">
        <Button className="w-full" onClick={() => Taro.navigateTo({ url: '/pages/credits/index' })}>
          <Coins size={18} color="#ffffff" />
          <Text className="ml-2">充值积分</Text>
        </Button>

        <Button variant="outline" className="w-full" onClick={() => Taro.navigateTo({ url: '/pages/settings/index' })}>
          <Text>返回设置</Text>
        </Button>
      </View>

      {/* 提示 */}
      <View className="mx-4 mt-6 p-4 bg-gray-100 rounded-lg">
        <Text className="text-sm text-gray-500">
          提示：点击头像可更换头像，点击昵称可修改昵称。企业/矿井信息需联系管理员修改。
        </Text>
      </View>
    </View>
  )
}