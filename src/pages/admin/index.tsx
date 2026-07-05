import { View, Text, ScrollView, Image } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  ArrowLeft, Users, FileText, ChartBarBig, Upload, Trash2, 
  Shield, Search, Gift, Crown, CircleAlert, Database, MessageSquare, TrendingUp, FileCheck
} from 'lucide-react-taro'
import { Network } from '@/network'

interface UserItem {
  id: string
  nick_name: string
  avatar_url?: string
  is_admin: boolean
  balance: number
  created_at: string
}

interface Statistics {
  userCount: number
  hazardCount: number
  trainingCount: number
  rectificationCount: number
  knowledgeCount: number
  todayChatCount: number
  totalCreditsConsumed: number
}

export default function AdminPage() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'knowledge'>('stats')
  
  const [stats, setStats] = useState<Statistics | null>(null)
  const [users, setUsers] = useState<UserItem[]>([])
  const [userPage, setUserPage] = useState(1)
  const [userTotal, setUserTotal] = useState(0)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [knowledgeFiles, setKnowledgeFiles] = useState<any[]>([])
  
  const [showGiftModal, setShowGiftModal] = useState(false)
  const [giftUserId, setGiftUserId] = useState('')
  const [giftAmount, setGiftAmount] = useState('')
  
  const [showAdminModal, setShowAdminModal] = useState(false)
  const [adminUserId, setAdminUserId] = useState('')
  const [adminCurrentStatus, setAdminCurrentStatus] = useState(false)

  useEffect(() => {
    checkAdminStatus()
  }, [])

  useEffect(() => {
    if (isAdmin) {
      if (activeTab === 'stats') fetchStatistics()
      if (activeTab === 'users') fetchUsers()
      if (activeTab === 'knowledge') fetchKnowledgeFiles()
    }
  }, [isAdmin, activeTab, userPage])

  const checkAdminStatus = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }
    
    try {
      const res = await Network.request({
        url: `/api/auth/check-admin?userId=${userId}`,
        method: 'GET'
      })
      console.log('管理员检查结果:', res.data)
      if (res.data?.data?.isAdmin) {
        setIsAdmin(true)
      } else {
        Taro.showToast({ title: '需要管理员权限', icon: 'none' })
        setTimeout(() => Taro.navigateBack(), 1500)
      }
    } catch (error) {
      console.error('检查管理员状态失败:', error)
      Taro.showToast({ title: '验证失败', icon: 'none' })
    }
    setLoading(false)
  }

  const fetchStatistics = async () => {
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: `/api/admin/statistics?userId=${userId}`,
        method: 'GET'
      })
      console.log('统计数据:', res.data)
      if (res.data?.code === 200) {
        setStats(res.data.data)
      }
    } catch (error) {
      console.error('获取统计失败:', error)
    }
  }

  const fetchUsers = async () => {
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: `/api/admin/users?userId=${userId}&page=${userPage}&limit=20`,
        method: 'GET'
      })
      console.log('用户列表:', res.data)
      if (res.data?.code === 200) {
        setUsers(res.data.data.users || [])
        setUserTotal(res.data.data.total || 0)
      }
    } catch (error) {
      console.error('获取用户失败:', error)
    }
  }

  const handleSearchUser = async () => {
    if (!searchKeyword.trim()) {
      fetchUsers()
      return
    }
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: `/api/admin/users/search?userId=${userId}&keyword=${searchKeyword}`,
        method: 'GET'
      })
      if (res.data?.code === 200) {
        setUsers(res.data.data || [])
      }
    } catch (error) {
      console.error('搜索用户失败:', error)
    }
  }

  const handleSetAdmin = async (targetUserId: string, currentIsAdmin: boolean) => {
    setAdminUserId(targetUserId)
    setAdminCurrentStatus(currentIsAdmin)
    setShowAdminModal(true)
  }

  const confirmSetAdmin = async () => {
    const userId = Taro.getStorageSync('userId')
    setShowAdminModal(false)
    
    try {
      const res = await Network.request({
        url: `/api/admin/users/${adminUserId}/admin`,
        method: 'POST',
        data: { userId, isAdmin: !adminCurrentStatus }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '操作成功', icon: 'success' })
        fetchUsers()
      } else {
        Taro.showToast({ title: res.data?.msg || '操作失败', icon: 'none' })
      }
    } catch (error) {
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const handleGiftCredits = async (targetUserId: string) => {
    setGiftUserId(targetUserId)
    setGiftAmount('')
    setShowGiftModal(true)
  }

  const confirmGiftCredits = async () => {
    const userId = Taro.getStorageSync('userId')
    const amount = parseInt(giftAmount)
    
    if (Number.isNaN(amount) || amount <= 0) {
      Taro.showToast({ title: '请输入有效数量', icon: 'none' })
      return
    }

    setShowGiftModal(false)
    
    try {
      const res = await Network.request({
        url: `/api/admin/users/${giftUserId}/credits`,
        method: 'POST',
        data: { userId, amount, reason: '管理员手动赠送' }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '赠送成功', icon: 'success' })
        fetchUsers()
      } else {
        Taro.showToast({ title: res.data?.msg || '赠送失败', icon: 'none' })
      }
    } catch (error) {
      Taro.showToast({ title: '赠送失败', icon: 'none' })
    }
  }

  const fetchKnowledgeFiles = async () => {
    try {
      const res = await Network.request({
        url: '/api/knowledge/files',
        method: 'GET'
      })
      if (res.data?.code === 200) {
        setKnowledgeFiles(res.data.data || [])
      }
    } catch (error) {
      console.error('获取知识库失败:', error)
    }
  }

  const handleUploadKnowledge = () => {
    Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx'],
      success: async (res) => {
        const file = res.tempFiles[0]
        const userId = Taro.getStorageSync('userId')
        Taro.showLoading({ title: '上传中...' })
        
        try {
          const uploadRes = await Network.uploadFile({
            url: '/api/knowledge/upload',
            filePath: file.path,
            name: 'file',
            formData: {
              userId,
              category: '法律法规',
              isAdminOnly: 'true'
            }
          })
          
          const response = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
          if (response?.code === 200) {
            Taro.showToast({ title: '上传成功', icon: 'success' })
            fetchKnowledgeFiles()
          } else {
            Taro.showToast({ title: response?.msg || '上传失败', icon: 'none' })
          }
        } catch (error) {
          Taro.showToast({ title: '上传失败', icon: 'none' })
        } finally {
          Taro.hideLoading()
        }
      },
      fail: () => {
        Taro.showToast({ title: '选择文件失败', icon: 'none' })
      }
    })
  }

  const handleDeleteFile = async (fileId: string) => {
    const userId = Taro.getStorageSync('userId')
    const confirmed = await Taro.showModal({
      title: '确认删除',
      content: '删除后无法恢复，是否继续？'
    })
    if (!confirmed.confirm) return

    try {
      const res = await Network.request({
        url: `/api/knowledge/files/${fileId}?userId=${userId}`,
        method: 'DELETE'
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '删除成功', icon: 'success' })
        fetchKnowledgeFiles()
      } else {
        Taro.showToast({ title: res.data?.msg || '删除失败', icon: 'none' })
      }
    } catch (error) {
      Taro.showToast({ title: '删除失败', icon: 'none' })
    }
  }

  const goBack = () => {
    Taro.navigateBack()
  }

  if (loading) {
    return (
      <View className="flex flex-col items-center justify-center h-full bg-gradient-to-b from-slate-900 to-slate-800">
        <View className="animate-pulse">
          <Shield size={48} color="#60A5FA" />
        </View>
        <Text className="block text-slate-300 mt-4">正在验证管理员权限...</Text>
      </View>
    )
  }

  if (!isAdmin) {
    return (
      <View className="flex flex-col items-center justify-center h-full bg-gradient-to-b from-slate-900 to-slate-800">
        <View className="w-16 h-16 rounded-full bg-red-500 bg-opacity-20 flex items-center justify-center mb-4">
          <CircleAlert size={32} color="#EF4444" />
        </View>
        <Text className="block text-white text-lg font-medium">需要管理员权限</Text>
        <Text className="block text-slate-400 text-sm mt-2">请联系管理员获取权限</Text>
        <Button 
          className="mt-6 bg-slate-700 hover:bg-slate-600 text-white" 
          onClick={goBack}
        >
          返回首页
        </Button>
      </View>
    )
  }

  return (
    <View style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', paddingBottom: '60px', backgroundColor: '#F8FAFC', position: 'relative' }}>
      {/* 顶部导航 */}
      <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', padding: '16px', background: 'linear-gradient(to right, #1E293B, #334155)' }}>
        <View onClick={goBack} style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(51,65,85,0.5)' }}>
          <ArrowLeft size={22} color="#ffffff" />
        </View>
        <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginLeft: '12px', gap: '8px' }}>
          <Shield size={24} color="#60A5FA" />
          <Text className="block text-white text-xl font-bold">管理后台</Text>
        </View>
        <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', backgroundColor: 'rgba(245,158,11,0.2)', padding: '4px 12px', borderRadius: '9999px' }}>
          <Crown size={16} color="#FCD34D" />
          <Text className="block text-amber-300 text-sm ml-1">管理员</Text>
        </View>
      </View>

      {/* Tab 导航 - 大按钮样式 */}
      <View style={{ display: 'flex', flexDirection: 'row', backgroundColor: '#ffffff', padding: '12px 16px', gap: '8px' }}>
        <View 
          onClick={() => setActiveTab('stats')}
          style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
            flex: 1, padding: '12px', borderRadius: '12px',
            backgroundColor: activeTab === 'stats' ? '#3B82F6' : '#F1F5F9'
          }}
        >
          <ChartBarBig size={24} color={activeTab === 'stats' ? '#ffffff' : '#64748B'} />
          <Text style={{ marginTop: '4px', fontWeight: '500', color: activeTab === 'stats' ? '#ffffff' : '#64748B' }}>
            数据统计
          </Text>
        </View>
        <View 
          onClick={() => setActiveTab('users')}
          style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
            flex: 1, padding: '12px', borderRadius: '12px',
            backgroundColor: activeTab === 'users' ? '#10B981' : '#F1F5F9'
          }}
        >
          <Users size={24} color={activeTab === 'users' ? '#ffffff' : '#64748B'} />
          <Text style={{ marginTop: '4px', fontWeight: '500', color: activeTab === 'users' ? '#ffffff' : '#64748B' }}>
            用户管理
          </Text>
        </View>
        <View 
          onClick={() => setActiveTab('knowledge')}
          style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
            flex: 1, padding: '12px', borderRadius: '12px',
            backgroundColor: activeTab === 'knowledge' ? '#F59E0B' : '#F1F5F9'
          }}
        >
          <Database size={24} color={activeTab === 'knowledge' ? '#ffffff' : '#64748B'} />
          <Text style={{ marginTop: '4px', fontWeight: '500', color: activeTab === 'knowledge' ? '#ffffff' : '#64748B' }}>
            知识库
          </Text>
        </View>
      </View>

      <ScrollView scrollY style={{ flex: 1, padding: '16px' }}>
        {/* 统计面板 */}
        {activeTab === 'stats' && (
          <View className="flex flex-col gap-4">
            {stats && (
              <>
                {/* 核心数据 - 2x2 网格 */}
                <View className="grid grid-cols-2 gap-3">
                  <Card className="shadow-lg border-0 bg-gradient-to-br from-blue-500 to-blue-600">
                    <CardContent className="p-4 flex flex-col items-center">
                      <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                        <Users size={28} color="#ffffff" />
                      </View>
                      <Text className="block text-3xl font-bold text-white mt-2">{stats.userCount}</Text>
                      <Text className="block text-blue-100 text-sm">注册用户</Text>
                    </CardContent>
                  </Card>
                  
                  <Card className="shadow-lg border-0 bg-gradient-to-br from-red-500 to-red-600">
                    <CardContent className="p-4 flex flex-col items-center">
                      <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                        <CircleAlert size={28} color="#ffffff" />
                      </View>
                      <Text className="block text-3xl font-bold text-white mt-2">{stats.hazardCount}</Text>
                      <Text className="block text-red-100 text-sm">隐患记录</Text>
                    </CardContent>
                  </Card>
                  
                  <Card className="shadow-lg border-0 bg-gradient-to-br from-emerald-500 to-emerald-600">
                    <CardContent className="p-4 flex flex-col items-center">
                      <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                        <Shield size={28} color="#ffffff" />
                      </View>
                      <Text className="block text-3xl font-bold text-white mt-2">{stats.trainingCount}</Text>
                      <Text className="block text-emerald-100 text-sm">培训记录</Text>
                    </CardContent>
                  </Card>
                  
                  <Card className="shadow-lg border-0 bg-gradient-to-br from-amber-500 to-amber-600">
                    <CardContent className="p-4 flex flex-col items-center">
                      <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                        <FileText size={28} color="#ffffff" />
                      </View>
                      <Text className="block text-3xl font-bold text-white mt-2">{stats.knowledgeCount}</Text>
                      <Text className="block text-amber-100 text-sm">知识库文件</Text>
                    </CardContent>
                  </Card>
                </View>

                {/* 今日数据 */}
                <Card className="shadow-lg border-0 bg-white">
                  <CardContent className="p-5">
                    <View className="flex flex-row items-center gap-2 mb-4">
                      <TrendingUp size={20} color="#3B82F6" />
                      <Text className="block text-slate-800 font-bold text-lg">今日数据</Text>
                    </View>
                    <View className="flex flex-row justify-around">
                      <View className="flex flex-col items-center bg-blue-50 px-4 py-3 rounded-xl">
                        <MessageSquare size={24} color="#3B82F6" />
                        <Text className="block text-2xl font-bold text-blue-600 mt-1">{stats.todayChatCount}</Text>
                        <Text className="block text-slate-500 text-sm">对话次数</Text>
                      </View>
                      <View className="flex flex-col items-center bg-purple-50 px-4 py-3 rounded-xl">
                        <TrendingUp size={24} color="#9333EA" />
                        <Text className="block text-2xl font-bold text-purple-600 mt-1">{stats.totalCreditsConsumed}</Text>
                        <Text className="block text-slate-500 text-sm">积分消耗</Text>
                      </View>
                      <View className="flex flex-col items-center bg-orange-50 px-4 py-3 rounded-xl">
                        <Shield size={24} color="#EA580C" />
                        <Text className="block text-2xl font-bold text-orange-600 mt-1">{stats.rectificationCount}</Text>
                        <Text className="block text-slate-500 text-sm">整改记录</Text>
                      </View>
                    </View>
                  </CardContent>
                </Card>

                {/* 快捷入口 */}
                <Card className="shadow-lg border-0 bg-white">
                  <CardContent className="p-5">
                    <View className="flex flex-row items-center gap-2 mb-4">
                      <FileText size={20} color="#64748B" />
                      <Text className="block text-slate-800 font-bold text-lg">快捷管理</Text>
                    </View>
                    <View className="flex flex-col gap-3">
                      <View 
                        className="flex flex-row items-center bg-blue-50 px-4 py-3 rounded-xl"
                        onClick={() => Taro.navigateTo({ url: '/pages/admin-feedback/index' })}
                      >
                        <MessageSquare size={24} color="#3B82F6" />
                        <Text className="ml-3 text-slate-800 font-medium">用户反馈管理</Text>
                        <Text className="ml-auto text-xs text-slate-500">查看投诉建议</Text>
                      </View>
                      <View 
                        className="flex flex-row items-center bg-emerald-50 px-4 py-3 rounded-xl"
                        onClick={() => Taro.navigateTo({ url: '/pages/admin-exemption/index' })}
                      >
                        <FileCheck size={24} color="#10B981" />
                        <Text className="ml-3 text-slate-800 font-medium">免责条款管理</Text>
                        <Text className="ml-auto text-xs text-slate-500">发布免责声明</Text>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              </>
            )}
            
            {!stats && (
              <View className="flex flex-col items-center justify-center py-12">
                <View className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center">
                  <ChartBarBig size={32} color="#94A3B8" />
                </View>
                <Text className="block text-slate-500 mt-4">正在加载统计数据...</Text>
              </View>
            )}
          </View>
        )}

        {/* 用户管理面板 */}
        {activeTab === 'users' && (
          <View className="flex flex-col gap-4">
            {/* 搜索框 */}
            <Card className="shadow-lg border-0 bg-white">
              <CardContent className="p-4">
                <View className="flex flex-row gap-3 items-center">
                  <View className="flex-1 bg-slate-100 rounded-xl px-4 py-2">
                    <Input
                      className="w-full bg-transparent text-slate-700"
                      placeholder="搜索用户昵称..."
                      value={searchKeyword}
                      onInput={(e) => setSearchKeyword(e.detail.value)}
                    />
                  </View>
                  <Button 
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 rounded-xl"
                    onClick={handleSearchUser}
                  >
                    <Search size={18} color="#ffffff" />
                  </Button>
                </View>
              </CardContent>
            </Card>

            {/* 用户列表 */}
            <View className="flex flex-col gap-3">
              {users.map(user => (
                <Card key={user.id} className="shadow-lg border-0 bg-white">
                  <CardContent className="p-4">
                    <View className="flex flex-row items-center">
                      {/* 头像 */}
                      <View className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center shadow-md">
                        {user.avatar_url ? (
                          <Image src={user.avatar_url} className="w-12 h-12 rounded-full" />
                        ) : (
                          <Users size={24} color="#ffffff" />
                        )}
                      </View>
                      
                      {/* 用户信息 */}
                      <View className="flex flex-col ml-3 flex-1">
                        <View className="flex flex-row items-center gap-2">
                          <Text className="block text-slate-800 font-bold">{user.nick_name || '未命名用户'}</Text>
                          {user.is_admin && (
                            <View className="flex flex-row items-center bg-amber-100 px-2 py-1 rounded-full">
                              <Crown size={12} color="#F59E0B" />
                              <Text className="block text-amber-700 text-xs ml-1">管理员</Text>
                            </View>
                          )}
                        </View>
                        <View className="flex flex-row items-center mt-1 gap-2">
                          <View className="flex flex-row items-center bg-emerald-100 px-2 py-1 rounded">
                            <Gift size={14} color="#10B981" />
                            <Text className="block text-emerald-700 text-sm ml-1">{user.balance} 积分</Text>
                          </View>
                        </View>
                      </View>
                      
                      {/* 操作按钮 */}
                      <View className="flex flex-row gap-2">
                        <View 
                          onClick={() => handleSetAdmin(user.id, user.is_admin)}
                          className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl ${
                            user.is_admin ? 'bg-red-100 active:bg-red-200' : 'bg-amber-100 active:bg-amber-200'
                          }`}
                        >
                          {user.is_admin ? (
                            <Shield size={20} color="#EF4444" />
                          ) : (
                            <Crown size={20} color="#F59E0B" />
                          )}
                          <Text className={`block text-xs mt-1 ${user.is_admin ? 'text-red-600' : 'text-amber-600'}`}>
                            {user.is_admin ? '取消' : '设管'}
                          </Text>
                        </View>
                        <View 
                          onClick={() => handleGiftCredits(user.id)}
                          className="flex flex-col items-center justify-center bg-emerald-100 active:bg-emerald-200 px-3 py-2 rounded-xl"
                        >
                          <Gift size={20} color="#10B981" />
                          <Text className="block text-emerald-600 text-xs mt-1">赠积分</Text>
                        </View>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              ))}
              
              {users.length === 0 && (
                <View className="flex flex-col items-center justify-center py-12">
                  <View className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center">
                    <Users size={32} color="#94A3B8" />
                  </View>
                  <Text className="block text-slate-500 mt-4">暂无用户数据</Text>
                </View>
              )}
            </View>

            {/* 分页 */}
            {userTotal > 20 && (
              <View className="flex flex-row justify-center gap-4 py-4">
                <Button 
                  className="bg-slate-200 text-slate-700"
                  size="sm" 
                  disabled={userPage <= 1}
                  onClick={() => setUserPage(userPage - 1)}
                >
                  上一页
                </Button>
                <Text className="block text-slate-600 font-medium">{userPage} / {Math.ceil(userTotal / 20)}</Text>
                <Button 
                  className="bg-slate-200 text-slate-700"
                  size="sm"
                  disabled={userPage >= Math.ceil(userTotal / 20)}
                  onClick={() => setUserPage(userPage + 1)}
                >
                  下一页
                </Button>
              </View>
            )}
          </View>
        )}

        {/* 知识库管理面板 */}
        {activeTab === 'knowledge' && (
          <View className="flex flex-col gap-4">
            {/* 上传按钮 */}
            <Card className="shadow-lg border-0 bg-gradient-to-r from-amber-500 to-amber-600">
              <CardContent className="p-5">
                <View 
                  onClick={handleUploadKnowledge}
                  className="flex flex-col items-center justify-center"
                >
                  <View className="w-14 h-14 rounded-full bg-white bg-opacity-20 flex items-center justify-center shadow-lg">
                    <Upload size={28} color="#ffffff" />
                  </View>
                  <Text className="block text-white font-bold text-lg mt-3">点击上传文件</Text>
                  <Text className="block text-amber-100 text-sm mt-1">支持 PDF / Word / TXT / Excel</Text>
                </View>
              </CardContent>
            </Card>

            {/* 文件列表 */}
            <Card className="shadow-lg border-0 bg-white">
              <CardContent className="p-4">
                <View className="flex flex-row items-center gap-2 mb-4">
                  <Database size={20} color="#F59E0B" />
                  <Text className="block text-slate-800 font-bold text-lg">知识库文件</Text>
                  <View className="flex flex-row items-center bg-amber-100 px-2 py-1 rounded-full ml-auto">
                    <FileText size={14} color="#F59E0B" />
                    <Text className="block text-amber-700 text-sm ml-1">{knowledgeFiles.length} 个</Text>
                  </View>
                </View>
                
                <View className="flex flex-col gap-2">
                  {knowledgeFiles.map(file => (
                    <View key={file.id} className="flex flex-row items-center justify-between bg-slate-50 rounded-xl p-4">
                      <View className="flex flex-row items-center gap-3">
                        <View className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                          <FileText size={20} color="#F59E0B" />
                        </View>
                        <View className="flex flex-col">
                          <Text className="block text-slate-800 font-medium">{file.filename}</Text>
                          <View className="flex flex-row items-center gap-2 mt-1">
                            <View className="bg-blue-100 px-2 py-1 rounded">
                              <Text className="block text-blue-700 text-xs">{file.category}</Text>
                            </View>
                            <Text className="block text-slate-400 text-xs">{file.createdAt}</Text>
                          </View>
                        </View>
                      </View>
                      <View 
                        onClick={() => handleDeleteFile(file.id)} 
                        className="flex flex-col items-center justify-center bg-red-100 active:bg-red-200 px-3 py-2 rounded-xl"
                      >
                        <Trash2 size={18} color="#EF4444" />
                        <Text className="block text-red-600 text-xs mt-1">删除</Text>
                      </View>
                    </View>
                  ))}
                  
                  {knowledgeFiles.length === 0 && (
                    <View className="flex flex-col items-center justify-center py-8">
                      <View className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center">
                        <Database size={28} color="#94A3B8" />
                      </View>
                      <Text className="block text-slate-500 mt-3">暂无知识库文件</Text>
                      <Text className="block text-slate-400 text-sm mt-1">点击上方按钮上传</Text>
                    </View>
                  )}
                </View>
              </CardContent>
            </Card>
          </View>
        )}
      </ScrollView>

      {/* 积分赠送弹窗 */}
      {showGiftModal && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <View style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '320px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
            <View className="flex flex-col items-center mb-5">
              <View style={{ width: '56px', height: '56px', borderRadius: '28px', backgroundColor: '#D1FAE5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Gift size={28} color="#10B981" />
              </View>
              <Text className="block text-slate-800 text-lg font-bold mt-3">赠送积分</Text>
            </View>
            <View style={{ backgroundColor: '#F1F5F9', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
              <Input
                style={{ width: '100%', backgroundColor: 'transparent', textAlign: 'center', fontSize: '24px', fontWeight: 'bold', color: '#334155' }}
                type="number"
                placeholder="请输入积分数量"
                value={giftAmount}
                onInput={(e) => setGiftAmount(e.detail.value)}
              />
            </View>
            <View style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
              <View style={{ flex: 1 }}>
                <Button 
                  style={{ backgroundColor: '#E2E8F0', color: '#475569', borderRadius: '12px', width: '100%' }}
                  variant="outline" 
                  onClick={() => setShowGiftModal(false)}
                >
                  取消
                </Button>
              </View>
              <View style={{ flex: 1 }}>
                <Button 
                  style={{ backgroundColor: '#10B981', color: '#ffffff', borderRadius: '12px', width: '100%' }}
                  onClick={confirmGiftCredits}
                >
                  确认赠送
                </Button>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* 管理员设置弹窗 */}
      {showAdminModal && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <View style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '320px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
            <View className="flex flex-col items-center mb-5">
              <View style={{ width: '56px', height: '56px', borderRadius: '28px', backgroundColor: adminCurrentStatus ? '#FEE2E2' : '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {adminCurrentStatus ? (
                  <Shield size={28} color="#EF4444" />
                ) : (
                  <Crown size={28} color="#F59E0B" />
                )}
              </View>
              <Text className="block text-slate-800 text-lg font-bold mt-3">
                {adminCurrentStatus ? '取消管理员' : '设为管理员'}
              </Text>
            </View>
            <Text className="block text-slate-600 text-center mb-5">
              {adminCurrentStatus 
                ? '该用户将失去管理员权限' 
                : '该用户将获得管理员权限，可以管理知识库和用户'}
            </Text>
            <View style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
              <View style={{ flex: 1 }}>
                <Button 
                  style={{ backgroundColor: '#E2E8F0', color: '#475569', borderRadius: '12px', width: '100%' }}
                  variant="outline" 
                  onClick={() => setShowAdminModal(false)}
                >
                  取消
                </Button>
              </View>
              <View style={{ flex: 1 }}>
                <Button 
                  style={{ backgroundColor: adminCurrentStatus ? '#EF4444' : '#F59E0B', color: '#ffffff', borderRadius: '12px', width: '100%' }}
                  onClick={confirmSetAdmin}
                >
                  {adminCurrentStatus ? '确认取消' : '确认设置'}
                </Button>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}