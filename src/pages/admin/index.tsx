import { View, Text, ScrollView, Image } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  ArrowLeft, Users, FileText, ChartBarBig, Upload, Trash2, 
  Shield, Search, Gift, Crown, CircleAlert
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
  
  // 统计数据
  const [stats, setStats] = useState<Statistics | null>(null)
  
  // 用户列表
  const [users, setUsers] = useState<UserItem[]>([])
  const [userPage, setUserPage] = useState(1)
  const [userTotal, setUserTotal] = useState(0)
  const [searchKeyword, setSearchKeyword] = useState('')
  
  // 知识库文件
  const [knowledgeFiles, setKnowledgeFiles] = useState<any[]>([])
  
  // 积分赠送弹窗
  const [showGiftModal, setShowGiftModal] = useState(false)
  const [giftUserId, setGiftUserId] = useState('')
  const [giftAmount, setGiftAmount] = useState('')
  
  // 设置管理员弹窗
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

  // 检查管理员身份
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

  // 获取统计数据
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

  // 获取用户列表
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

  // 搜索用户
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

  // 设置管理员
  const handleSetAdmin = async (targetUserId: string, currentIsAdmin: boolean) => {
    setAdminUserId(targetUserId)
    setAdminCurrentStatus(currentIsAdmin)
    setShowAdminModal(true)
  }

  // 确认设置管理员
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

  // 赠送积分
  const handleGiftCredits = async (targetUserId: string) => {
    setGiftUserId(targetUserId)
    setGiftAmount('')
    setShowGiftModal(true)
  }

  // 确认赠送积分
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

  // 获取知识库文件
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

  // 上传知识库文件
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

  // 删除知识库文件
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
      <View className="flex items-center justify-center h-full bg-gray-50">
        <Text className="block text-gray-500">正在验证管理员权限...</Text>
      </View>
    )
  }

  if (!isAdmin) {
    return (
      <View className="flex flex-col items-center justify-center h-full bg-gray-50">
        <CircleAlert size={48} color="#EF4444" />
        <Text className="block text-gray-700 text-lg mt-4">需要管理员权限</Text>
        <Button className="mt-4" onClick={goBack}>返回</Button>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部导航 */}
      <View className="flex flex-row items-center px-4 py-3 bg-[#1E3A5F]">
        <View onClick={goBack} className="p-1">
          <ArrowLeft size={24} color="#ffffff" />
        </View>
        <Text className="block text-white text-lg font-medium ml-3">管理后台</Text>
        <View className="flex flex-row items-center ml-auto gap-1">
          <Crown size={18} color="#FFD700" />
          <Text className="block text-yellow-400 text-xs">管理员</Text>
        </View>
      </View>

      {/* Tab 切换 */}
      <View className="flex flex-row bg-white border-b border-gray-200">
        <View 
          onClick={() => setActiveTab('stats')}
          className={`flex flex-row items-center justify-center flex-1 py-3 ${activeTab === 'stats' ? 'border-b-2 border-[#1E3A5F]' : ''}`}
        >
          <ChartBarBig size={18} color={activeTab === 'stats' ? '#1E3A5F' : '#999'} />
          <Text className={`block ml-1 ${activeTab === 'stats' ? 'text-[#1E3A5F]' : 'text-gray-500'}`}>统计</Text>
        </View>
        <View 
          onClick={() => setActiveTab('users')}
          className={`flex flex-row items-center justify-center flex-1 py-3 ${activeTab === 'users' ? 'border-b-2 border-[#1E3A5F]' : ''}`}
        >
          <Users size={18} color={activeTab === 'users' ? '#1E3A5F' : '#999'} />
          <Text className={`block ml-1 ${activeTab === 'users' ? 'text-[#1E3A5F]' : 'text-gray-500'}`}>用户</Text>
        </View>
        <View 
          onClick={() => setActiveTab('knowledge')}
          className={`flex flex-row items-center justify-center flex-1 py-3 ${activeTab === 'knowledge' ? 'border-b-2 border-[#1E3A5F]' : ''}`}
        >
          <FileText size={18} color={activeTab === 'knowledge' ? '#1E3A5F' : '#999'} />
          <Text className={`block ml-1 ${activeTab === 'knowledge' ? 'text-[#1E3A5F]' : 'text-gray-500'}`}>知识库</Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-4 py-4">
        {/* 统计面板 */}
        {activeTab === 'stats' && (
          <View className="flex flex-col gap-4">
            {stats && (
              <>
                {/* 核心数据卡片 */}
                <View className="flex flex-row gap-3">
                  <Card className="flex-1 shadow-md">
                    <CardContent className="p-4 flex flex-col items-center">
                      <Users size={24} color="#1E3A5F" />
                      <Text className="block text-2xl font-bold text-[#1E3A5F] mt-2">{stats.userCount}</Text>
                      <Text className="block text-xs text-gray-500">用户总数</Text>
                    </CardContent>
                  </Card>
                  <Card className="flex-1 shadow-md">
                    <CardContent className="p-4 flex flex-col items-center">
                      <CircleAlert size={24} color="#EF4444" />
                      <Text className="block text-2xl font-bold text-[#1E3A5F] mt-2">{stats.hazardCount}</Text>
                      <Text className="block text-xs text-gray-500">隐患记录</Text>
                    </CardContent>
                  </Card>
                </View>

                <View className="flex flex-row gap-3">
                  <Card className="flex-1 shadow-md">
                    <CardContent className="p-4 flex flex-col items-center">
                      <Shield size={24} color="#10B981" />
                      <Text className="block text-2xl font-bold text-[#1E3A5F] mt-2">{stats.trainingCount}</Text>
                      <Text className="block text-xs text-gray-500">培训记录</Text>
                    </CardContent>
                  </Card>
                  <Card className="flex-1 shadow-md">
                    <CardContent className="p-4 flex flex-col items-center">
                      <FileText size={24} color="#F59E0B" />
                      <Text className="block text-2xl font-bold text-[#1E3A5F] mt-2">{stats.knowledgeCount}</Text>
                      <Text className="block text-xs text-gray-500">知识库文件</Text>
                    </CardContent>
                  </Card>
                </View>

                {/* 今日数据 */}
                <Card className="shadow-md">
                  <CardContent className="p-4">
                    <Text className="block text-[#1E3A5F] font-semibold mb-3">今日数据</Text>
                    <View className="flex flex-row justify-between">
                      <View className="flex flex-col">
                        <Text className="block text-xl font-bold">{stats.todayChatCount}</Text>
                        <Text className="block text-xs text-gray-500">对话次数</Text>
                      </View>
                      <View className="flex flex-col">
                        <Text className="block text-xl font-bold">{stats.totalCreditsConsumed}</Text>
                        <Text className="block text-xs text-gray-500">总积分消耗</Text>
                      </View>
                      <View className="flex flex-col">
                        <Text className="block text-xl font-bold">{stats.rectificationCount}</Text>
                        <Text className="block text-xs text-gray-500">整改记录</Text>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              </>
            )}
          </View>
        )}

        {/* 用户管理面板 */}
        {activeTab === 'users' && (
          <View className="flex flex-col gap-4">
            {/* 搜索框 */}
            <View className="flex flex-row gap-2 items-center">
              <View className="flex-1 bg-white rounded-lg px-3 py-2 border border-gray-200">
                <Input
                  className="w-full"
                  placeholder="搜索用户昵称或 openid"
                  value={searchKeyword}
                  onInput={(e) => setSearchKeyword(e.detail.value)}
                />
              </View>
              <Button size="sm" onClick={handleSearchUser}>
                <Search size={16} color="#1E3A5F" />
              </Button>
            </View>

            {/* 用户列表 */}
            <View className="flex flex-col gap-3">
              {users.map(user => (
                <Card key={user.id} className="shadow-md">
                  <CardContent className="p-4">
                    <View className="flex flex-row items-center justify-between">
                      <View className="flex flex-row items-center gap-3">
                        <View className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                          {user.avatar_url ? (
                            <Image src={user.avatar_url} className="w-10 h-10 rounded-full" />
                          ) : (
                            <Users size={20} color="#999" />
                          )}
                        </View>
                        <View className="flex flex-col">
                          <View className="flex flex-row items-center gap-2">
                            <Text className="block font-medium">{user.nick_name || '未命名用户'}</Text>
                            {user.is_admin && (
                              <View className="flex flex-row items-center gap-1 bg-yellow-100 px-2 py-1 rounded">
                                <Crown size={12} color="#F59E0B" />
                                <Text className="block text-xs text-yellow-600">管理员</Text>
                              </View>
                            )}
                          </View>
                          <Text className="block text-xs text-gray-500">积分: {user.balance}</Text>
                        </View>
                      </View>
                      
                      {/* 操作按钮 */}
                      <View className="flex flex-row gap-2">
                        <View 
                          onClick={() => handleSetAdmin(user.id, user.is_admin)}
                          className="p-2 rounded bg-gray-100"
                        >
                          {user.is_admin ? (
                            <Shield size={16} color="#EF4444" />
                          ) : (
                            <Crown size={16} color="#F59E0B" />
                          )}
                        </View>
                        <View 
                          onClick={() => handleGiftCredits(user.id)}
                          className="p-2 rounded bg-green-100"
                        >
                          <Gift size={16} color="#10B981" />
                        </View>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              ))}
              
              {users.length === 0 && (
                <View className="flex items-center justify-center py-8">
                  <Text className="block text-gray-400">暂无用户数据</Text>
                </View>
              )}
            </View>

            {/* 分页 */}
            {userTotal > 20 && (
              <View className="flex flex-row justify-center gap-4 py-4">
                <Button 
                  size="sm" 
                  disabled={userPage <= 1}
                  onClick={() => setUserPage(userPage - 1)}
                >
                  上一页
                </Button>
                <Text className="block text-gray-500">{userPage} / {Math.ceil(userTotal / 20)}</Text>
                <Button 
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
            <Card className="shadow-md">
              <CardContent className="p-4">
                <View className="flex flex-row items-center justify-between mb-4">
                  <View className="flex flex-row items-center gap-2">
                    <Shield size={20} color="#1E3A5F" />
                    <Text className="block text-[#1E3A5F] font-semibold">知识库文件</Text>
                  </View>
                  <Button size="sm" onClick={handleUploadKnowledge}>
                    <View className="flex flex-row items-center gap-1">
                      <Upload size={16} color="#1E3A5F" />
                      <Text>上传</Text>
                    </View>
                  </Button>
                </View>
                
                <Text className="block text-gray-500 text-xs mb-3">
                  管理员可上传法律法规、判定标准、模板文件
                </Text>

                <View className="flex flex-col gap-2">
                  {knowledgeFiles.map(file => (
                    <View key={file.id} className="flex flex-row items-center justify-between bg-gray-50 rounded-lg p-3">
                      <View className="flex flex-row items-center gap-2">
                        <FileText size={18} color="#1E3A5F" />
                        <View className="flex flex-col">
                          <Text className="block text-sm font-medium">{file.filename}</Text>
                          <Text className="block text-xs text-gray-500">{file.category} · {file.createdAt}</Text>
                        </View>
                      </View>
                      <View onClick={() => handleDeleteFile(file.id)} className="p-1">
                        <Trash2 size={18} color="#EF4444" />
                      </View>
                    </View>
                  ))}
                  
                  {knowledgeFiles.length === 0 && (
                    <View className="flex items-center justify-center py-4">
                      <Text className="block text-gray-400 text-sm">暂无文件</Text>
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
        <View style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <View className="bg-white rounded-lg p-4 w-80">
            <Text className="block text-lg font-bold text-center mb-4">赠送积分</Text>
            <View className="bg-gray-50 rounded-lg p-3 mb-4">
              <Input
                className="w-full"
                type="number"
                placeholder="请输入积分数量"
                value={giftAmount}
                onInput={(e) => setGiftAmount(e.detail.value)}
              />
            </View>
            <View className="flex flex-row gap-3">
              <Button className="flex-1" variant="outline" onClick={() => setShowGiftModal(false)}>取消</Button>
              <Button className="flex-1 bg-[#1E3A5F]" onClick={confirmGiftCredits}>确认赠送</Button>
            </View>
          </View>
        </View>
      )}

      {/* 设置管理员弹窗 */}
      {showAdminModal && (
        <View style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <View className="bg-white rounded-lg p-4 w-80">
            <Text className="block text-lg font-bold text-center mb-4">
              {adminCurrentStatus ? '取消管理员' : '设为管理员'}
            </Text>
            <Text className="block text-gray-600 text-center mb-4">
              确定{adminCurrentStatus ? '取消' : '设置'}该用户的管理员权限吗？
            </Text>
            <View className="flex flex-row gap-3">
              <Button className="flex-1" variant="outline" onClick={() => setShowAdminModal(false)}>取消</Button>
              <Button className="flex-1 bg-[#1E3A5F]" onClick={confirmSetAdmin}>确认</Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}