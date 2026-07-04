import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { TriangleAlert, MapPin, Calendar, FileText } from 'lucide-react-taro'
import { Network } from '@/network'

export default function AddHazard() {
  const [type, setType] = useState('')
  const [level, setLevel] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!type || !level || !location || !description) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const userInfo = Taro.getStorageSync('userInfo')
      const res = await Network.request({
        url: '/api/hazards',
        method: 'POST',
        data: {
          type,
          level,
          location,
          description,
          deadline,
          user_id: userInfo?.id
        }
      })
      console.log('Add hazard response:', res.data)

      if (res.data?.code === 200) {
        Taro.showToast({ title: '录入成功', icon: 'success' })
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      } else {
        Taro.showToast({ title: res.data?.msg || '录入失败', icon: 'none' })
      }
    } catch (err) {
      console.error('Add hazard failed:', err)
      Taro.showToast({ title: '录入失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      <View className="px-4 py-4">
        <Card>
          <CardHeader>
            <CardTitle>
              <View className="flex flex-row items-center">
                <TriangleAlert size={18} color="#F97316" className="mr-2" />
                <Text>隐患录入</Text>
              </View>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <View className="flex flex-col gap-4">
              {/* 隐患类型 */}
              <View className="flex flex-col gap-2">
                <Label>隐患类型</Label>
                <Select value={type} onValueChange={(val) => setType(val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="请选择隐患类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="瓦斯超限"><Text>瓦斯超限</Text></SelectItem>
                    <SelectItem value="顶板隐患"><Text>顶板隐患</Text></SelectItem>
                    <SelectItem value="通风系统"><Text>通风系统</Text></SelectItem>
                    <SelectItem value="机电设备"><Text>机电设备</Text></SelectItem>
                    <SelectItem value="运输系统"><Text>运输系统</Text></SelectItem>
                    <SelectItem value="火灾隐患"><Text>火灾隐患</Text></SelectItem>
                    <SelectItem value="水害隐患"><Text>水害隐患</Text></SelectItem>
                    <SelectItem value="其他"><Text>其他</Text></SelectItem>
                  </SelectContent>
                </Select>
              </View>

              {/* 隐患等级 */}
              <View className="flex flex-col gap-2">
                <Label>隐患等级</Label>
                <Select value={level} onValueChange={(val) => setLevel(val)}>
                  <SelectTrigger>
                    <SelectValue placeholder="请选择隐患等级" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high"><Text>高风险</Text></SelectItem>
                    <SelectItem value="medium"><Text>中风险</Text></SelectItem>
                    <SelectItem value="low"><Text>低风险</Text></SelectItem>
                  </SelectContent>
                </Select>
              </View>

              {/* 发现地点 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <MapPin size={16} color="#666666" className="mr-1" />
                    <Text>发现地点</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="请输入隐患发现地点"
                    value={location}
                    onInput={(e) => setLocation(e.detail.value)}
                  />
                </View>
              </View>

              {/* 隐患描述 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <FileText size={16} color="#666666" className="mr-1" />
                    <Text>隐患描述</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg p-3">
                  <Textarea
                    style={{ width: '100%', minHeight: '100px', backgroundColor: 'transparent' }}
                    placeholder="请详细描述隐患情况..."
                    value={description}
                    onInput={(e) => setDescription(e.detail.value)}
                  />
                </View>
              </View>

              {/* 整改期限 */}
              <View className="flex flex-col gap-2">
                <Label>
                  <View className="flex flex-row items-center">
                    <Calendar size={16} color="#666666" className="mr-1" />
                    <Text>整改期限</Text>
                  </View>
                </Label>
                <View className="bg-gray-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="请输入整改期限（如：2024-01-25）"
                    value={deadline}
                    onInput={(e) => setDeadline(e.detail.value)}
                  />
                </View>
              </View>

              {/* 提交按钮 */}
              <Button
                className="w-full bg-[#F97316] text-white"
                disabled={loading}
                onClick={handleSubmit}
              >
                <Text>{loading ? '提交中...' : '提交隐患'}</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      </View>
    </View>
  )
}