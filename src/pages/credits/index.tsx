import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Gift, ArrowLeft } from 'lucide-react-taro'
import { Network } from '@/network'

// 积分套餐
interface CreditPackage {
  id: string
  name: string
  price: number
  credits: number
  description: string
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

export default function CreditsPage() {
  const [balance, setBalance] = useState(0)
  const [packages, setPackages] = useState<CreditPackage[]>([])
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

      // 获取充值套餐
      const packagesRes = await Network.request({
        url: '/api/credits/packages',
        method: 'GET'
      })
      console.log('充值套餐响应:', packagesRes.data)
      // 后端直接返回数组，不是包裹格式
      if (packagesRes.data && Array.isArray(packagesRes.data)) {
        setPackages(packagesRes.data)
      } else if (packagesRes.data?.data && Array.isArray(packagesRes.data.data)) {
        setPackages(packagesRes.data.data)
      }

      // 获取积分日志
      const logsRes = await Network.request({
        url: '/api/credits/logs',
        method: 'GET'
      })
      if (logsRes.data?.data) {
        setLogs(logsRes.data.data)
      }
    } catch (error) {
      console.error('获取积分数据失败:', error)
      // 使用默认数据
      setBalance(500)
      setPackages([
        { id: '1', name: '基础包', price: 990, credits: 1000, description: '日常使用，9.9元=1000积分', isActive: true },
        { id: '2', name: '优惠包', price: 4990, credits: 6000, description: '相当于送1000积分', isActive: true },
        { id: '3', name: '大户包', price: 9990, credits: 15000, description: '适合批量导入用户', isActive: true }
      ])
    }
    setLoading(false)
  }

  const handlePurchase = async (pkg: CreditPackage) => {
    Taro.showModal({
      title: '确认购买',
      content: `购买${pkg.name}，支付¥${pkg.price / 100}，获得${pkg.credits}积分`,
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
    return `¥${(price / 100).toFixed(2)}`
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`
  }

  const getLogTypeText = (type: string) => {
    const typeMap: Record<string, string> = {
      'gift': '赠送',
      'purchase': '充值',
      'consume_chat': '对话消耗',
      'consume_report': '报告生成',
      'consume_voice': '语音识别',
      'consume_batch': '批量录入'
    }
    return typeMap[type] || type
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <View className="mr-3" onClick={() => Taro.navigateBack()}>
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
            <View className="mt-4 text-center">
              <Text className="text-xs text-gray-400">
                新用户赠送500积分 | 1积分≈1次对话
              </Text>
            </View>
          </CardContent>
        </Card>

        {/* 充值套餐 */}
        <View className="mb-4">
          <Text className="block text-base font-semibold text-gray-800 mb-3">充值套餐</Text>
          {packages.map(pkg => (
            <Card key={pkg.id} className="mb-3">
              <CardContent className="p-4">
                <View className="flex items-center justify-between">
                  <View>
                    <View className="flex items-center">
                      <Text className="text-lg font-bold text-[#1E3A5F]">{pkg.name}</Text>
                      {pkg.name === '优惠包' && (
                        <Badge className="ml-2 bg-[#22C55E] text-white">推荐</Badge>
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
          <Text className="block text-base font-semibold text-gray-800 mb-3">消耗明细</Text>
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
              <Text className="block text-sm text-gray-600">• 每次对话消耗 1积分</Text>
              <Text className="block text-sm text-gray-600">• 每次语音识别消耗 2积分</Text>
              <Text className="block text-sm text-gray-600">• 每份报告生成消耗 10积分</Text>
              <Text className="block text-sm text-gray-600">• 批量录入每条消耗 1积分</Text>
              <Text className="block text-sm text-gray-600">• 新用户赠送 500积分</Text>
            </View>
          </CardContent>
        </Card>
      </ScrollView>
      )}
    </View>
  )
}