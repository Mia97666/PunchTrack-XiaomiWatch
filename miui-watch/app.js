App({
  globalData: {
    settings: {
      trainingMode: 'type',
      roundDurationSeconds: 180,
      totalRounds: 3,
      restDurationSeconds: 60,
      sensitivity: 3,
      hapticsEnabled: true
    }
  },

  onLaunch() {
    const saved = wx.getStorageSync('punchtrack_settings');
    if (saved) {
      this.globalData.settings = { ...this.globalData.settings, ...saved };
    }
  }
});