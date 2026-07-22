export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '生成报告' })
  : { navigationBarTitleText: '生成报告' }