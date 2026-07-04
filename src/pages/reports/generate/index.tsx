import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { FileText } from 'lucide-react-taro'
import { Network } from '@/network'

export default function GenerateReportPage() {
  const [title, setTitle] = useState('')
  const [type, setType] = useState('monthly')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(false)

  const userId = Taro.getStorageSync('userId') || ''

  useEffect(() => {
    if (!userId) {
      Taro.redirectTo({ url: '/pages/login/index' })
      return
    }
    // 设置默认日期范围
    const today = new Date()
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    setStartDate(monthStart.toISOString().split('T')[0])
    setEndDate(today.toISOString().split('T')[0])
  }, [userId])

  const handleGenerate = async () => {
    if (!title.trim()) {
      Taro.showToast({ title: '请输入报告标题', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/reports/generate',
        method: 'POST',
        data: {
          title: title.trim(),
          type,
          user_id: userId,
          start_date: startDate,
          end_date: endDate
        }
      })
      console.log('Generate report response:', res.data)
      Taro.showToast({ title: '生成成功', icon: 'success' })
      // 跳转到报告列表
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/reports/index' })
      }, 1500)
    } catch (error) {
      console.error('Generate report error:', error)
      Taro.showToast({ title: '生成失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const typeOptions = [
    { value: 'monthly', label: '月度报告' },
    { value: 'quarterly', label: '季度报告' },
    { value: 'yearly', label: '年度报告' },
    { value: 'special', label: '专项报告' }
  ]

  return (
    <View className="flex flex-col h-full bg-gray-50">
      <Card className="m-4">
        <CardHeader>
          <CardTitle>
            <View className="flex flex-row items-center">
              <FileText size={20} color="#1E3A5F" className="mr-2" />
              <Text>生成安全报告</Text>
            </View>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* 报告标题 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">报告标题</Text>
            <View className="bg-gray-50 rounded-lg px-3 py-2">
              <Input
                className="w-full bg-transparent"
                placeholder="请输入报告标题"
                value={title}
                onInput={(e) => setTitle(e.detail.value)}
              />
            </View>
          </View>

          {/* 报告类型 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">报告类型</Text>
            <View className="flex flex-row gap-2">
              {typeOptions.map((opt) => (
                <Badge
                  key={opt.value}
                  variant={type === opt.value ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setType(opt.value)}
                >
                  <Text>{opt.label}</Text>
                </Badge>
              ))}
            </View>
          </View>

          {/* 时间范围 */}
          <View className="flex flex-col gap-2">
            <Text className="block text-gray-700 text-sm font-medium">时间范围</Text>
            <View className="flex flex-row gap-3">
              <View className="flex-1 bg-gray-50 rounded-lg px-3 py-2">
                <Input
                  className="w-full bg-transparent"
                  placeholder="开始日期"
                  value={startDate}
                  onInput={(e) => setStartDate(e.detail.value)}
                />
              </View>
              <View className="flex-1 bg-gray-50 rounded-lg px-3 py-2">
                <Input
                  className="w-full bg-transparent"
                  placeholder="结束日期"
                  value={endDate}
                  onInput={(e) => setEndDate(e.detail.value)}
                />
              </View>
            </View>
          </View>

          {/* 生成按钮 */}
          <Button
            className="w-full bg-[#1E3A5F] text-white"
            disabled={loading}
            onClick={handleGenerate}
          >
            <Text>{loading ? '生成中...' : '生成报告'}</Text>
          </Button>
        </CardContent>
      </Card>

      {/* 说明 */}
      <Card className="mx-4 mb-4">
        <CardContent className="py-4">
          <Text className="block text-gray-600 text-sm">
            报告将基于您录入的隐患数据、培训记录和整改情况自动生成，包含统计分析、趋势图表等内容。
          </Text>
        </CardContent>
      </Card>
    </View>
  )
}