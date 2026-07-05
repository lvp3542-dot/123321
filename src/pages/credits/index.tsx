import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Gift, ArrowLeft, Clock } from 'lucide-react-taro'
import { Network } from '@/network'

// 积分套餐（最终版）
interface CreditPackage {
  id: string
  name: string
  price: number
  credits: number
  description: string
  bonus: string  // 赠送内容
  isActive: boolean
}

// 积分日志
interface CreditLog {
  id: string
  type: string
  amount: number
  description: string
  createdAt: string
}

// 固定套餐配置（充值档位）
const DEFAULT_PACKAGES: CreditPackage[] = [
  {
    id: 'trial',
    name: '尝鲜档',
    price: 990,  // 9.9元
    credits: 1000,
    description: '9.9元 = 1000积分',
    bonus: '',
    isActive: true
  },
  {
    id: 'value',
    name: '划算档',
    price: 2990,  // 29.9元
    credits: 4000,
    description: '29.9元 = 4000积分（买3送1）',
    bonus: '推荐',
    isActive: true
  },
  {
    id: 'enterprise',
    name: '企业档',
    price: 9900,  // 99元
    credits: 15000,
    description: '99元 = 15000积分 + 年度报告1次',
    bonus: '年度报告',
    isActive: true
  }
]

export default function CreditsPage() {
  const [balance, setBalance] = useState(0)
  const packages: CreditPackage[] = DEFAULT_PACKAGES  // 固定套餐，不从后端获取
  const [logs, setLogs] = useState<CreditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCreditsData()
  }, [])

  const fetchCreditsData = async () => {
    setLoading(true)
    try {
      // 获取积分余额
      const balanceRes = await Network.request({
        url: '/api/credits/balance',
        method: 'GET'
      })
      if (balanceRes.data?.data?.balance) {
        setBalance(balanceRes.data.data.balance)
      }

      // 获取积分日志（明细）
      const logsRes = await Network.request({
        url: '/api/credits/logs',
        method: 'GET'
      })
      if (logsRes.data?.data) {
        setLogs(logsRes.data.data)
      }
    } catch (error) {
      console.error('获取积分数据失败:', error)
      setBalance(20)  // 新用户赠送20积分
    }
    setLoading(false)
  }

  const handlePurchase = async (pkg: CreditPackage) => {
    const bonusText = pkg.bonus ? `（赠送${pkg.bonus}）` : ''
    Taro.showModal({
      title: '确认购买',
      content: `购买${pkg.name}，支付¥${pkg.price / 100}，获得${pkg.credits}积分${bonusText}`,
      success: async (res) => {
        if (res.confirm) {
          try {
            Taro.showLoading({ title: '处理中...' })
            
            // 调用充值接口
            const result = await Network.request({
              url: '/api/credits/recharge',
              method: 'POST',
              data: { packageId: pkg.id }
            })
            
            Taro.hideLoading()
            
            if (result.data?.success) {
              // 更新余额
              setBalance(result.data.balance)
              
              Taro.showToast({
                title: `充值成功！获得${result.data.credits}积分`,
                icon: 'success',
                duration: 2000
              })
              
              // 刷新日志
              fetchCreditsData()
            } else {
              Taro.showToast({
                title: result.data?.message || '充值失败',
                icon: 'none'
              })
            }
          } catch (error) {
            Taro.hideLoading()
            console.error('充值失败:', error)
            Taro.showToast({
              title: '充值失败，请稍后重试',
              icon: 'none'
            })
          }
        }
      }
    })
  }

  const formatPrice = (price: number) => {
    return `¥${(price / 100).toFixed(0)}`
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`
  }

  const getLogTypeText = (type: string) => {
    const typeMap: Record<string, string> = {
      'gift': '新用户赠送',
      'recharge': '充值',
      'hazard_record': '隐患录入',
      'training_record': '培训录入',
      'generate_report': '报告生成',
      'export_excel': '导出Excel',
      'batch_import': '批量导入',
      'refund': '撤销退费'
    }
    return typeMap[type] || type
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <View className="mr-3" onClick={() => Taro.switchTab({ url: '/pages/index/index' })}>
          <ArrowLeft size={24} color="#fff" />
        </View>
        <Text className="text-white text-lg font-bold">积分管理</Text>
      </View>

      {loading ? (
        <View className="flex-1 flex items-center justify-center">
          <Text className="text-gray-500">加载中...</Text>
        </View>
      ) : (
      <ScrollView scrollY className="flex-1 px-4 py-4">
        {/* 积分余额卡片 */}
        <Card className="mb-4">
          <CardContent className="p-6">
            <View className="flex items-center justify-center">
              <Gift size={48} color="#F97316" />
              <View className="ml-4">
                <Text className="block text-sm text-gray-500">当前积分</Text>
                <Text className="block text-3xl font-bold text-[#1E3A5F]">{balance}</Text>
              </View>
            </View>
            <View className="mt-4 flex flex-row items-center justify-center">
              <Clock size={14} color="#9ca3af" className="mr-1" />
              <Text className="text-xs text-gray-400">积分有效期1年</Text>
            </View>
          </CardContent>
        </Card>

        {/* 充值套餐（最终版） */}
        <View className="mb-4">
          <Text className="block text-base font-semibold text-gray-800 mb-3">充值套餐</Text>
          {packages.map(pkg => (
            <Card key={pkg.id} className="mb-3">
              <CardContent className="p-4">
                <View className="flex items-center justify-between">
                  <View>
                    <View className="flex items-center">
                      <Text className="text-lg font-bold text-[#1E3A5F]">{pkg.name}</Text>
                      {pkg.bonus && (
                        <Badge className="ml-2 bg-[#22C55E] text-white">{pkg.bonus}</Badge>
                      )}
                    </View>
                    <Text className="block text-sm text-gray-500 mt-1">{pkg.description}</Text>
                  </View>
                  <View className="text-right">
                    <Text className="block text-xl font-bold text-[#F97316]">{formatPrice(pkg.price)}</Text>
                    <Text className="block text-sm text-gray-500">{pkg.credits}积分</Text>
                  </View>
                </View>
                <Button 
                  className="w-full mt-3 bg-[#1E3A5F] text-white"
                  onClick={() => handlePurchase(pkg)}
                >
                  <Text>立即购买</Text>
                </Button>
              </CardContent>
            </Card>
          ))}
        </View>

        {/* 积分消耗明细 */}
        <View className="mb-4">
          <Text className="block text-base font-semibold text-gray-800 mb-3">积分明细</Text>
          {logs.length > 0 ? (
            logs.map(log => (
              <View key={log.id} className="flex items-center justify-between py-2 border-b border-gray-100">
                <View>
                  <Text className="block text-sm text-gray-800">{getLogTypeText(log.type)}</Text>
                  <Text className="block text-xs text-gray-500">{formatDate(log.createdAt)}</Text>
                </View>
                <Text className={`font-semibold ${log.amount > 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                  {log.amount > 0 ? '+' : ''}{log.amount}
                </Text>
              </View>
            ))
          ) : (
            <View className="text-center py-8">
              <Text className="text-gray-400">暂无消耗记录</Text>
            </View>
          )}
        </View>

        {/* 积分规则说明 */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>积分规则</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <View className="space-y-2">
              <Text className="block text-sm text-gray-600">• 基础查询、整改更新：免费</Text>
              <Text className="block text-sm text-gray-600">• 隐患/培训录入：1积分/条</Text>
              <Text className="block text-sm text-gray-600">• 导出Excel台账：20积分/次</Text>
              <Text className="block text-sm text-gray-600">• 批量导入数据：50积分/次</Text>
              <Text className="block text-sm text-gray-600">• 周报生成：5积分/次</Text>
              <Text className="block text-sm text-gray-600">• 月报生成：10积分/次</Text>
              <Text className="block text-sm text-gray-600">• 年报生成：50积分/次</Text>
              <Text className="block text-sm text-gray-600">• 新用户赠送：20积分</Text>
              <Text className="block text-sm text-gray-600">• 积分有效期：1年</Text>
            </View>
          </CardContent>
        </Card>
      </ScrollView>
      )}
    </View>
  )
}