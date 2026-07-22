export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '隐患管理' })
  : { navigationBarTitleText: '隐患管理' }