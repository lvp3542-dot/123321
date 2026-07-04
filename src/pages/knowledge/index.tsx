import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, FileText, Upload, Trash2, Shield, Lock } from 'lucide-react-taro'
import { Network } from '@/network'

// 知识库文档
interface KnowledgeFile {
  id: string
  filename: string
  fileType: string
  category: string
  createdAt: string
  isAdminOnly?: boolean
}

export default function KnowledgePage() {
  const [adminFiles, setAdminFiles] = useState<KnowledgeFile[]>([])
  const [userFiles, setUserFiles] = useState<KnowledgeFile[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    checkAdminStatus()
    fetchKnowledgeFiles()
  }, [])

  // 检查管理员身份
  const checkAdminStatus = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return
    
    try {
      const res = await Network.request({
        url: `/api/auth/check-admin?userId=${userId}`,
        method: 'GET'
      })
      if (res.data?.data?.isAdmin) {
        setIsAdmin(true)
      }
    } catch (error) {
      console.error('检查管理员状态失败:', error)
    }
  }

  const fetchKnowledgeFiles = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/knowledge/files',
        method: 'GET'
      })
      if (res.data?.data) {
        // 分离主知识库和用户知识库
        const allFiles = res.data.data
        setAdminFiles(allFiles.filter(f => f.isAdminOnly))
        setUserFiles(allFiles.filter(f => !f.isAdminOnly))
      }
    } catch (error) {
      console.error('获取知识库文件失败:', error)
      // 使用默认数据
      setAdminFiles([
        { id: '1', filename: '重大隐患判定标准.pdf', fileType: 'pdf', category: '判定标准', createdAt: '2025-01-15', isAdminOnly: true },
        { id: '2', filename: '煤矿安全法律法规.doc', fileType: 'doc', category: '法律法规', createdAt: '2025-01-10', isAdminOnly: true },
        { id: '3', filename: '安全报告模板.txt', fileType: 'txt', category: '模板', createdAt: '2025-01-05', isAdminOnly: true }
      ])
    }
    setLoading(false)
  }

  // 上传到主知识库（仅管理员）
  const handleAdminUpload = () => {
    if (!isAdmin) {
      Taro.showToast({ title: '仅管理员可上传', icon: 'none' })
      return
    }
    handleUpload(true)
  }

  // 上传到用户知识库（所有人）
  const handleUserUpload = () => {
    handleUpload(false)
  }

  const handleUpload = (isAdminLibrary: boolean) => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }

    Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx'],
      success: async (res) => {
        const file = res.tempFiles[0]
        Taro.showLoading({ title: '上传中...' })
        
        try {
          const uploadRes = await Network.uploadFile({
            url: '/api/knowledge/upload',
            filePath: file.path,
            name: 'file',
            formData: {
              userId,
              category: isAdminLibrary ? '法律法规' : '用户上传',
              isAdminOnly: isAdminLibrary ? 'true' : 'false'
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
          console.error('上传失败:', error)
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

  const handleDelete = async (fileId: string, isAdminFile: boolean) => {
    // 主知识库文件只有管理员可删除
    if (isAdminFile && !isAdmin) {
      Taro.showToast({ title: '仅管理员可删除', icon: 'none' })
      return
    }

    const confirmed = await Taro.showModal({
      title: '确认删除',
      content: '删除后无法恢复，是否继续？'
    })
    
    if (!confirmed.confirm) return

    try {
      const res = await Network.request({
        url: `/api/knowledge/files/${fileId}`,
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

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部导航 */}
      <View className="flex flex-row items-center px-4 py-3 bg-[#1E3A5F]">
        <View onClick={goBack} className="p-1">
          <ArrowLeft size={24} color="#ffffff" />
        </View>
        <Text className="block text-white text-lg font-medium ml-3">知识库管理</Text>
      </View>

      <ScrollView className="flex-1 px-4 py-4">
        {loading ? (
          <View className="flex items-center justify-center py-8">
            <Text className="block text-gray-500">加载中...</Text>
          </View>
        ) : (
          <View className="flex flex-col gap-6">
            {/* 主知识库（管理员专属） */}
            <Card className="shadow-md">
              <CardContent className="p-4">
                <View className="flex flex-row items-center justify-between mb-4">
                  <View className="flex flex-row items-center gap-2">
                    <Shield size={20} color="#1E3A5F" />
                    <Text className="block text-[#1E3A5F] font-semibold">主知识库</Text>
                    {!isAdmin && <Lock size={16} color="#999" />}
                  </View>
                  {isAdmin && (
                    <Button size="sm" onClick={handleAdminUpload}>
                      <View className="flex flex-row items-center gap-1">
                        <Upload size={16} color="#1E3A5F" />
                        <Text>上传</Text>
                      </View>
                    </Button>
                  )}
                </View>
                
                <Text className="block text-gray-500 text-xs mb-3">
                  {isAdmin ? '管理员可上传法律法规、判定标准、模板' : '仅管理员可管理，机器人自动调用'}
                </Text>

                {/* 文件列表 */}
                <View className="flex flex-col gap-2">
                  {adminFiles.map(file => (
                    <View key={file.id} className="flex flex-row items-center justify-between bg-gray-50 rounded-lg p-3">
                      <View className="flex flex-row items-center gap-2">
                        <FileText size={18} color="#1E3A5F" />
                        <View className="flex flex-col">
                          <Text className="block text-sm font-medium">{file.filename}</Text>
                          <Text className="block text-xs text-gray-500">{file.category} · {file.createdAt}</Text>
                        </View>
                      </View>
                      {isAdmin && (
                        <View onClick={() => handleDelete(file.id, true)} className="p-1">
                          <Trash2 size={18} color="#EF4444" />
                        </View>
                      )}
                    </View>
                  ))}
                  {adminFiles.length === 0 && (
                    <View className="flex items-center justify-center py-4">
                      <Text className="block text-gray-400 text-sm">暂无文件</Text>
                    </View>
                  )}
                </View>
              </CardContent>
            </Card>

            {/* 用户知识库（公开） */}
            <Card className="shadow-md">
              <CardContent className="p-4">
                <View className="flex flex-row items-center justify-between mb-4">
                  <View className="flex flex-row items-center gap-2">
                    <FileText size={20} color="#666" />
                    <Text className="block text-gray-700 font-semibold">用户上传区</Text>
                  </View>
                  <Button size="sm" onClick={handleUserUpload}>
                    <View className="flex flex-row items-center gap-1">
                      <Upload size={16} color="#1E3A5F" />
                      <Text>上传</Text>
                    </View>
                  </Button>
                </View>
                
                <Text className="block text-gray-500 text-xs mb-3">
                  用户上传的文件，机器人自动识别并存储
                </Text>

                {/* 文件列表 */}
                <View className="flex flex-col gap-2">
                  {userFiles.map(file => (
                    <View key={file.id} className="flex flex-row items-center justify-between bg-gray-50 rounded-lg p-3">
                      <View className="flex flex-row items-center gap-2">
                        <FileText size={18} color="#666" />
                        <View className="flex flex-col">
                          <Text className="block text-sm font-medium">{file.filename}</Text>
                          <Text className="block text-xs text-gray-500">{file.category} · {file.createdAt}</Text>
                        </View>
                      </View>
                      <View onClick={() => handleDelete(file.id, false)} className="p-1">
                        <Trash2 size={18} color="#EF4444" />
                      </View>
                    </View>
                  ))}
                  {userFiles.length === 0 && (
                    <View className="flex items-center justify-center py-4">
                      <Text className="block text-gray-400 text-sm">暂无文件</Text>
                    </View>
                  )}
                </View>
              </CardContent>
            </Card>

            {/* 提示说明 */}
            <View className="flex flex-col items-center py-4">
              <Text className="block text-gray-400 text-xs text-center">
                主知识库供机器人调用法律法规、判定标准{'\n'}
                用户上传区存储您上传的文件
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  )
}