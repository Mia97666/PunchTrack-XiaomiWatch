export type ThemeMode = "dark" | "light";
export type Language = "zh" | "en";
export type SensorStatus = "standby" | "calibrating" | "active" | "unavailable";
export type TrainingPhase = "idle" | "training" | "paused" | "resting" | "complete";
export type TrainingMode = "speed" | "type";
export type PunchType = "jab" | "cross" | "hook" | "uppercut" | "unknown";
export type PunchIntensity = "light" | "medium" | "heavy" | "explosive";
export type RoundCueSeconds = 0 | 3 | 5 | 10;

export type TrainingSettings = {
  trainingMode: TrainingMode;
  roundDurationSeconds: number;
  totalRounds: number;
  restDurationSeconds: number;
  sensitivity: 1 | 2 | 3 | 4 | 5;
  soundEnabled: boolean;
  roundCueSeconds: RoundCueSeconds;
  hapticsEnabled: boolean;
  theme: ThemeMode;
  language: Language;
};

export type SensorFrame = {
  timestamp: number;
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
};

export type PunchEvent = {
  id: string;
  startTime: number;
  peakTime: number;
  endTime: number;
  peakAcceleration: number;
  peakGyroscope: number;
  type: PunchType;
  intensity: PunchIntensity;
  powerIndex: number;
  qualityScore: number;
};

export type TrainingSession = {
  id: string;
  startedAt: string;
  endedAt: string;
  totalPunches: number;
  avgSpeed: number;
  maxSpeed: number;
  avgPpm: number;
  bestCombo: number;
  trainingMode: TrainingMode;
  rounds: number;
  roundDurationSeconds: number;
  restDurationSeconds: number;
  roundPunches: number[];
  punchTypeCounts: Record<PunchType, number>;
  avgPower: number;
};

export type TrainingSnapshot = {
  phase: TrainingPhase;
  sensorStatus: SensorStatus;
  currentRound: number;
  totalRounds: number;
  timeRemaining: number;
  restRemaining: number;
  totalPunches: number;
  currentSpeed: number;
  currentPpm: number;
  avgSpeed: number;
  maxSpeed: number;
  bestCombo: number;
  currentCombo: number;
  avgPower: number;
  latestPunch?: PunchEvent;
  punchTypeCounts: Record<PunchType, number>;
  roundPunches: number[];
  waveform: number[];
};
