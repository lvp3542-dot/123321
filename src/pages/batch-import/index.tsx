import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, FileUp, MessageSquare, Upload, Check, X, Loader } from 'lucide-react-taro'
import { Network } from '@/network'

interface ImportResult {
  success: number
  failed: number
  errors?: string[]
}

export default function BatchImportPage() {
  const [importType, setImportType] = useState<'hazard' | 'training' | null>(null)
  const [importMethod, setImportMethod] = useState<'dialog' | 'file' | null>(null)
  const [uploading, setUploading] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)

  const handleSelectType = (type: 'hazard' | 'training') => {
    setImportType(type)
    setImportResult(null)
  }

  const handleSelectMethod = (method: 'dialog' | 'file') => {
    setImportMethod(method)
    setImportResult(null)
  }

  const handleFileUpload = async (filePath: string) => {
    setUploading(true)
    setImportResult(null)
    
    try {
      const res = await Network.uploadFile({
        url: '/api/import/upload',
        filePath: filePath,
        name: 'file',
        formData: {
          type: importType || 'hazard'
        }
      })
      
      console.log('上传结果:', res)
      
      if (res.statusCode === 200 && res.data) {
        const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
        if (data.code === 200 || data.success !== undefined) {
          setImportResult({
            success: data.success || data.data?.success || 0,
            failed: data.failed || data.data?.failed || 0,
            errors: data.errors || data.data?.errors || []
          })
          Taro.showToast({ title: `成功导入 ${data.success || 0} 条`, icon: 'success' })
        } else {
          Taro.showToast({ title: data.msg || '导入失败', icon: 'none' })
        }
      } else {
        Taro.showToast({ title: '上传失败', icon: 'error' })
      }
    } catch (error) {
      console.error('上传错误:', error)
      Taro.showToast({ title: '上传失败，请重试', icon: 'error' })
    } finally {
      setUploading(false)
    }
  }

  const startBatchImport = () => {
    if (!importType || !importMethod) {
      Taro.showToast({ title: '请选择录入类型和方式', icon: 'none' })
      return
    }

    if (importMethod === 'dialog') {
      // 跳转到首页开始对话批量录入
      Taro.navigateTo({ url: '/pages/index/index' })
      Taro.showToast({ title: '请在对话界面中描述批量录入需求', icon: 'none', duration: 2000 })
    } else {
      // 文件导入
      Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['xlsx', 'xls', 'csv'],
        success: (res) => {
          console.log('选择文件:', res)
          if (res.tempFiles && res.tempFiles.length > 0) {
            handleFileUpload(res.tempFiles[0].path)
          }
        },
        fail: () => {
          Taro.showToast({ title: '选择文件失败', icon: 'error' })
        }
      })
    }
  }

  const downloadTemplate = () => {
    // TODO: 实现模板下载
    Taro.showToast({ title: '模板下载功能开发中', icon: 'none' })
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <View className="mr-3" onClick={() => Taro.navigateBack()}>
          <ArrowLeft size={24} color="#fff" />
        </View>
        <Text className="text-white text-lg font-bold">批量录入</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 录入类型选择 */}
        <Text className="block text-base font-semibold text-gray-800 mb-3">选择录入类型</Text>
        <View className="flex gap-3 mb-4">
          <Card 
            className={`flex-1 cursor-pointer ${importType === 'hazard' ? 'border-2 border-[#1E3A5F]' : ''}`}
            onClick={() => handleSelectType('hazard')}
          >
            <CardContent className="p-4 text-center">
              <Upload size={32} color={importType === 'hazard' ? '#1E3A5F' : '#666'} />
              <Text className={`block mt-2 ${importType === 'hazard' ? 'text-[#1E3A5F]' : 'text-gray-600'}`}>
                隐患记录
              </Text>
            </CardContent>
          </Card>
          <Card 
            className={`flex-1 cursor-pointer ${importType === 'training' ? 'border-2 border-[#22C55E]' : ''}`}
            onClick={() => handleSelectType('training')}
          >
            <CardContent className="p-4 text-center">
              <MessageSquare size={32} color={importType === 'training' ? '#22C55E' : '#666'} />
              <Text className={`block mt-2 ${importType === 'training' ? 'text-[#22C55E]' : 'text-gray-600'}`}>
                培训记录
              </Text>
            </CardContent>
          </Card>
        </View>

        {/* 录入方式选择 */}
        <Text className="block text-base font-semibold text-gray-800 mb-3">选择录入方式</Text>
        <View className="flex gap-3 mb-4">
          <Card 
            className={`flex-1 cursor-pointer ${importMethod === 'dialog' ? 'border-2 border-[#1E3A5F]' : ''}`}
            onClick={() => handleSelectMethod('dialog')}
          >
            <CardContent className="p-4 text-center">
              <MessageSquare size={32} color={importMethod === 'dialog' ? '#1E3A5F' : '#666'} />
              <Text className={`block mt-2 ${importMethod === 'dialog' ? 'text-[#1E3A5F]' : 'text-gray-600'}`}>
                对话录入
              </Text>
              <Text className="block text-xs text-gray-400 mt-1">
                机器人引导逐条录入
              </Text>
            </CardContent>
          </Card>
          <Card 
            className={`flex-1 cursor-pointer ${importMethod === 'file' ? 'border-2 border-[#F97316]' : ''}`}
            onClick={() => handleSelectMethod('file')}
          >
            <CardContent className="p-4 text-center">
              <FileUp size={32} color={importMethod === 'file' ? '#F97316' : '#666'} />
              <Text className={`block mt-2 ${importMethod === 'file' ? 'text-[#F97316]' : 'text-gray-600'}`}>
                文件导入
              </Text>
              <Text className="block text-xs text-gray-400 mt-1">
                支持Excel/CSV格式
              </Text>
            </CardContent>
          </Card>
        </View>

        {/* 模板下载 */}
        {importMethod === 'file' && (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm text-gray-600 mb-2">📥 模板下载</Text>
              <Button 
                className="bg-[#F97316] text-white"
                onClick={downloadTemplate}
              >
                <Text>下载Excel模板</Text>
              </Button>
              <Text className="block text-xs text-gray-500 mt-2">
                请按照模板格式填写数据，确保字段正确
              </Text>
            </CardContent>
          </Card>
        )}

        {/* 导入结果 */}
        {importResult && (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm font-semibold text-gray-800 mb-3">📊 导入结果</Text>
              <View className="flex items-center gap-2 mb-2">
                <Check size={20} color="#22C55E" />
                <Text className="text-green-600">成功导入: {importResult.success} 条</Text>
              </View>
              {importResult.failed > 0 && (
                <View className="flex items-center gap-2 mb-2">
                  <X size={20} color="#EF4444" />
                  <Text className="text-red-600">导入失败: {importResult.failed} 条</Text>
                </View>
              )}
              {importResult.errors && importResult.errors.length > 0 && (
                <View className="mt-2">
                  <Text className="block text-xs text-gray-500">错误详情:</Text>
                  {importResult.errors.map((err, idx) => (
                    <Text key={idx} className="block text-xs text-red-400 mt-1">• {err}</Text>
                  ))}
                </View>
              )}
            </CardContent>
          </Card>
        )}

        {/* 说明 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm text-gray-600 mb-2">💡 使用说明</Text>
            <Text className="block text-xs text-gray-500">
              对话录入：机器人会引导您逐条描述，适合现场快速记录
            </Text>
            <Text className="block text-xs text-gray-500 mt-1">
              文件导入：上传Excel文件批量导入历史数据，每条消耗1积分
            </Text>
            <Text className="block text-xs text-gray-500 mt-1">
              ⚠️ 文件导入需要管理员权限
            </Text>
          </CardContent>
        </Card>
      </View>

      {/* 底部固定按钮 */}
      <View style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '12px', backgroundColor: '#fff', borderTop: '1px solid #e5e5e5' }}>
        {/* 开始按钮 */}
        <Button 
          className={`w-full ${uploading ? 'bg-gray-400' : 'bg-[#1E3A5F]'} text-white py-4`}
          onClick={uploading ? undefined : startBatchImport}
          disabled={uploading}
        >
          {uploading ? (
            <View className="flex items-center justify-center gap-2">
              <Loader size={20} color="#fff" />
              <Text>正在上传...</Text>
            </View>
          ) : (
            <Text>开始批量录入</Text>
          )}
        </Button>
      </View>
    </View>
  )
}