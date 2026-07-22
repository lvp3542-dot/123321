import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FileText, Plus, TrendingUp, Calendar, ChevronRight } from 'lucide-react-taro'
import { Network } from '@/network'

// 报告类型
interface Report {
  id: number
  title: string
  type: string
  generated_at: string
}

export default function Reports() {
  const [activeTab, setActiveTab] = useState('reports')
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeTab === 'reports') {
      fetchReports()
    }
  }, [activeTab])

  const fetchReports = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/reports',
        method: 'GET'
      })
      console.log('Reports response:', res.data)
      if (res.data?.code === 200 && res.data?.data) {
        setReports(res.data.data)
      }
    } catch (err) {
      console.error('Fetch reports failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = () => {
    Taro.navigateTo({ url: '/pages/reports/generate/index' })
  }

  const handleStatistics = () => {
    Taro.navigateTo({ url: '/pages/reports/statistics/index' })
  }

  const handleDetail = (id: number) => {
    Taro.navigateTo({ url: `/pages/reports/detail/index?id=${id}` })
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'monthly':
        return <Badge variant="default"><Text>月度报告</Text></Badge>
      case 'quarterly':
        return <Badge variant="outline"><Text>季度报告</Text></Badge>
      case 'yearly':
        return <Badge variant="secondary"><Text>年度报告</Text></Badge>
      case 'special':
        return <Badge variant="destructive"><Text>专项报告</Text></Badge>
      default:
        return <Badge><Text>{type}</Text></Badge>
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* Tab 切换 */}
      <View className="bg-white px-4 py-2 border-b border-gray-200">
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val)}>
          <TabsList className="w-full">
            <TabsTrigger value="reports" className="flex-1">
              <Text>安全报告</Text>
            </TabsTrigger>
            <TabsTrigger value="statistics" className="flex-1">
              <Text>数据统计</Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 内容区 */}
      <View className="flex-1 overflow-auto px-4 py-3">
        {activeTab === 'reports' ? (
          <View className="flex flex-col gap-3">
            {/* 生成报告按钮 */}
            <Card className="bg-[#1E3A5F]" onClick={handleGenerate}>
              <CardContent className="flex flex-row items-center justify-center py-4">
                <Plus size={24} color="#ffffff" className="mr-2" />
                <Text className="text-white text-base font-medium">生成安全报告</Text>
              </CardContent>
            </Card>

            {/* 报告列表 */}
            <Text className="block text-gray-700 text-sm font-semibold">历史报告</Text>
            {loading ? (
              <View className="flex items-center justify-center h-32">
                <Text className="block text-gray-500">加载中...</Text>
              </View>
            ) : reports.length === 0 ? (
              <View className="flex flex-col items-center justify-center h-32">
                <FileText size={32} color="#999999" />
                <Text className="block text-gray-500 text-sm mt-2">暂无报告记录</Text>
              </View>
            ) : (
              <View className="flex flex-col gap-3">
                {reports.map((report) => (
                  <Card key={report.id} onClick={() => handleDetail(report.id)}>
                    <CardContent className="py-3">
                      <View className="flex flex-row justify-between items-start">
                        <View className="flex flex-col gap-1 flex-1">
                          {getTypeBadge(report.type)}
                          <Text className="block text-gray-800 text-sm font-medium">{report.title}</Text>
                          <View className="flex flex-row items-center text-gray-500">
                            <Calendar size={14} color="#999999" className="mr-1" />
                            <Text className="text-xs">{report.generated_at?.substring(0, 10)}</Text>
                          </View>
                        </View>
                        <ChevronRight size={20} color="#999999" />
                      </View>
                    </CardContent>
                  </Card>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View className="flex flex-col gap-3">
            {/* 统计入口 */}
            <Card onClick={handleStatistics}>
              <CardHeader>
                <CardTitle>
                  <View className="flex flex-row items-center">
                    <TrendingUp size={18} color="#1E3A5F" className="mr-2" />
                    <Text>数据统计分析</Text>
                  </View>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Text className="block text-gray-600 text-sm">
                  查看隐患整改趋势、培训效果分析、安全数据可视化图表
                </Text>
              </CardContent>
            </Card>

            {/* 快捷统计卡片 */}
            <View className="grid grid-cols-2 gap-3">
              <Card className="bg-orange-50">
                <CardContent className="flex flex-col items-center py-4">
                  <Text className="block text-orange-600 text-2xl font-bold">-</Text>
                  <Text className="block text-gray-600 text-sm">隐患总数</Text>
                </CardContent>
              </Card>
              <Card className="bg-green-50">
                <CardContent className="flex flex-col items-center py-4">
                  <Text className="block text-green-600 text-2xl font-bold">-</Text>
                  <Text className="block text-gray-600 text-sm">整改完成</Text>
                </CardContent>
              </Card>
              <Card className="bg-blue-50">
                <CardContent className="flex flex-col items-center py-4">
                  <Text className="block text-blue-600 text-2xl font-bold">-</Text>
                  <Text className="block text-gray-600 text-sm">培训次数</Text>
                </CardContent>
              </Card>
              <Card className="bg-purple-50">
                <CardContent className="flex flex-col items-center py-4">
                  <Text className="block text-purple-600 text-2xl font-bold">-</Text>
                  <Text className="block text-gray-600 text-sm">报告数量</Text>
                </CardContent>
              </Card>
            </View>
          </View>
        )}
      </View>
    </View>
  )
}