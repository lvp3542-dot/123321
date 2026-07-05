import { View, Text } from '@tarojs/components'
import { Textarea } from '@/components/ui/textarea'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

interface ExemptionItem {
  id: number
  title: string
  content: string
  effective_date: string
  expire_date?: string
  status: string
}

export default function AdminExemptionPage() {
  const [exemptions, setExemptions] = useState<ExemptionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [newEffectiveDate, setNewEffectiveDate] = useState('')
  const [newExpireDate, setNewExpireDate] = useState('')

  useEffect(() => {
    loadExemptions()
  }, [])

  const loadExemptions = async () => {
    setLoading(true)
    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: `/api/exemption/all?userId=${userId}&page=1&limit=50`,
        method: 'GET'
      })
      
      if (res.data?.code === 200) {
        setExemptions(res.data.data?.list || [])
      }
    } catch (error) {
      console.error('加载免责条款失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePublish = async () => {
    if (!newTitle.trim() || !newContent.trim() || !newEffectiveDate.trim()) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }

    const userId = Taro.getStorageSync('userId')
    try {
      const res = await Network.request({
        url: '/api/exemption/publish',
        method: 'POST',
        data: {
          userId,
          title: newTitle.trim(),
          content: newContent.trim(),
          effectiveDate: newEffectiveDate.trim(),
          expireDate: newExpireDate.trim() || undefined
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '发布成功', icon: 'success' })
        setShowAddModal(false)
        setNewTitle('')
        setNewContent('')
        setNewEffectiveDate('')
        setNewExpireDate('')
        loadExemptions()
      } else {
        Taro.showToast({ title: res.data?.msg || '发布失败', icon: 'none' })
      }
    } catch (error) {
      console.error('发布免责条款失败:', error)
      Taro.showToast({ title: '发布失败', icon: 'none' })
    }
  }

  const handleToggleStatus = async (exemptionId: number, currentStatus: string) => {
    const userId = Taro.getStorageSync('userId')
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    try {
      const res = await Network.request({
        url: '/api/exemption/update',
        method: 'POST',
        data: {
          userId,
          exemptionId,
          status: newStatus
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '更新成功', icon: 'success' })
        loadExemptions()
      } else {
        Taro.showToast({ title: res.data?.msg || '更新失败', icon: 'none' })
      }
    } catch (error) {
      console.error('更新免责条款失败:', error)
      Taro.showToast({ title: '更新失败', icon: 'none' })
    }
  }

  const handleDelete = async (exemptionId: number) => {
    const confirmed = await Taro.showModal({
      title: '确认删除',
      content: '删除后无法恢复，是否继续？'
    })
    if (!confirmed.confirm) return

    try {
      const res = await Network.request({
        url: `/api/exemption/${exemptionId}`,
        method: 'DELETE'
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '删除成功', icon: 'success' })
        loadExemptions()
      } else {
        Taro.showToast({ title: res.data?.msg || '删除失败', icon: 'none' })
      }
    } catch (error) {
      console.error('删除免责条款失败:', error)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    }
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center justify-between">
        <Text className="text-white text-lg font-bold">免责条款管理</Text>
        <Button size="sm" className="bg-[#10B981]" onClick={() => setShowAddModal(true)}>
          <Text className="text-white text-xs">+ 发布新条款</Text>
        </Button>
      </View>

      {/* 发布弹窗 */}
      {showAddModal && (
        <View style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <Card className="w-full max-w-sm">
            <CardContent className="p-4">
              <Text className="block text-base font-bold text-gray-800 mb-4">发布免责条款</Text>
              
              <View className="mb-3">
                <Text className="block text-sm text-gray-600 mb-1">标题</Text>
                <View className="bg-gray-50 rounded-xl px-3 py-2">
                  <Input className="w-full bg-transparent" placeholder="免责条款标题" value={newTitle} onInput={(e) => setNewTitle(e.detail.value)} />
                </View>
              </View>
              
              <View className="mb-3">
                <Text className="block text-sm text-gray-600 mb-1">内容</Text>
                <View className="bg-gray-50 rounded-xl p-2">
                  <Textarea style={{ width: '100%', minHeight: '100px', backgroundColor: 'transparent' }} placeholder="免责条款具体内容..." value={newContent} onInput={(e) => setNewContent(e.detail.value)} />
                </View>
              </View>
              
              <View className="mb-3">
                <Text className="block text-sm text-gray-600 mb-1">生效日期</Text>
                <View className="bg-gray-50 rounded-xl px-3 py-2">
                  <Input className="w-full bg-transparent" placeholder={`如：${today}`} value={newEffectiveDate} onInput={(e) => setNewEffectiveDate(e.detail.value)} />
                </View>
              </View>
              
              <View className="mb-3">
                <Text className="block text-sm text-gray-600 mb-1">有效期至（可选）</Text>
                <View className="bg-gray-50 rounded-xl px-3 py-2">
                  <Input className="w-full bg-transparent" placeholder="如：2026-12-31" value={newExpireDate} onInput={(e) => setNewExpireDate(e.detail.value)} />
                </View>
              </View>
              
              <View className="flex flex-row gap-2 mt-4">
                <Button className="flex-1 bg-[#10B981]" onClick={handlePublish}>
                  <Text className="text-white">发布</Text>
                </Button>
                <Button className="flex-1 bg-gray-300" onClick={() => setShowAddModal(false)}>
                  <Text className="text-gray-600">取消</Text>
                </Button>
              </View>
            </CardContent>
          </Card>
        </View>
      )}

      <View className="flex-1 px-4 py-4">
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
              <Button className="w-full mt-3 bg-[#10B981]" onClick={() => setShowAddModal(true)}>
                <Text className="text-white">发布第一条条款</Text>
              </Button>
            </CardContent>
          </Card>
        ) : (
          exemptions.map((item) => (
            <Card key={item.id} className="mb-4">
              <CardContent className="p-4">
                <View className="flex flex-row items-start justify-between mb-2">
                  <View className="flex flex-row items-center gap-2">
                    <Text className="text-base font-bold text-gray-800">{item.title}</Text>
                    <Badge className={item.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}>
                      {item.status === 'active' ? '生效中' : '已停用'}
                    </Badge>
                  </View>
                </View>
                
                <Text className="block text-sm text-gray-600 mb-2">{item.content.substring(0, 100)}{item.content.length > 100 ? '...' : ''}</Text>
                
                <View className="flex flex-row items-center gap-4 text-xs text-gray-500 mb-3">
                  <Text>生效：{item.effective_date}</Text>
                  {item.expire_date && <Text>截止：{item.expire_date}</Text>}
                </View>

                <View className="flex flex-row gap-2">
                  <Button size="sm" className={item.status === 'active' ? 'bg-gray-400' : 'bg-[#10B981]'} onClick={() => handleToggleStatus(item.id, item.status)}>
                    <Text className="text-white text-xs">{item.status === 'active' ? '停用' : '启用'}</Text>
                  </Button>
                  <Button size="sm" className="bg-[#EF4444]" onClick={() => handleDelete(item.id)}>
                    <Text className="text-white text-xs">删除</Text>
                  </Button>
                </View>
              </CardContent>
            </Card>
          ))
        )}
      </View>
    </View>
  )
}