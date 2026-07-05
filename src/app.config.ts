export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/login/index',
    'pages/credits/index',
    'pages/batch-import/index',
    'pages/knowledge/index',
    'pages/settings/index',
    'pages/admin/index',
    'pages/admin-feedback/index',
    'pages/hazards/index',
    'pages/hazards/add/index',
    'pages/hazards/detail/index',
    'pages/hazards/rectify/index',
    'pages/records/index',
    'pages/reports/index',
    'pages/reports/generate/index',
    'pages/reports/statistics/index',
    'pages/trainings/add/index',
    'pages/trainings/detail/index',
    'pages/feedback/index',
    'pages/exemption/index',
    'pages/profile/index',
    'pages/notification-settings/index',
    'pages/security-settings/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#1E3A5F',
    navigationBarTitleText: '煤矿安全管理',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#666666',
    selectedColor: '#1E3A5F',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '对话',
        iconPath: './assets/tabbar/home.png',
        selectedIconPath: './assets/tabbar/home-active.png'
      },
      {
        pagePath: 'pages/records/index',
        text: '隐患及台账',
        iconPath: './assets/tabbar/shield.png',
        selectedIconPath: './assets/tabbar/shield-active.png'
      },
      {
        pagePath: 'pages/reports/index',
        text: '报告',
        iconPath: './assets/tabbar/file-text.png',
        selectedIconPath: './assets/tabbar/file-text-active.png'
      },
      {
        pagePath: 'pages/settings/index',
        text: '设置',
        iconPath: './assets/tabbar/settings.png',
        selectedIconPath: './assets/tabbar/settings-active.png'
      }
    ]
  }
})