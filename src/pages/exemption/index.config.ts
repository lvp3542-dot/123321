export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '免责声明' })
  : { navigationBarTitleText: '免责声明' }