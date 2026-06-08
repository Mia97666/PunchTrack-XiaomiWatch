const { PunchDetector } = require('../../utils/punch-detector');
const { startSensor, stopSensor, isSensorAvailable } = require('../../utils/sensor');

const app = getApp();

const COMBO_WINDOW_MS = 600;

Page({
  data: {
    phase: 'idle', // idle, training, paused, resting, complete
    sensorStatus: 'standby',
    currentRound: 1,
    totalRounds: 3,
    timeRemaining: 180,
    restRemaining: 60,
    totalPunches: 0,
    speedDisplay: '0',
    currentPpm: 0,
    avgSpeed: 0,
    maxSpeed: 0,
    bestCombo: 0,
    currentCombo: 0,
    avgPower: 0,
    isResting: false,
    timerText: '3:00',
    sensorText: 'Sensor: Standby'
  },

  detector: null,
  punchEvents: [],
  roundPunches: [],
  timerInterval: null,
  statsInterval: null,

  onLoad() {
    this.detector = new PunchDetector();
    const settings = app.globalData.settings;
    this.detector.setSensitivity(settings.sensitivity);
    this.detector.setMode(settings.trainingMode);

    this.setData({
      totalRounds: settings.totalRounds,
      timeRemaining: settings.roundDurationSeconds,
      restRemaining: settings.restDurationSeconds,
      timerText: this.formatTime(settings.roundDurationSeconds)
    });

    this.roundPunches = Array(settings.totalRounds).fill(0);

    if (isSensorAvailable()) {
      this.setData({ sensorText: 'Sensor: Ready' });
    } else {
      this.setData({ sensorText: 'Sensor: Unavailable' });
    }
  },

  onUnload() {
    this.clearTimers();
    stopSensor();
  },

  onStart() {
    const settings = app.globalData.settings;
    this.detector.reset();
    this.detector.setSensitivity(settings.sensitivity);
    this.detector.setMode(settings.trainingMode);

    this.punchEvents = [];
    this.roundPunches = Array(settings.totalRounds).fill(0);

    this.setData({
      phase: 'training',
      sensorStatus: 'calibrating',
      currentRound: 1,
      timeRemaining: settings.roundDurationSeconds,
      restRemaining: settings.restDurationSeconds,
      totalPunches: 0,
      speedDisplay: '0',
      currentPpm: 0,
      avgSpeed: 0,
      maxSpeed: 0,
      bestCombo: 0,
      currentCombo: 0,
      avgPower: 0,
      isResting: false,
      timerText: this.formatTime(settings.roundDurationSeconds),
      sensorText: 'Sensor: Calibrating'
    });

    this.clearTimers();
    this.timerInterval = setInterval(() => this.tick(), 1000);
    this.statsInterval = setInterval(() => this.calculateStats(), 250);

    if (isSensorAvailable()) {
      startSensor((frame) => {
        if (this.data.phase !== 'training') return;
        const punch = this.detector.process(frame);
        if (punch) this.registerPunch(punch);
      });
    }
  },

  onPause() {
    this.setData({ phase: 'paused' });
  },

  onResume() {
    if (this.data.timeRemaining > 0) {
      this.setData({ phase: 'training', isResting: false });
    }
  },

  onStop() {
    this.clearTimers();
    this.calculateStats();
    this.setData({ phase: 'complete' });
    stopSensor();
  },

  onReset() {
    this.clearTimers();
    this.detector.reset();
    const settings = app.globalData.settings;
    this.punchEvents = [];
    this.roundPunches = Array(settings.totalRounds).fill(0);

    this.setData({
      phase: 'idle',
      sensorStatus: 'standby',
      currentRound: 1,
      timeRemaining: settings.roundDurationSeconds,
      restRemaining: settings.restDurationSeconds,
      totalPunches: 0,
      speedDisplay: '0',
      currentPpm: 0,
      avgSpeed: 0,
      maxSpeed: 0,
      bestCombo: 0,
      currentCombo: 0,
      avgPower: 0,
      isResting: false,
      timerText: this.formatTime(settings.roundDurationSeconds),
      sensorText: 'Sensor: Standby'
    });
    stopSensor();
  },

  registerPunch(event) {
    if (this.data.phase !== 'training') return;

    const previous = this.punchEvents[this.punchEvents.length - 1];
    this.punchEvents.push(event);

    const totalPunches = this.punchEvents.length;
    const roundIndex = Math.max(0, this.data.currentRound - 1);
    if (roundIndex < this.roundPunches.length) {
      this.roundPunches[roundIndex] = (this.roundPunches[roundIndex] || 0) + 1;
    }

    let currentCombo = 1;
    if (previous && event.endTime - previous.endTime <= COMBO_WINDOW_MS) {
      currentCombo = this.data.currentCombo + 1;
    }

    const bestCombo = Math.max(this.data.bestCombo, currentCombo);
    const sensorStatus = totalPunches < 10 ? 'calibrating' : 'active';

    this.setData({
      totalPunches,
      currentCombo,
      bestCombo,
      sensorStatus,
      sensorText: sensorStatus === 'active' ? 'Sensor: Active' : 'Sensor: Calibrating'
    });

    this.calculateStats();

    // Haptic feedback
    if (app.globalData.settings.hapticsEnabled && wx.vibrateShort) {
      wx.vibrateShort({ type: 'heavy' });
    }
  },

  tick() {
    const settings = app.globalData.settings;

    if (this.data.phase === 'training') {
      let timeRemaining = this.data.timeRemaining - 1;
      if (timeRemaining <= 0) {
        if (this.data.currentRound >= settings.totalRounds) {
          this.onStop();
          return;
        }
        this.setData({
          phase: 'resting',
          isResting: true,
          restRemaining: settings.restDurationSeconds,
          timerText: this.formatTime(settings.restDurationSeconds)
        });
        return;
      }
      this.setData({
        timeRemaining,
        timerText: this.formatTime(timeRemaining)
      });
    } else if (this.data.phase === 'resting') {
      let restRemaining = this.data.restRemaining - 1;
      if (restRemaining <= 0) {
        this.setData({
          currentRound: this.data.currentRound + 1,
          timeRemaining: settings.roundDurationSeconds,
          phase: 'training',
          isResting: false,
          timerText: this.formatTime(settings.roundDurationSeconds)
        });
        return;
      }
      this.setData({
        restRemaining,
        timerText: this.formatTime(restRemaining)
      });
    }

    this.calculateStats();
  },

  calculateStats() {
    const now = Date.now();
    const timestamps = this.punchEvents.map(e => e.endTime);

    const lastSecond = timestamps.filter(t => now - t <= 1000).length;
    const lastTenSeconds = timestamps.filter(t => now - t <= 10000).length;

    let avgSpeed = 0;
    let maxSpeed = this.data.maxSpeed;
    let avgPower = 0;

    if (this.punchEvents.length > 0) {
      const elapsedSeconds = Math.max(
        (now - this.punchEvents[0].startTime) / 1000,
        1
      );
      avgSpeed = Math.round((this.punchEvents.length / elapsedSeconds) * 10) / 10;
      maxSpeed = Math.max(maxSpeed, lastSecond);
      avgPower = Math.round(
        this.punchEvents.reduce((sum, e) => sum + e.powerIndex, 0) / this.punchEvents.length * 10
      ) / 10;
    }

    this.setData({
      speedDisplay: lastSecond.toString(),
      currentPpm: lastTenSeconds * 6,
      avgSpeed,
      maxSpeed,
      avgPower
    });
  },

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
  },

  clearTimers() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.statsInterval) clearInterval(this.statsInterval);
    this.timerInterval = null;
    this.statsInterval = null;
  }
});