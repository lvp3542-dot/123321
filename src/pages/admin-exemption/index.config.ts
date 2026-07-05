export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '免责条款管理' })
  : { navigationBarTitleText: '免责条款管理' }