export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '隐患详情' })
  : { navigationBarTitleText: '隐患详情' }