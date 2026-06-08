/// <reference types="node" />

import assert from "node:assert/strict";

import { shouldPlayRoundCue } from "../src/feedback/round-cue";
import { createTrainingFeedbackRunner } from "../src/feedback/feedback-runner";
import { summarizeTrainingHistory } from "../src/history/history-summary";
import { createMotionFrameMapper, motionToSensorFrame } from "../src/sensor/device-motion-frame";
import { PunchDetector } from "../src/sensor/punch-detector";
import { calculateLiveTrainingStats } from "../src/training/training-stats";
import type { SensorFrame } from "../src/types/training";

function frame(timestamp: number, values: Partial<SensorFrame>): SensorFrame {
  return {
    timestamp,
    ax: 0,
    ay: 0,
    az: 0,
    gx: 0,
    gy: 0,
    gz: 0,
    ...values,
  };
}

const typeDetector = new PunchDetector();
typeDetector.setSensitivity(5);
typeDetector.setMode("type");
assert.equal(
  typeDetector.process(frame(1_000, { az: 14 })),
  null,
  "type mode should wait for a full state-machine motion before counting",
);

const speedDetector = new PunchDetector();
speedDetector.setSensitivity(5);
speedDetector.setMode("speed");
const speedPunch = speedDetector.process(frame(2_000, { az: 14 }));
assert.ok(speedPunch, "speed mode should count a threshold crossing immediately");
if (!speedPunch) throw new Error("speed mode did not emit a punch");
assert.equal(speedPunch.type, "unknown", "speed mode should not pretend to classify punch type");
assert.equal(
  speedDetector.process(frame(2_100, { az: 16 })),
  null,
  "speed mode should still respect the debounce window",
);

assert.equal(
  speedDetector.process(frame(2_400, { az: 16 })),
  null,
  "speed mode should suppress likely return-motion peaks",
);

const laterPunch = speedDetector.process(frame(2_650, { az: 16 }));
assert.ok(laterPunch, "speed mode should count again after the return suppression window");
if (!laterPunch) throw new Error("speed mode did not emit after debounce");

const recoilDetector = new PunchDetector();
recoilDetector.setMode("speed");
const recoilPunches = [
  frame(3_000, { az: 11 }),
  frame(3_120, {}),
  frame(3_240, {}),
  frame(3_380, { ax: 30 }),
  frame(3_520, {}),
  frame(3_900, { az: 30 }),
]
  .map((sensorFrame) => recoilDetector.process(sensorFrame))
  .filter(Boolean);
assert.equal(recoilPunches.length, 2, "speed mode should count punch and next punch, not punch recoil");

const defaultSpeedDetector = new PunchDetector();
defaultSpeedDetector.setMode("speed");
const straightPunch = defaultSpeedDetector.process(frame(3_000, { az: 10 }));
assert.ok(straightPunch, "default speed mode should count a moderate straight punch");

const lowRotationTypeDetector = new PunchDetector();
lowRotationTypeDetector.setSensitivity(5);
lowRotationTypeDetector.setMode("type");
const lowRotationFrames = [
  frame(4_000, { az: 14 }),
  frame(4_050, { az: 14 }),
  frame(4_100, {}),
  frame(4_150, {}),
  frame(4_200, {}),
  frame(4_250, {}),
  frame(4_300, {}),
  frame(4_350, {}),
  frame(4_400, {}),
  frame(4_450, {}),
  frame(4_500, {}),
];
const lowRotationPunches = lowRotationFrames
  .map((sensorFrame) => lowRotationTypeDetector.process(sensorFrame))
  .filter(Boolean);
assert.equal(lowRotationPunches.length, 1, "type mode should count low-rotation straight punches");
assert.equal(lowRotationPunches[0]?.type, "jab", "low-rotation forward punches should classify as jab");

const motionFrame = motionToSensorFrame(
  {
    acceleration: { x: 1, y: -2, z: 9, timestamp: 12 },
    accelerationIncludingGravity: { x: 1, y: -2, z: 18.8, timestamp: 12 },
    rotationRate: { alpha: 180, beta: 90, gamma: -90, timestamp: 12 },
  },
  5_000,
);
assert.ok(motionFrame, "device motion with linear acceleration should produce a sensor frame");
if (!motionFrame) throw new Error("motion frame was null");
assert.equal(motionFrame.timestamp, 5_000, "motion frame should use the app clock timestamp");
assert.equal(motionFrame.ax, 1, "motion frame should use linear acceleration on x");
assert.equal(motionFrame.ay, -2, "motion frame should use linear acceleration on y");
assert.equal(motionFrame.az, 9, "motion frame should not include the gravity baseline");
assert.equal(Math.round(motionFrame.gx * 1000) / 1000, 3.142, "motion rotation alpha should convert to rad/s");
assert.equal(Math.round(motionFrame.gy * 1000) / 1000, 1.571, "motion rotation beta should convert to rad/s");
assert.equal(Math.round(motionFrame.gz * 1000) / 1000, -1.571, "motion rotation gamma should convert to rad/s");

const mapMotion = createMotionFrameMapper();
const restingFallback = mapMotion({
  acceleration: null,
  accelerationIncludingGravity: { x: 0, y: 0, z: 9.80665, timestamp: 1 },
  rotationRate: null,
});
assert.ok(restingFallback, "mapper should fall back when linear acceleration is unavailable");
const fallbackPunch = mapMotion(
  {
    acceleration: null,
    accelerationIncludingGravity: { x: 0, y: 0, z: 18.80665, timestamp: 2 },
    rotationRate: null,
  },
  6_000,
);
assert.ok(fallbackPunch, "fallback mapper should produce frames from accelerationIncludingGravity");
if (!fallbackPunch) throw new Error("fallback punch frame was null");
assert.ok(fallbackPunch.az > 7, "fallback mapper should remove the gravity baseline before detection");

const feedbackCalls: string[] = [];
const runFeedback = createTrainingFeedbackRunner({
  impact: async () => feedbackCalls.push("impact"),
  vibrate: () => feedbackCalls.push("vibrate"),
});

testFeedbackRunner().catch((error) => {
  throw error;
});

async function testFeedbackRunner() {
  await runFeedback({ hapticsEnabled: true });
  assert.deepEqual(feedbackCalls, ["impact", "vibrate"], "enabled punch feedback should vibrate without punch sound");

  feedbackCalls.length = 0;
  await runFeedback({ hapticsEnabled: false });
  assert.deepEqual(feedbackCalls, [], "disabled feedback should not run side effects");
}

const pausedStats = calculateLiveTrainingStats({
  phase: "paused",
  events: [{ endTime: 10_000, powerIndex: 20 }],
  startedAtMs: 0,
  nowMs: 20_000,
  previous: { currentSpeed: 1, currentPpm: 36, avgSpeed: 0.8, maxSpeed: 2, avgPower: 20 },
});
assert.equal(pausedStats.currentPpm, 36, "paused training should freeze PPM instead of decaying to zero");

assert.equal(
  shouldPlayRoundCue({ phase: "training", timeRemaining: 5, cueSeconds: 5 }),
  true,
  "round cue should play at the selected countdown second",
);
assert.equal(
  shouldPlayRoundCue({ phase: "training", timeRemaining: 4, cueSeconds: 5 }),
  false,
  "round cue should not play every second after the selected countdown",
);
assert.equal(
  shouldPlayRoundCue({ phase: "paused", timeRemaining: 5, cueSeconds: 5 }),
  false,
  "round cue should not play while paused",
);
assert.equal(
  shouldPlayRoundCue({ phase: "training", timeRemaining: 5, cueSeconds: 0 }),
  false,
  "round cue should stay silent when disabled",
);

const historySummary = summarizeTrainingHistory(
  [
    {
      id: "a",
      startedAt: "2026-06-05T08:00:00.000Z",
      endedAt: "2026-06-05T08:01:00.000Z",
      totalPunches: 12,
      avgSpeed: 1,
      maxSpeed: 3,
      avgPpm: 60,
      bestCombo: 4,
      trainingMode: "speed",
      rounds: 1,
      roundDurationSeconds: 60,
      restDurationSeconds: 20,
      roundPunches: [12],
      punchTypeCounts: { jab: 0, cross: 0, hook: 0, uppercut: 0, unknown: 12 },
      avgPower: 0,
    },
    {
      id: "b",
      startedAt: "2026-06-05T09:00:00.000Z",
      endedAt: "2026-06-05T09:01:00.000Z",
      totalPunches: 8,
      avgSpeed: 1,
      maxSpeed: 5,
      avgPpm: 60,
      bestCombo: 6,
      trainingMode: "type",
      rounds: 1,
      roundDurationSeconds: 60,
      restDurationSeconds: 20,
      roundPunches: [8],
      punchTypeCounts: { jab: 8, cross: 0, hook: 0, uppercut: 0, unknown: 0 },
      avgPower: 20,
    },
    {
      id: "c",
      startedAt: "2026-06-04T08:00:00.000Z",
      endedAt: "2026-06-04T08:01:00.000Z",
      totalPunches: 30,
      avgSpeed: 1,
      maxSpeed: 4,
      avgPpm: 60,
      bestCombo: 3,
      trainingMode: "speed",
      rounds: 1,
      roundDurationSeconds: 60,
      restDurationSeconds: 20,
      roundPunches: [30],
      punchTypeCounts: { jab: 0, cross: 0, hook: 0, uppercut: 0, unknown: 30 },
      avgPower: 0,
    },
  ],
  "combo",
);
assert.equal(historySummary.totals.trainingDays, 2, "history summary should count training days");
assert.equal(historySummary.totals.totalPunches, 50, "history summary should total punches");
assert.equal(historySummary.days[0]?.dateKey, "2026-06-05", "combo sort should rank the best-combo day first");
assert.equal(historySummary.days[0]?.sessionCount, 2, "daily history should aggregate sessions by date");
assert.equal(historySummary.days[0]?.totalPunches, 20, "daily history should aggregate punches by date");
assert.equal(historySummary.days[0]?.sessions[0]?.id, "b", "daily history should keep expandable session details newest first");
