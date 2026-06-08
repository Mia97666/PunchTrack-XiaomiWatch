// Sensor utility for MIUI Watch OS (RTOS)
// Uses wx.getDeviceMotion() API

function startSensor(callback, interval = 10) {
  // MIUI Watch mini program supports device motion
  if (wx.startDeviceMotionListening) {
    wx.startDeviceMotionListening({
      interval: 'ui', // 'game' (20ms), 'ui' (60ms), 'normal' (200ms)
      success: function() {
        wx.onDeviceMotionChange(function(res) {
          const now = Date.now();
          const frame = {
            timestamp: now,
            ax: (res.accelerationIncludingGravity && res.accelerationIncludingGravity.x) || 0,
            ay: (res.accelerationIncludingGravity && res.accelerationIncludingGravity.y) || 0,
            az: (res.accelerationIncludingGravity && res.accelerationIncludingGravity.z) || 0,
            gx: (res.rotationRate && res.rotationRate.alpha * Math.PI / 180) || 0,
            gy: (res.rotationRate && res.rotationRate.beta * Math.PI / 180) || 0,
            gz: (res.rotationRate && res.rotationRate.gamma * Math.PI / 180) || 0
          };
          callback(frame);
        });
      },
      fail: function(err) {
        console.error('Failed to start device motion:', err);
      }
    });
  } else {
    console.warn('Device motion not available on this device');
  }
}

function stopSensor() {
  if (wx.stopDeviceMotionListening) {
    wx.stopDeviceMotionListening();
    wx.offDeviceMotionChange();
  }
}

function isSensorAvailable() {
  // Most MIUI watches support device motion
  return typeof wx.startDeviceMotionListening === 'function';
}

module.exports = {
  startSensor,
  stopSensor,
  isSensorAvailable
};