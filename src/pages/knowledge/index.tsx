import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, FileText, Upload, Trash2, Shield, Lock, CircleCheck, CircleX } from 'lucide-react-taro'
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

// 上传进度
interface UploadProgress {
  filename: string
  status: 'pending' | 'uploading' | 'success' | 'error'
  message?: string
}

export default function KnowledgePage() {
  const [adminFiles, setAdminFiles] = useState<KnowledgeFile[]>([])
  const [userFiles, setUserFiles] = useState<KnowledgeFile[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const currentUploadType = useRef<boolean>(false) // true = 主知识库, false = 用户知识库

  // 判断是否在小程序环境
  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  useEffect(() => {
    checkAdminStatus()
    fetchKnowledgeFiles()
    
    // H5 端创建隐藏的文件输入框（支持多选）
    if (!isMiniApp) {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.pdf,.doc,.docx,.txt,.xls,.xlsx'
      input.multiple = true // 支持多选
      input.style.display = 'none'
      input.onchange = handleFileInputChange
      document.body.appendChild(input)
      fileInputRef.current = input
    }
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
      console.log('管理员状态检查:', res.data)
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
      console.log('知识库文件:', res.data)
      if (res.data?.data) {
        const allFiles = res.data.data
        setAdminFiles(allFiles.filter(f => f.isAdminOnly))
        setUserFiles(allFiles.filter(f => !f.isAdminOnly))
      }
    } catch (error) {
      console.error('获取知识库文件失败:', error)
    }
    setLoading(false)
  }

  // H5 端批量文件选择处理
  const handleFileInputChange = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const files = input.files
    if (!files || files.length === 0) return
    
    console.log('H5 批量选择文件:', files.length, '个')
    
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }

    // 初始化上传进度
    const progressList: UploadProgress[] = Array.from(files).map(f => ({
      filename: f.name,
      status: 'pending'
    }))
    setUploadProgress(progressList)
    setUploading(true)

    // 批量上传
    let successCount = 0
    let errorCount = 0
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      // 更新状态为上传中
      setUploadProgress(prev => prev.map((p, idx) => 
        idx === i ? { ...p, status: 'uploading' } : p
      ))

      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('userId', userId)
        formData.append('category', currentUploadType.current ? '法律法规' : '用户上传')
        formData.append('isAdminOnly', currentUploadType.current ? 'true' : 'false')

        const response = await fetch('/api/knowledge/upload', {
          method: 'POST',
          body: formData
        })

        const result = await response.json()
        console.log(`上传 ${file.name}:`, result)
        
        if (result?.code === 200) {
          successCount++
          setUploadProgress(prev => prev.map((p, idx) => 
            idx === i ? { ...p, status: 'success' } : p
          ))
        } else {
          errorCount++
          setUploadProgress(prev => prev.map((p, idx) => 
            idx === i ? { ...p, status: 'error', message: result?.msg || '失败' } : p
          ))
        }
      } catch (error) {
        errorCount++
        setUploadProgress(prev => prev.map((p, idx) => 
          idx === i ? { ...p, status: 'error', message: '上传失败' } : p
        ))
      }
    }

    // 显示完成提示
    Taro.showToast({ 
      title: `上传完成：成功${successCount}个，失败${errorCount}个`, 
      icon: 'none',
      duration: 3000
    })

    // 刷新文件列表
    fetchKnowledgeFiles()
    
    // 清空 input 以便再次选择
    input.value = ''
    
    // 3秒后清除进度显示
    setTimeout(() => {
      setUploading(false)
      setUploadProgress([])
    }, 3000)
  }

  // 小程序端批量上传
  const handleMiniAppUpload = async (isAdminLibrary: boolean) => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }

    Taro.chooseMessageFile({
      count: 100, // 支持最多100个文件
      type: 'file',
      extension: ['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx'],
      success: async (res) => {
        const files = res.tempFiles
        console.log('小程序批量选择文件:', files.length, '个')
        
        // 初始化上传进度
        const progressList: UploadProgress[] = files.map(f => ({
          filename: f.name || f.path.split('/').pop() || '未知文件',
          status: 'pending'
        }))
        setUploadProgress(progressList)
        setUploading(true)

        let successCount = 0
        let errorCount = 0
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          
          // 更新状态为上传中
          setUploadProgress(prev => prev.map((p, idx) => 
            idx === i ? { ...p, status: 'uploading' } : p
          ))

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
            console.log(`上传 ${file.name}:`, response)
            
            if (response?.code === 200) {
              successCount++
              setUploadProgress(prev => prev.map((p, idx) => 
                idx === i ? { ...p, status: 'success' } : p
              ))
            } else {
              errorCount++
              setUploadProgress(prev => prev.map((p, idx) => 
                idx === i ? { ...p, status: 'error', message: response?.msg || '失败' } : p
              ))
            }
          } catch (error) {
            errorCount++
            setUploadProgress(prev => prev.map((p, idx) => 
              idx === i ? { ...p, status: 'error', message: '上传失败' } : p
            ))
          }
        }

        Taro.showToast({ 
          title: `上传完成：成功${successCount}个，失败${errorCount}个`, 
          icon: 'none',
          duration: 3000
        })

        fetchKnowledgeFiles()
        
        setTimeout(() => {
          setUploading(false)
          setUploadProgress([])
        }, 3000)
      },
      fail: (err) => {
        console.error('选择文件失败:', err)
        Taro.showToast({ title: '选择文件失败', icon: 'none' })
      }
    })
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

    currentUploadType.current = isAdminLibrary

    if (isMiniApp) {
      handleMiniAppUpload(isAdminLibrary)
    } else {
      // H5 端：触发隐藏的 file input
      if (fileInputRef.current) {
        fileInputRef.current.click()
      }
    }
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

    const userId = Taro.getStorageSync('userId')
    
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

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部导航 */}
      <View className="flex flex-row items-center px-4 py-3 bg-[#1E3A5F]">
        <View onClick={goBack} className="p-1">
          <ArrowLeft size={24} color="#ffffff" />
        </View>
        <Text className="block text-white text-lg font-medium ml-3">知识库管理</Text>
      </View>

      {/* 上传进度面板 */}
      {uploading && (
        <View className="px-4 py-3 bg-blue-50 border-b border-blue-100">
          <Text className="block text-blue-600 font-medium mb-2">批量上传进度</Text>
          <ScrollView scrollY className="max-h-40">
            {uploadProgress.map((p, idx) => (
              <View key={idx} className="flex flex-row items-center gap-2 py-1">
                {p.status === 'pending' && <Text className="text-gray-400">○</Text>}
                {p.status === 'uploading' && <Text className="text-blue-500">◐</Text>}
                {p.status === 'success' && <CircleCheck size={16} color="#22C55E" />}
                {p.status === 'error' && <CircleX size={16} color="#EF4444" />}
                <Text className={`block text-sm ${p.status === 'error' ? 'text-red-500' : ''}`}>
                  {p.filename}
                </Text>
                {p.message && <Text className="text-xs text-red-400">{p.message}</Text>}
              </View>
            ))}
          </ScrollView>
        </View>
      )}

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
                        <Text>批量上传</Text>
                      </View>
                    </Button>
                  )}
                </View>
                
                <Text className="block text-gray-500 text-xs mb-3">
                  {isAdmin ? '管理员可批量上传法律法规、判定标准、模板（支持多选）' : '仅管理员可管理，机器人自动调用'}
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
                      <Text>批量上传</Text>
                    </View>
                  </Button>
                </View>
                
                <Text className="block text-gray-500 text-xs mb-3">
                  用户可批量上传文件（支持多选），机器人自动识别并存储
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
                点击上传按钮可一次性选择多个文件{'\n'}
                支持 PDF、Word、TXT、Excel 格式
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  )
}