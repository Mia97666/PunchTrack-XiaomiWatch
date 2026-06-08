import type { PunchEvent, PunchIntensity, PunchType, SensorFrame, TrainingMode } from "@/types/training";
import { clamp, makeId, round } from "@/utils/format";

type DetectorState = "idle" | "start" | "peak" | "end";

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

const sensitivityThresholds: Record<number, number> = {
  1: 12,
  2: 10,
  3: 8,
  4: 6.5,
  5: 5,
};

type CurrentMotion = {
  startTime: number;
  startHoldSince: number;
  endHoldSince?: number;
  peakTime: number;
  peakAcceleration: number;
  peakGyroscope: number;
  integral: number;
  frames: SensorFrame[];
};

export class PunchDetector {
  private state: DetectorState = "idle";
  private lastSmoothed?: SensorFrame;
  private current?: CurrentMotion;
  private lastPunchTime = 0;
  private calibrationPeaks: number[] = [];
  private calibratedThreshold?: number;
  private sensitivity = 3;
  private mode: TrainingMode = "type";

  setSensitivity(value: number) {
    this.sensitivity = clamp(Math.round(value), 1, 5);
    this.resetCalibration();
  }

  setMode(mode: TrainingMode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.state = "idle";
    this.current = undefined;
  }

  resetCalibration() {
    this.calibrationPeaks = [];
    this.calibratedThreshold = undefined;
  }

  reset() {
    this.state = "idle";
    this.current = undefined;
    this.lastPunchTime = 0;
    this.lastSmoothed = undefined;
    this.resetCalibration();
  }

  get isCalibrating() {
    return this.calibrationPeaks.length > 0 && this.calibrationPeaks.length < 10;
  }

  get threshold() {
    return this.calibratedThreshold ?? sensitivityThresholds[this.sensitivity] ?? 15;
  }

  process(frame: SensorFrame): PunchEvent | null {
    const smoothed = this.smooth(frame);
    const acceleration = magnitude(smoothed.ax, smoothed.ay, smoothed.az);
    const gyroscope = magnitude(smoothed.gx, smoothed.gy, smoothed.gz);

    if (this.mode === "speed") {
      return this.processSpeedFrame(smoothed, acceleration, gyroscope);
    }

    if (this.state === "idle") {
      if (acceleration > START_THRESHOLD) {
        this.current = {
          startTime: smoothed.timestamp,
          startHoldSince: smoothed.timestamp,
          peakTime: smoothed.timestamp,
          peakAcceleration: acceleration,
          peakGyroscope: gyroscope,
          integral: acceleration * 0.01,
          frames: [smoothed],
        };
        this.state = "start";
      }
      return null;
    }

    if (!this.current) {
      this.state = "idle";
      return null;
    }

    this.current.frames.push(smoothed);
    this.current.integral += acceleration * 0.01;

    if (acceleration > this.current.peakAcceleration) {
      this.current.peakAcceleration = acceleration;
      this.current.peakGyroscope = Math.max(this.current.peakGyroscope, gyroscope);
      this.current.peakTime = smoothed.timestamp;
      this.state = "peak";
    } else {
      this.current.peakGyroscope = Math.max(this.current.peakGyroscope, gyroscope);
    }

    const duration = smoothed.timestamp - this.current.startTime;
    if (duration > DISCARD_DURATION_MS) {
      this.state = "idle";
      this.current = undefined;
      return null;
    }

    if (this.state === "start" && smoothed.timestamp - this.current.startHoldSince < START_HOLD_MS) {
      return null;
    }

    if (acceleration < END_THRESHOLD) {
      this.current.endHoldSince ??= smoothed.timestamp;
      this.state = "end";
    } else {
      this.current.endHoldSince = undefined;
    }

    if (
      this.state === "end" &&
      this.current.endHoldSince &&
      smoothed.timestamp - this.current.endHoldSince >= END_HOLD_MS
    ) {
      const event = this.finishMotion(smoothed.timestamp);
      this.state = "idle";
      this.current = undefined;
      return event;
    }

    return null;
  }

  private smooth(frame: SensorFrame): SensorFrame {
    if (!this.lastSmoothed) {
      this.lastSmoothed = frame;
      return frame;
    }

    const smoothValue = (next: number, previous: number) =>
      LOW_PASS_ALPHA * next + (1 - LOW_PASS_ALPHA) * previous;

    const smoothed: SensorFrame = {
      timestamp: frame.timestamp,
      ax: smoothValue(frame.ax, this.lastSmoothed.ax),
      ay: smoothValue(frame.ay, this.lastSmoothed.ay),
      az: smoothValue(frame.az, this.lastSmoothed.az),
      gx: smoothValue(frame.gx, this.lastSmoothed.gx),
      gy: smoothValue(frame.gy, this.lastSmoothed.gy),
      gz: smoothValue(frame.gz, this.lastSmoothed.gz),
    };
    this.lastSmoothed = smoothed;
    return smoothed;
  }

  private finishMotion(endTime: number): PunchEvent | null {
    if (!this.current) return null;

    const duration = endTime - this.current.startTime;
    const peakAcceleration = this.current.peakAcceleration;
    const peakGyroscope = this.current.peakGyroscope;

    if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) return null;
    if (peakAcceleration < MIN_PEAK_ACCELERATION) return null;
    if (endTime - this.lastPunchTime < COOLDOWN_MS) return null;

    this.recordCalibrationPeak(peakAcceleration);

    const threshold = this.threshold;
    if (peakAcceleration < threshold) return null;

    this.lastPunchTime = endTime;
    const type = classifyPunch(this.current.frames);
    const powerIndex = clamp(peakAcceleration * (duration / 1000) + this.current.integral * 2, 0, 100);
    const qualityScore = scoreQuality(peakAcceleration, powerIndex, this.current.frames);

    return {
      id: makeId("punch"),
      startTime: this.current.startTime,
      peakTime: this.current.peakTime,
      endTime,
      peakAcceleration: round(peakAcceleration, 1),
      peakGyroscope: round(peakGyroscope, 1),
      type,
      intensity: classifyIntensity(peakAcceleration),
      powerIndex: round(powerIndex, 1),
      qualityScore,
    };
  }

  private processSpeedFrame(
    frame: SensorFrame,
    peakAcceleration: number,
    peakGyroscope: number,
  ): PunchEvent | null {
    if (peakAcceleration < this.threshold) return null;
    if (frame.timestamp - this.lastPunchTime < SPEED_RETURN_SUPPRESSION_MS) return null;

    this.recordCalibrationPeak(peakAcceleration);
    this.lastPunchTime = frame.timestamp;
    const powerIndex = clamp((peakAcceleration / 30) * 100, 0, 100);

    return {
      id: makeId("punch"),
      startTime: frame.timestamp,
      peakTime: frame.timestamp,
      endTime: frame.timestamp,
      peakAcceleration: round(peakAcceleration, 1),
      peakGyroscope: round(peakGyroscope, 1),
      type: "unknown",
      intensity: classifyIntensity(peakAcceleration),
      powerIndex: round(powerIndex, 1),
      qualityScore: 60,
    };
  }

  private recordCalibrationPeak(peakAcceleration: number) {
    if (this.calibratedThreshold) return;

    this.calibrationPeaks.push(peakAcceleration);
    if (this.calibrationPeaks.length >= 10) {
      const avg =
        this.calibrationPeaks.reduce((sum, value) => sum + value, 0) / this.calibrationPeaks.length;
      this.calibratedThreshold = Math.max(MIN_PEAK_ACCELERATION, avg * 0.6);
    }
  }
}

function magnitude(x: number, y: number, z: number) {
  return Math.sqrt(x * x + y * y + z * z);
}

function classifyIntensity(peakAcceleration: number): PunchIntensity {
  if (peakAcceleration >= 40) return "explosive";
  if (peakAcceleration >= 35) return "heavy";
  if (peakAcceleration >= 20) return "medium";
  return "light";
}

function classifyPunch(frames: SensorFrame[]): PunchType {
  const peak = frames.reduce((best, frame) => {
    const current = magnitude(frame.ax, frame.ay, frame.az);
    const previous = magnitude(best.ax, best.ay, best.az);
    return current > previous ? frame : best;
  }, frames[0]);

  const ax = Math.abs(peak.ax);
  const ay = Math.abs(peak.ay);
  const az = Math.abs(peak.az);
  const gz = Math.abs(peak.gz);

  if (az > 10 && gz > 5) return "cross";
  if (ax > az && gz > 8) return "hook";
  if (ay > ax && ay > az && ay > 8) return "uppercut";
  if (az > ax && az > ay && az > 8) return "jab";
  return "unknown";
}

function scoreQuality(peakAcceleration: number, powerIndex: number, frames: SensorFrame[]) {
  const values = frames.map((frame) => magnitude(frame.ax, frame.ay, frame.az));
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  const stability = clamp(100 - Math.sqrt(variance) * 8, 0, 100);
  const speedScore = clamp((peakAcceleration / 45) * 100, 0, 100);
  return Math.round(speedScore * 0.4 + powerIndex * 0.4 + stability * 0.2);
}
