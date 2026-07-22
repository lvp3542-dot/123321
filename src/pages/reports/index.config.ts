export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '报告管理' })
  : { navigationBarTitleText: '报告管理' }