import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Network } from '@/network'

export default function ExemptionPage() {
  const [exemptionReason, setExemptionReason] = useState('')
  const [relatedHazard, setRelatedHazard] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!exemptionReason.trim()) {
      Taro.showToast({ title: '请输入免责理由', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      const userId = Taro.getStorageSync('userId')
      const res = await Network.request({
        url: '/api/exemption',
        method: 'POST',
        data: {
          userId,
          reason: exemptionReason.trim(),
          relatedHazard: relatedHazard.trim()
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '申请已提交', icon: 'success' })
        setExemptionReason('')
        setRelatedHazard('')
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '提交失败', icon: 'none' })
      }
    } catch (error) {
      console.error('提交免责申请失败:', error)
      Taro.showToast({ title: '提交失败，请稍后再试', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <Text className="text-white text-lg font-bold">免责申请</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 说明 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm text-gray-700">
              免责申请用于说明某些隐患未能及时整改的原因，提交后将由管理员审核。
            </Text>
          </CardContent>
        </Card>

        {/* 相关隐患 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">相关隐患编号（可选）</Text>
            <View className="bg-gray-50 rounded-xl p-3">
              <Textarea
                style={{ width: '100%', minHeight: '80px', backgroundColor: 'transparent' }}
                placeholder="如有多条隐患，请逐一填写编号..."
                maxlength={200}
                value={relatedHazard}
                onInput={(e) => setRelatedHazard(e.detail.value)}
              />
            </View>
          </CardContent>
        </Card>

        {/* 免责理由 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">免责理由</Text>
            <View className="bg-gray-50 rounded-xl p-3">
              <Textarea
                style={{ width: '100%', minHeight: '150px', backgroundColor: 'transparent' }}
                placeholder="请详细说明未能及时整改的原因..."
                maxlength={500}
                value={exemptionReason}
                onInput={(e) => setExemptionReason(e.detail.value)}
              />
            </View>
            <Text className="block text-xs text-gray-400 mt-2 text-right">{exemptionReason.length}/500</Text>
          </CardContent>
        </Card>

        {/* 常见理由模板 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">常见免责理由</Text>
            <View className="flex flex-col gap-2">
              {[
                '设备采购周期较长，已下单待发货',
                '需要停产检修，已计划整改时间',
                '涉及外部单位配合，正在协调',
                '整改材料暂时短缺，已联系供应商',
              ].map((reason, idx) => (
                <View
                  key={idx}
                  className="bg-gray-100 rounded-lg p-2"
                  onClick={() => setExemptionReason(reason)}
                >
                  <Text className="text-xs text-gray-600">{reason}</Text>
                </View>
              ))}
            </View>
          </CardContent>
        </Card>

        {/* 提交按钮 */}
        <Button
          className="w-full bg-[#1E3A5F] text-white"
          onClick={handleSubmit}
          disabled={submitting}
        >
          <Text className="text-white">{submitting ? '提交中...' : '提交申请'}</Text>
        </Button>
      </View>
    </View>
  )
}