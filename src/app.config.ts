export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/hazards/index',
    'pages/records/index',
    'pages/reports/index',
    'pages/login/index',
    'pages/hazards/add/index',
    'pages/hazards/detail/index',
    'pages/hazards/rectify/index',
    'pages/trainings/add/index',
    'pages/trainings/detail/index',
    'pages/reports/generate/index',
    'pages/reports/statistics/index'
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
        text: '首页',
        iconPath: './assets/tabbar/home.png',
        selectedIconPath: './assets/tabbar/home-active.png'
      },
      {
        pagePath: 'pages/hazards/index',
        text: '隐患',
        iconPath: './assets/tabbar/shield.png',
        selectedIconPath: './assets/tabbar/shield-active.png'
      },
      {
        pagePath: 'pages/records/index',
        text: '台账',
        iconPath: './assets/tabbar/search.png',
        selectedIconPath: './assets/tabbar/search-active.png'
      },
      {
        pagePath: 'pages/reports/index',
        text: '报告',
        iconPath: './assets/tabbar/file-text.png',
        selectedIconPath: './assets/tabbar/file-text-active.png'
      }
    ]
  }
})