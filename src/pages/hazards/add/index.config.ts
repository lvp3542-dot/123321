export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '隐患录入' })
  : { navigationBarTitleText: '隐患录入' }