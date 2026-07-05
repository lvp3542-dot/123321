import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Bell, TriangleAlert, CircleCheck, FileText, Clock } from 'lucide-react-taro'
import { Network } from '@/network'

interface NotificationSettings {
  hazard_alert: boolean      // 隐患提醒
  rectify_alert: boolean     // 整改提醒
  report_alert: boolean      // 报告生成提醒
  deadline_alert: boolean    // 截止日期提醒
}

export default function NotificationSettingsPage() {
  const [settings, setSettings] = useState<NotificationSettings>({
    hazard_alert: true,
    rectify_alert: true,
    report_alert: true,
    deadline_alert: true
  })

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return

    try {
      const res = await Network.request({
        url: `/api/notifications/settings?userId=${userId}`,
        method: 'GET'
      })
      if (res.data?.data) {
        setSettings(res.data.data)
      }
    } catch (error) {
      console.error('获取通知设置失败:', error)
    }
  }

  const updateSetting = async (key: keyof NotificationSettings, value: boolean) => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return

    try {
      const newSettings = { ...settings, [key]: value }
      const res = await Network.request({
        url: '/api/notifications/settings',
        method: 'POST',
        data: { userId, settings: newSettings }
      })

      if (res.data?.code === 200) {
        setSettings(newSettings)
        Taro.showToast({ title: '已保存', icon: 'success' })
      } else {
        Taro.showToast({ title: '保存失败', icon: 'none' })
      }
    } catch (error) {
      console.error('保存设置失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'none' })
    }
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 隐患提醒 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <TriangleAlert size={20} color="#f59e0b" />
            <CardTitle>隐患提醒</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex-1">
              <Text className="font-medium">新隐患录入提醒</Text>
              <Text className="text-sm text-gray-500 mt-1">
                录入新隐患时发送通知提醒
              </Text>
            </View>
            <Switch 
              checked={settings.hazard_alert}
              onCheckedChange={(checked) => updateSetting('hazard_alert', checked)}
            />
          </View>
        </CardContent>
      </Card>

      {/* 整改提醒 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <CircleCheck size={20} color="#10b981" />
            <CardTitle>整改提醒</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex-1">
              <Text className="font-medium">整改状态变更提醒</Text>
              <Text className="text-sm text-gray-500 mt-1">
                隐患整改完成或状态变更时提醒
              </Text>
            </View>
            <Switch 
              checked={settings.rectify_alert}
              onCheckedChange={(checked) => updateSetting('rectify_alert', checked)}
            />
          </View>
        </CardContent>
      </Card>

      {/* 报告提醒 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <FileText size={20} color="#1890ff" />
            <CardTitle>报告提醒</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex-1">
              <Text className="font-medium">报告生成完成提醒</Text>
              <Text className="text-sm text-gray-500 mt-1">
                安全报告生成完成后发送通知
              </Text>
            </View>
            <Switch 
              checked={settings.report_alert}
              onCheckedChange={(checked) => updateSetting('report_alert', checked)}
            />
          </View>
        </CardContent>
      </Card>

      {/* 截止日期提醒 */}
      <Card className="mx-4 mt-4">
        <CardHeader>
          <View className="flex items-center gap-2">
            <Clock size={20} color="#ef4444" />
            <CardTitle>截止日期提醒</CardTitle>
            <Badge className="bg-red-500">重要</Badge>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex-1">
              <Text className="font-medium">整改截止日期提醒</Text>
              <Text className="text-sm text-gray-500 mt-1">
                隐患整改期限临近时自动提醒（提前1天）
              </Text>
            </View>
            <Switch 
              checked={settings.deadline_alert}
              onCheckedChange={(checked) => updateSetting('deadline_alert', checked)}
            />
          </View>
        </CardContent>
      </Card>

      {/* 说明 */}
      <View className="mx-4 mt-6 p-4 bg-blue-50 rounded-lg">
        <View className="flex items-center gap-2 mb-2">
          <Bell size={16} color="#1890ff" />
          <Text className="font-medium text-blue-600">通知说明</Text>
        </View>
        <Text className="text-sm text-gray-600">
          通知提醒将通过小程序订阅消息发送，需在小程序设置中开启消息订阅权限。
        </Text>
      </View>

      {/* 返回按钮 */}
      <View className="mx-4 mt-6">
        <Button variant="outline" className="w-full" onClick={() => Taro.navigateBack()}>
          <Text>返回设置</Text>
        </Button>
      </View>
    </View>
  )
}