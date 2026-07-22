export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '通知设置' })
  : { navigationBarTitleText: '通知设置' }