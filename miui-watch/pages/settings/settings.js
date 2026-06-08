const app = getApp();

Page({
  data: {
    settings: {},
    roundDurationText: '3:00'
  },

  onLoad() {
    const settings = app.globalData.settings;
    this.setData({
      settings: { ...settings },
      roundDurationText: this.formatDuration(settings.roundDurationSeconds)
    });
  },

  save() {
    wx.setStorageSync('punchtrack_settings', this.data.settings);
    app.globalData.settings = { ...this.data.settings };
  },

  formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
  },

  onModeSpeed() {
    this.setData({ 'settings.trainingMode': 'speed' });
    this.save();
  },

  onModeType() {
    this.setData({ 'settings.trainingMode': 'type' });
    this.save();
  },

  onRoundMinus() {
    const val = Math.max(60, this.data.settings.roundDurationSeconds - 60);
    this.setData({
      'settings.roundDurationSeconds': val,
      roundDurationText: this.formatDuration(val)
    });
    this.save();
  },

  onRoundPlus() {
    const val = Math.min(600, this.data.settings.roundDurationSeconds + 60);
    this.setData({
      'settings.roundDurationSeconds': val,
      roundDurationText: this.formatDuration(val)
    });
    this.save();
  },

  onRoundsMinus() {
    this.setData({ 'settings.totalRounds': Math.max(1, this.data.settings.totalRounds - 1) });
    this.save();
  },

  onRoundsPlus() {
    this.setData({ 'settings.totalRounds': Math.min(12, this.data.settings.totalRounds + 1) });
    this.save();
  },

  onRestMinus() {
    this.setData({ 'settings.restDurationSeconds': Math.max(10, this.data.settings.restDurationSeconds - 30) });
    this.save();
  },

  onRestPlus() {
    this.setData({ 'settings.restDurationSeconds': Math.min(180, this.data.settings.restDurationSeconds + 30) });
    this.save();
  },

  onSensMinus() {
    this.setData({ 'settings.sensitivity': Math.max(1, this.data.settings.sensitivity - 1) });
    this.save();
  },

  onSensPlus() {
    this.setData({ 'settings.sensitivity': Math.min(5, this.data.settings.sensitivity + 1) });
    this.save();
  },

  onHapticsToggle(e) {
    this.setData({ 'settings.hapticsEnabled': e.detail.value });
    this.save();
  }
});