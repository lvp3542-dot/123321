export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '安全设置' })
  : { navigationBarTitleText: '安全设置' }