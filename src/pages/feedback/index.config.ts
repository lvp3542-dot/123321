export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '投诉或建议' })
  : { navigationBarTitleText: '投诉或建议' }