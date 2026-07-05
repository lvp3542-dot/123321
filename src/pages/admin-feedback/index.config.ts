export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '用户反馈管理' })
  : { navigationBarTitleText: '用户反馈管理' }