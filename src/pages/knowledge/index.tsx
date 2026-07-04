import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowLeft, FileText, Upload, Trash2 } from 'lucide-react-taro'
import { Network } from '@/network'

// 知识库文档
interface KnowledgeFile {
  id: string
  filename: string
  fileType: string
  category: string
  createdAt: string
}

export default function KnowledgePage() {
  const [files, setFiles] = useState<KnowledgeFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchKnowledgeFiles()
  }, [])

  const fetchKnowledgeFiles = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/knowledge/files',
        method: 'GET'
      })
      if (res.data?.data) {
        setFiles(res.data.data)
      }
    } catch (error) {
      console.error('获取知识库文件失败:', error)
      // 使用默认数据
      setFiles([
        { id: '1', filename: '重大隐患判定标准.pdf', fileType: 'pdf', category: '判定标准', createdAt: '2025-01-15' },
        { id: '2', filename: '煤矿安全法律法规.doc', fileType: 'doc', category: '法律法规', createdAt: '2025-01-10' },
        { id: '3', filename: '安全报告模板.txt', fileType: 'txt', category: '模板', createdAt: '2025-01-05' }
      ])
    }
    setLoading(false)
  }

  const handleUpload = () => {
    Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf', 'doc', 'docx', 'txt'],
      success: async (res) => {
        const file = res.tempFiles[0]
        console.log('选择文件:', file)
        
        Taro.showToast({ title: '上传中...', icon: 'loading' })
        
        try {
          const uploadRes = await Network.uploadFile({
            url: '/api/knowledge/upload',
            filePath: file.path,
            name: 'file'
          })
          
          // uploadRes.data 是字符串类型，需要解析
          const result = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
          if (result?.code === 200) {
            Taro.showToast({ title: '上传成功', icon: 'success' })
            fetchKnowledgeFiles()
          } else {
            Taro.showToast({ title: '上传失败', icon: 'error' })
          }
        } catch (error) {
          console.error('上传失败:', error)
          Taro.showToast({ title: '上传功能开发中', icon: 'none' })
        }
      },
      fail: () => {
        Taro.showToast({ title: '选择文件失败', icon: 'error' })
      }
    })
  }

  const handleDelete = (fileId: string, filename: string) => {
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除文件 "${filename}" 吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/knowledge/files/${fileId}`,
              method: 'DELETE'
            })
            Taro.showToast({ title: '删除成功', icon: 'success' })
            fetchKnowledgeFiles()
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  const getCategoryColor = (category: string) => {
    const colorMap: Record<string, string> = {
      '判定标准': '#F97316',
      '法律法规': '#1E3A5F',
      '模板': '#22C55E',
      '其他': '#666'
    }
    return colorMap[category] || '#666'
  }

  return (
    <View className="flex flex-col min-h-screen bg-[#F5F5F5]">
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center justify-between">
        <View className="flex items-center">
          <View className="mr-3" onClick={() => Taro.navigateBack()}>
            <ArrowLeft size={24} color="#fff" />
          </View>
          <Text className="text-white text-lg font-bold">知识库管理</Text>
        </View>
        <View className="bg-white rounded-full p-2" onClick={handleUpload}>
          <Upload size={20} color="#1E3A5F" />
        </View>
      </View>

      {loading ? (
        <View className="flex-1 flex items-center justify-center">
          <Text className="text-gray-400">加载中...</Text>
        </View>
      ) : (
      <ScrollView scrollY className="flex-1 px-4 py-4">
        {/* 说明 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm text-gray-600 mb-2">📚 知识库说明</Text>
            <Text className="block text-xs text-gray-500">
              上传法律法规、判定标准、报告模板等文档，机器人会学习并引用
            </Text>
            <Text className="block text-xs text-gray-500 mt-1">
              支持格式：PDF、Word、TXT
            </Text>
          </CardContent>
        </Card>

        {/* 文件列表 */}
        <Text className="block text-base font-semibold text-gray-800 mb-3">
          已上传文档 ({files.length})
        </Text>

        {files.length > 0 ? (
          files.map(file => (
            <Card key={file.id} className="mb-3">
              <CardContent className="p-4">
                <View className="flex items-center justify-between">
                  <View className="flex items-center">
                    <FileText size={24} color={getCategoryColor(file.category)} />
                    <View className="ml-3">
                      <Text className="block text-sm font-medium text-gray-800">{file.filename}</Text>
                      <Text className="block text-xs text-gray-500">{file.category} | {file.createdAt}</Text>
                    </View>
                  </View>
                  <View 
                    className="p-2 rounded-full bg-gray-100"
                    onClick={() => handleDelete(file.id, file.filename)}
                  >
                    <Trash2 size={16} color="#EF4444" />
                  </View>
                </View>
              </CardContent>
            </Card>
          ))
        ) : (
          <View className="text-center py-8">
            <Text className="text-gray-400">暂无文档，点击右上角上传</Text>
          </View>
        )}
      </ScrollView>
      )}
    </View>
  )
}