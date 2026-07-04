export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '批量录入' })
  : { navigationBarTitleText: '批量录入' }