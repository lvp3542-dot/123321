import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, FileText, Upload, Trash2, FolderOpen, CircleCheck, CircleX, ChevronDown, ChevronRight } from 'lucide-react-taro'
import { Network } from '@/network'

// 知识库分类
const CATEGORIES = [
  { key: '法律法规', label: '法律法规', desc: '安全生产法、煤矿安全规程等' },
  { key: '编写模板', label: '编写模板', desc: '报告模板、记录模板等' },
  { key: '行业标准', label: '行业标准', desc: '技术标准、操作规范等' },
  { key: '其他', label: '其他', desc: '其他参考资料' }
]

// 知识库文档
interface KnowledgeFile {
  id: string
  filename: string
  fileType: string
  category: string
  createdAt: string
  contentPreview?: string
}

// 上传进度
interface UploadProgress {
  filename: string
  status: 'pending' | 'uploading' | 'success' | 'error'
  message?: string
}

export default function KnowledgePage() {
  const [files, setFiles] = useState<KnowledgeFile[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({})
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const currentCategory = useRef<string>('法律法规')

  // 判断是否在小程序环境
  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  useEffect(() => {
    fetchKnowledgeFiles()
    
    // H5 端创建隐藏的文件输入框（支持多选）
    if (!isMiniApp) {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.pdf,.doc,.docx,.txt,.xls,.xlsx'
      input.multiple = true
      input.style.display = 'none'
      input.onchange = handleFileInputChange
      document.body.appendChild(input)
      fileInputRef.current = input
    }
  }, [])

  const fetchKnowledgeFiles = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/knowledge/files',
        method: 'GET'
      })
      console.log('知识库文件:', res.data)
      if (res.data?.data) {
        setFiles(res.data.data)
      }
    } catch (error) {
      console.error('获取知识库文件失败:', error)
    }
    setLoading(false)
  }

  // H5 端批量文件选择处理
  const handleFileInputChange = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const selectedFiles = input.files
    if (!selectedFiles || selectedFiles.length === 0) return
    
    console.log('H5 批量选择文件:', selectedFiles.length, '个')
    
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }

    // 初始化上传进度
    const progressList: UploadProgress[] = Array.from(selectedFiles).map(f => ({
      filename: f.name,
      status: 'pending'
    }))
    setUploadProgress(progressList)
    setUploading(true)

    let successCount = 0
    let errorCount = 0
    
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      
      // 更新状态为上传中
      setUploadProgress(prev => prev.map((p, idx) => 
        idx === i ? { ...p, status: 'uploading' } : p
      ))

      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('userId', userId)
        formData.append('category', currentCategory.current)
        formData.append('isAdminOnly', 'true')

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

    Taro.showToast({ 
      title: `上传完成：成功${successCount}个，失败${errorCount}个`, 
      icon: 'none',
      duration: 3000
    })

    fetchKnowledgeFiles()
    input.value = ''
    
    setTimeout(() => {
      setUploading(false)
      setUploadProgress([])
    }, 3000)
  }

  // 小程序端批量上传
  const handleMiniAppUpload = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      Taro.navigateTo({ url: '/pages/login/index' })
      return
    }

    Taro.chooseMessageFile({
      count: 100,
      type: 'file',
      extension: ['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx'],
      success: async (res) => {
        const selectedFiles = res.tempFiles
        console.log('小程序批量选择文件:', selectedFiles.length, '个')
        
        const progressList: UploadProgress[] = selectedFiles.map(f => ({
          filename: f.name || f.path.split('/').pop() || '未知文件',
          status: 'pending'
        }))
        setUploadProgress(progressList)
        setUploading(true)

        let successCount = 0
        let errorCount = 0
        
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i]
          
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
                category: currentCategory.current,
                isAdminOnly: 'true'
              }
            })
            
            const response = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
            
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

  // 选择分类并上传
  const handleUpload = (category: string) => {
    currentCategory.current = category
    
    if (isMiniApp) {
      handleMiniAppUpload()
    } else {
      if (fileInputRef.current) {
        fileInputRef.current.click()
      }
    }
  }

  const handleDelete = async (fileId: string) => {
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
    // 尝试返回上一页，如果失败则跳转到设置页
    Taro.navigateBack({
      fail: () => {
        Taro.redirectTo({ url: '/pages/settings/index' })
      }
    })
  }

  // 按分类分组显示文件
  const groupedFiles = CATEGORIES.map(cat => ({
    ...cat,
    files: files.filter(f => f.category === cat.key)
  }))

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部导航 */}
      <View className="flex flex-row items-center px-4 py-3 bg-[#1E3A5F]">
        <View onClick={goBack} className="p-1">
          <ArrowLeft size={24} color="#ffffff" />
        </View>
        <Text className="block text-white text-lg font-medium ml-3">知识库管理（管理员专属）</Text>
      </View>

      {/* 说明 */}
      <View className="px-4 py-3 bg-blue-50 border-b border-blue-100">
        <Text className="block text-blue-600 text-sm">
          📚 知识库内容仅供机器人调用，用户不可见。AI 每次回答时会自动检索相关知识。
        </Text>
      </View>

      {/* 上传进度面板 */}
      {uploading && (
        <View className="px-4 py-3 bg-green-50 border-b border-green-100">
          <Text className="block text-green-600 font-medium mb-2">
            批量上传到「{currentCategory.current}」分类
          </Text>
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
          <View className="flex flex-col gap-4">
            {/* 分类上传按钮 */}
            <Card className="shadow-md">
              <CardContent className="p-4">
                <Text className="block text-[#1E3A5F] font-semibold mb-3">按分类批量上传</Text>
                <View className="flex flex-col gap-2">
                  {CATEGORIES.map(cat => (
                    <View 
                      key={cat.key}
                      className="flex flex-row items-center justify-between bg-gray-50 rounded-lg p-3"
                    >
                      <View className="flex flex-row items-center gap-2">
                        <FolderOpen size={18} color="#1E3A5F" />
                        <View className="flex flex-col">
                          <Text className="block text-sm font-medium">{cat.label}</Text>
                          <Text className="block text-xs text-gray-500">{cat.desc}</Text>
                        </View>
                      </View>
                      <Button size="sm" onClick={() => handleUpload(cat.key)}>
                        <View className="flex flex-row items-center gap-1">
                          <Upload size={16} color="#1E3A5F" />
                          <Text>上传</Text>
                        </View>
                      </Button>
                    </View>
                  ))}
                </View>
              </CardContent>
            </Card>

            {/* 各分类文件列表 - 默认折叠 */}
            {groupedFiles.map(group => (
              <Card key={group.key} className="shadow-md">
                <CardContent className="p-4">
                  <View 
                    className="flex flex-row items-center gap-2"
                    onClick={() => setExpandedCategories(prev => ({
                      ...prev,
                      [group.key]: !prev[group.key]
                    }))}
                  >
                    {expandedCategories[group.key] ? (
                      <ChevronDown size={20} color="#1E3A5F" />
                    ) : (
                      <ChevronRight size={20} color="#1E3A5F" />
                    )}
                    <FolderOpen size={20} color="#1E3A5F" />
                    <Text className="block text-[#1E3A5F] font-semibold">{group.label}</Text>
                    <Text className="block text-xs text-gray-500">({group.files.length}个文件)</Text>
                  </View>
                  
                  {/* 只在展开时显示文件列表 */}
                  {expandedCategories[group.key] && (
                    <View className="flex flex-col gap-2 mt-3">
                      {group.files.map(file => (
                        <View key={file.id} className="flex flex-row items-center justify-between bg-gray-50 rounded-lg p-3">
                          <View className="flex flex-row items-center gap-2 flex-1">
                            <FileText size={18} color="#666" />
                            <View className="flex flex-col flex-1">
                              <Text className="block text-sm font-medium truncate">{file.filename}</Text>
                              <Text className="block text-xs text-gray-500">{file.createdAt}</Text>
                            </View>
                          </View>
                          <View onClick={() => handleDelete(file.id)} className="p-1">
                            <Trash2 size={18} color="#EF4444" />
                          </View>
                        </View>
                      ))}
                      {group.files.length === 0 && (
                        <View className="flex items-center justify-center py-4">
                          <Text className="block text-gray-400 text-sm">暂无文件，点击上方上传按钮添加</Text>
                        </View>
                      )}
                    </View>
                  )}
                </CardContent>
              </Card>
            ))}

            {/* 提示说明 */}
            <View className="flex flex-col items-center py-4">
              <Text className="block text-gray-400 text-xs text-center">
                知识库内容仅管理员可见，用户无法访问{'\n'}
                AI 机器人每次回答时自动检索相关内容{'\n'}
                支持 PDF、Word、TXT、Excel 格式
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  )
}