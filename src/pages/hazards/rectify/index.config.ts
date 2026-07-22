export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '隐患整改' })
  : { navigationBarTitleText: '隐患整改' }