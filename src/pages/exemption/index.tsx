import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function ExemptionPage() {
  const handleConfirm = () => {
    Taro.showToast({ title: '已确认已知悉', icon: 'success' })
    setTimeout(() => {
      Taro.navigateBack()
    }, 1500)
  }

  return (
    <View className="flex flex-col bg-[#F5F5F5]" style={{ minHeight: '100vh' }}>
      {/* 顶部导航 */}
      <View className="bg-[#1E3A5F] px-4 py-4 flex items-center">
        <Text className="text-white text-lg font-bold">免责声明</Text>
      </View>

      <View className="flex-1 px-4 py-4">
        {/* 重要提示 */}
        <Card className="mb-4 border-2 border-red-200">
          <CardContent className="p-4 bg-red-50">
            <Text className="block text-base font-bold text-red-600 mb-2">⚠️ 重要提示</Text>
            <Text className="block text-sm text-red-700">
              请在使用本小程序前仔细阅读以下免责声明。点击「我已已知悉」按钮即表示您已阅读、理解并同意接受本声明的全部内容。
            </Text>
          </CardContent>
        </Card>

        {/* 免责声明内容 */}
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-lg font-bold text-gray-800 mb-4">小程序免责声明</Text>
            
            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">一、服务性质</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                本小程序（煤矿安全管理助手）仅作为煤矿安全管理的辅助工具，提供隐患记录、培训管理、报告生成等功能。所有数据和信息仅供参考，不构成专业法律建议或技术指导。
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">二、数据准确性</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                1. 用户自行负责录入数据的准确性和完整性，本小程序不对用户录入错误导致的任何后果承担责任。{'\n'}
                2. AI生成的内容（如报告、建议等）可能存在偏差，用户应以专业判断为准，不得完全依赖AI输出。{'\n'}
                3. 知识库内容仅供参考，具体法规标准请以官方发布为准。
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">三、使用风险</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                1. 用户因使用本小程序而产生的任何直接或间接损失（包括但不限于安全事故、经济损失、法律纠纷等），开发者不承担任何责任。{'\n'}
                2. 本小程序不替代专业的安全检查、法律咨询或技术评估，用户应结合实际情况做出决策。{'\n'}
                3. 因网络故障、系统维护、服务器异常等原因导致的服务中断，开发者不承担责任。
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">四、用户责任</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                1. 用户应确保使用本小程序的行为符合相关法律法规和企业管理规定。{'\n'}
                2. 用户不得利用本小程序进行违法违规活动。{'\n'}
                3. 用户应妥善保管账号信息，因账号泄露导致的损失由用户自行承担。
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">五、知识产权</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                本小程序的所有内容（包括但不限于软件、界面设计、文字、图标等）均受知识产权法保护，未经许可不得复制、修改、传播。
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">六、免责范围</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                以下情况开发者不承担任何责任：{'\n'}
                1. 因用户操作失误导致的数据丢失或错误{'\n'}
                2. 因第三方服务（如微信平台、云服务）故障导致的服务异常{'\n'}
                3. 因自然灾害、战争等不可抗力导致的服务中断{'\n'}
                4. 用户违反本声明规定使用小程序导致的任何后果{'\n'}
                5. AI分析结果与实际情况存在偏差导致的决策失误
              </Text>
            </View>

            <View className="mb-4">
              <Text className="block text-base font-semibold text-gray-700 mb-2">七、声明修改</Text>
              <Text className="block text-sm text-gray-600 leading-relaxed">
                开发者有权随时修改本免责声明，修改后的声明将在小程序内公布。继续使用本小程序即视为同意修改后的声明。
              </Text>
            </View>

            <View className="mb-2">
              <Text className="block text-sm text-gray-500">
                开发者：煤矿安全管理助手团队{'\n'}
                发布日期：2024年1月1日{'\n'}
                版本：V1.0
              </Text>
            </View>
          </CardContent>
        </Card>

        {/* 确认按钮 */}
        <Button
          className="w-full bg-[#1E3A5F] text-white"
          onClick={handleConfirm}
        >
          <Text className="text-white">我已已知悉</Text>
        </Button>

        {/* 底部提示 */}
        <View className="mt-4 text-center">
          <Text className="block text-xs text-gray-400">
            如有疑问，请联系开发者或通过「投诉建议」反馈
          </Text>
        </View>
      </View>
    </View>
  )
}