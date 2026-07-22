export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '培训详情' })
  : { navigationBarTitleText: '培训详情' }