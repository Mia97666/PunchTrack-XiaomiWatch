// PunchDetector ported to JavaScript for MIUI Watch OS (RTOS)
// Based on the original TypeScript implementation

const START_THRESHOLD = 6;
const END_THRESHOLD = 3;
const MIN_PEAK_ACCELERATION = 8;
const START_HOLD_MS = 30;
const END_HOLD_MS = 100;
const MIN_DURATION_MS = 100;
const MAX_DURATION_MS = 700;
const DISCARD_DURATION_MS = 1200;
const COOLDOWN_MS = 300;
const SPEED_RETURN_SUPPRESSION_MS = 550;
const LOW_PASS_ALPHA = 0.2;

const sensitivityThresholds = {
  1: 12,
  2: 10,
  3: 8,
  4: 6.5,
  5: 5
};

const State = {
  IDLE: 'idle',
  START: 'start',
  PEAK: 'peak',
  END: 'end'
};

class PunchDetector {
  constructor() {
    this.state = State.IDLE;
    this.lastSmoothed = null;
    this.current = null;
    this.lastPunchTime = 0;
    this.calibrationPeaks = [];
    this.calibratedThreshold = null;
    this.sensitivity = 3;
    this.mode = 'type';
    this.punchIdCounter = 0;
  }

  setSensitivity(value) {
    this.sensitivity = Math.max(1, Math.min(5, Math.round(value)));
    this.resetCalibration();
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.state = State.IDLE;
    this.current = null;
  }

  resetCalibration() {
    this.calibrationPeaks = [];
    this.calibratedThreshold = null;
  }

  reset() {
    this.state = State.IDLE;
    this.current = null;
    this.lastPunchTime = 0;
    this.lastSmoothed = null;
    this.resetCalibration();
  }

  get isCalibrating() {
    return this.calibrationPeaks.length > 0 && this.calibrationPeaks.length < 10;
  }

  get threshold() {
    return this.calibratedThreshold || sensitivityThresholds[this.sensitivity] || 15;
  }

  process(frame) {
    const smoothed = this.smooth(frame);
    const acceleration = magnitude(smoothed.ax, smoothed.ay, smoothed.az);
    const gyroscope = magnitude(smoothed.gx, smoothed.gy, smoothed.gz);

    if (this.mode === 'speed') {
      return this.processSpeedFrame(smoothed, acceleration, gyroscope);
    }

    if (this.state === State.IDLE) {
      if (acceleration > START_THRESHOLD) {
        this.current = {
          startTime: smoothed.timestamp,
          startHoldSince: smoothed.timestamp,
          peakTime: smoothed.timestamp,
          peakAcceleration: acceleration,
          peakGyroscope: gyroscope,
          integral: acceleration * 0.01,
          frames: [smoothed]
        };
        this.state = State.START;
      }
      return null;
    }

    if (!this.current) {
      this.state = State.IDLE;
      return null;
    }

    this.current.frames.push(smoothed);
    this.current.integral += acceleration * 0.01;

    if (acceleration > this.current.peakAcceleration) {
      this.current.peakAcceleration = acceleration;
      this.current.peakGyroscope = Math.max(this.current.peakGyroscope, gyroscope);
      this.current.peakTime = smoothed.timestamp;
      this.state = State.PEAK;
    } else {
      this.current.peakGyroscope = Math.max(this.current.peakGyroscope, gyroscope);
    }

    const duration = smoothed.timestamp - this.current.startTime;
    if (duration > DISCARD_DURATION_MS) {
      this.state = State.IDLE;
      this.current = null;
      return null;
    }

    if (this.state === State.START &&
        smoothed.timestamp - this.current.startHoldSince < START_HOLD_MS) {
      return null;
    }

    if (acceleration < END_THRESHOLD) {
      if (this.current.endHoldSince === undefined) {
        this.current.endHoldSince = smoothed.timestamp;
      }
      this.state = State.END;
    } else {
      this.current.endHoldSince = undefined;
    }

    if (this.state === State.END &&
        this.current.endHoldSince !== undefined &&
        smoothed.timestamp - this.current.endHoldSince >= END_HOLD_MS) {
      const event = this.finishMotion(smoothed.timestamp);
      this.state = State.IDLE;
      this.current = null;
      return event;
    }

    return null;
  }

  smooth(frame) {
    if (!this.lastSmoothed) {
      this.lastSmoothed = frame;
      return frame;
    }

    const smoothValue = (next, prev) => LOW_PASS_ALPHA * next + (1 - LOW_PASS_ALPHA) * prev;

    const smoothed = {
      timestamp: frame.timestamp,
      ax: smoothValue(frame.ax, this.lastSmoothed.ax),
      ay: smoothValue(frame.ay, this.lastSmoothed.ay),
      az: smoothValue(frame.az, this.lastSmoothed.az),
      gx: smoothValue(frame.gx, this.lastSmoothed.gx),
      gy: smoothValue(frame.gy, this.lastSmoothed.gy),
      gz: smoothValue(frame.gz, this.lastSmoothed.gz)
    };
    this.lastSmoothed = smoothed;
    return smoothed;
  }

  finishMotion(endTime) {
    if (!this.current) return null;

    const duration = endTime - this.current.startTime;
    const peakAccel = this.current.peakAcceleration;
    const peakGyro = this.current.peakGyroscope;

    if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) return null;
    if (peakAccel < MIN_PEAK_ACCELERATION) return null;
    if (endTime - this.lastPunchTime < COOLDOWN_MS) return null;

    this.recordCalibrationPeak(peakAccel);

    if (peakAccel < this.threshold) return null;

    this.lastPunchTime = endTime;
    const type = classifyPunch(this.current.frames);
    const powerIndex = Math.min(100, Math.max(0,
      peakAccel * (duration / 1000) + this.current.integral * 2));
    const qualityScore = scoreQuality(peakAccel, powerIndex, this.current.frames);

    this.punchIdCounter++;
    return {
      id: 'punch_' + this.punchIdCounter,
      startTime: this.current.startTime,
      peakTime: this.current.peakTime,
      endTime: endTime,
      peakAcceleration: Math.round(peakAccel * 10) / 10,
      peakGyroscope: Math.round(peakGyro * 10) / 10,
      type: type,
      intensity: classifyIntensity(peakAccel),
      powerIndex: Math.round(powerIndex * 10) / 10,
      qualityScore: qualityScore
    };
  }

  processSpeedFrame(frame, peakAcceleration, peakGyroscope) {
    if (peakAcceleration < this.threshold) return null;
    if (frame.timestamp - this.lastPunchTime < SPEED_RETURN_SUPPRESSION_MS) return null;

    this.recordCalibrationPeak(peakAcceleration);
    this.lastPunchTime = frame.timestamp;
    const powerIndex = Math.min(100, Math.max(0, (peakAcceleration / 30) * 100));

    this.punchIdCounter++;
    return {
      id: 'punch_' + this.punchIdCounter,
      startTime: frame.timestamp,
      peakTime: frame.timestamp,
      endTime: frame.timestamp,
      peakAcceleration: Math.round(peakAcceleration * 10) / 10,
      peakGyroscope: Math.round(peakGyroscope * 10) / 10,
      type: 'unknown',
      intensity: classifyIntensity(peakAcceleration),
      powerIndex: Math.round(powerIndex * 10) / 10,
      qualityScore: 60
    };
  }

  recordCalibrationPeak(peakAcceleration) {
    if (this.calibratedThreshold) return;

    this.calibrationPeaks.push(peakAcceleration);
    if (this.calibrationPeaks.length >= 10) {
      const avg = this.calibrationPeaks.reduce((sum, v) => sum + v, 0) / this.calibrationPeaks.length;
      this.calibratedThreshold = Math.max(MIN_PEAK_ACCELERATION, avg * 0.6);
    }
  }
}

function magnitude(x, y, z) {
  return Math.sqrt(x * x + y * y + z * z);
}

function classifyIntensity(peakAcceleration) {
  if (peakAcceleration >= 40) return 'explosive';
  if (peakAcceleration >= 35) return 'heavy';
  if (peakAcceleration >= 20) return 'medium';
  return 'light';
}

function classifyPunch(frames) {
  let peak = frames[0];
  let peakMag = magnitude(peak.ax, peak.ay, peak.az);

  frames.forEach(frame => {
    const mag = magnitude(frame.ax, frame.ay, frame.az);
    if (mag > peakMag) {
      peakMag = mag;
      peak = frame;
    }
  });

  const ax = Math.abs(peak.ax);
  const ay = Math.abs(peak.ay);
  const az = Math.abs(peak.az);
  const gz = Math.abs(peak.gz);

  if (az > 10 && gz > 5) return 'cross';
  if (ax > az && gz > 8) return 'hook';
  if (ay > ax && ay > az && ay > 8) return 'uppercut';
  if (az > ax && az > ay && az > 8) return 'jab';
  return 'unknown';
}

function scoreQuality(peakAcceleration, powerIndex, frames) {
  const values = frames.map(f => magnitude(f.ax, f.ay, f.az));
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - avg) * (v - avg), 0) / values.length;
  const stability = Math.min(100, Math.max(0, 100 - Math.sqrt(variance) * 8));
  const speedScore = Math.min(100, Math.max(0, (peakAcceleration / 45) * 100));
  return Math.round(speedScore * 0.4 + powerIndex * 0.4 + stability * 0.2);
}

module.exports = { PunchDetector };