export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '培训录入' })
  : { navigationBarTitleText: '培训录入' }