export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '免责申请' })
  : { navigationBarTitleText: '免责申请' }