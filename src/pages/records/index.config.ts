export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '台账查询' })
  : { navigationBarTitleText: '台账查询' }