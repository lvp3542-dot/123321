import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface ExemptionItem {
  id: number
  title: string
  content: string
  effective_date: string
  expire_date?: string
  status: string
}

export default function ExemptionPage() {
  const [exemptions, setExemptions] = useState<ExemptionItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadExemptions()
  }, [])

  const loadExemptions = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/exemption/list',
        method: 'GET'
      })
      
      if (res.data?.code === 200) {
        setExemptions(res.data.data || [])
      }
    } catch (error) {
      console.error('加载免责条款失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const viewDetail = (item: ExemptionItem) => {
    Taro.showModal({
      title: item.title,
      content: item.content,
      showCancel: false,
      confirmText: '已知悉'
    })
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <Text className="text-white text-lg font-bold">免责声明</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 说明 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm text-gray-700">
              以下为企业发布的免责条款和声明，请仔细阅读并知悉。
            </Text>
          </CardContent>
        </Card>

        {loading ? (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm text-gray-500 text-center">加载中...</Text>
            </CardContent>
          </Card>
        ) : exemptions.length === 0 ? (
          <Card className="mb-4">
            <CardContent className="p-4">
              <Text className="block text-sm text-gray-500 text-center">暂无免责条款</Text>
            </CardContent>
          </Card>
        ) : (
          exemptions.map((item) => (
            <Card key={item.id} className="mb-4">
              <CardContent className="p-4">
                <View className="flex flex-row items-start justify-between">
                  <View className="flex-1">
                    <Text className="block text-base font-medium text-gray-800 mb-2">{item.title}</Text>
                    <Text className="block text-xs text-gray-500">
                      生效日期：{item.effective_date}
                    </Text>
                    {item.expire_date && (
                      <Text className="block text-xs text-gray-500">
                        有效期至：{item.expire_date}
                      </Text>
                    )}
                  </View>
                  <Button
                    size="sm"
                    className="bg-[#1E3A5F]"
                    onClick={() => viewDetail(item)}
                  >
                    <Text className="text-white text-xs">查看详情</Text>
                  </Button>
                </View>
              </CardContent>
            </Card>
          ))
        )}

        {/* 提示 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-xs text-gray-400">
              免责条款由企业管理员发布，如有疑问请联系管理员。
            </Text>
          </CardContent>
        </Card>
      </View>
    </View>
  )
}