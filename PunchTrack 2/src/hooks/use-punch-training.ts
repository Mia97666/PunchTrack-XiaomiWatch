import { DeviceMotion } from "expo-sensors";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { shouldPlayRoundCue } from "@/feedback/round-cue";
import { playRoundCue, runTrainingFeedback } from "@/feedback/training-feedback";
import { createMotionFrameMapper } from "@/sensor/device-motion-frame";
import { PunchDetector } from "@/sensor/punch-detector";
import { syncTrainingSession } from "@/services/supabase";
import { clearSessions, loadSessions, saveSession } from "@/storage/training-history";
import { defaultSettings, loadSettings, saveSettings } from "@/storage/preferences";
import { calculateLiveTrainingStats } from "@/training/training-stats";
import type {
  PunchEvent,
  PunchType,
  SensorFrame,
  SensorStatus,
  TrainingPhase,
  TrainingSession,
  TrainingSettings,
  TrainingSnapshot,
} from "@/types/training";
import { clamp, makeId, round } from "@/utils/format";

const WAVEFORM_MAX = 90;
const COMBO_WINDOW_MS = 600;

function initialSnapshot(settings: TrainingSettings): TrainingSnapshot {
  return {
    phase: "idle",
    sensorStatus: "standby",
    currentRound: 1,
    totalRounds: settings.totalRounds,
    timeRemaining: settings.roundDurationSeconds,
    restRemaining: settings.restDurationSeconds,
    totalPunches: 0,
    currentSpeed: 0,
    currentPpm: 0,
    avgSpeed: 0,
    maxSpeed: 0,
    bestCombo: 0,
    currentCombo: 0,
    avgPower: 0,
    punchTypeCounts: emptyPunchCounts(),
    roundPunches: Array(settings.totalRounds).fill(0),
    waveform: [],
  };
}

export function usePunchTraining() {
  const [settings, setSettingsState] = useState<TrainingSettings>(() => loadSettings());
  const [snapshot, setSnapshot] = useState<TrainingSnapshot>(() => initialSnapshot(loadSettings()));
  const [history, setHistory] = useState<TrainingSession[]>([]);

  const detectorRef = useRef(new PunchDetector());
  const motionFrameMapperRef = useRef(createMotionFrameMapper());
  const settingsRef = useRef(settings);
  const phaseRef = useRef<TrainingPhase>("idle");
  const pausedFromRef = useRef<TrainingPhase>("training");
  const sensorStatusRef = useRef<SensorStatus>("standby");
  const startedAtRef = useRef<Date | null>(null);
  const totalPunchesRef = useRef(0);
  const currentRoundRef = useRef(1);
  const timeRemainingRef = useRef(settings.roundDurationSeconds);
  const restRemainingRef = useRef(settings.restDurationSeconds);
  const roundPunchesRef = useRef<number[]>(Array(settings.totalRounds).fill(0));
  const punchEventsRef = useRef<PunchEvent[]>([]);
  const currentComboRef = useRef(0);
  const bestComboRef = useRef(0);
  const maxSpeedRef = useRef(0);
  const currentSpeedRef = useRef(0);
  const currentPpmRef = useRef(0);
  const avgSpeedRef = useRef(0);
  const avgPowerRef = useRef(0);
  const latestPunchRef = useRef<PunchEvent | undefined>(undefined);
  const waveformRef = useRef<number[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statsRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshHistory = useCallback(async () => {
    setHistory(await loadSessions());
  }, []);

  useEffect(() => {
    refreshHistory().catch(() => undefined);
  }, [refreshHistory]);

  const publish = useCallback(() => {
    setSnapshot({
      phase: phaseRef.current,
      sensorStatus: sensorStatusRef.current,
      currentRound: currentRoundRef.current,
      totalRounds: settingsRef.current.totalRounds,
      timeRemaining: timeRemainingRef.current,
      restRemaining: restRemainingRef.current,
      totalPunches: totalPunchesRef.current,
      currentSpeed: currentSpeedRef.current,
      currentPpm: currentPpmRef.current,
      avgSpeed: avgSpeedRef.current,
      maxSpeed: maxSpeedRef.current,
      bestCombo: bestComboRef.current,
      currentCombo: currentComboRef.current,
      avgPower: avgPowerRef.current,
      latestPunch: latestPunchRef.current,
      punchTypeCounts: countPunchTypes(punchEventsRef.current),
      roundPunches: [...roundPunchesRef.current],
      waveform: [...waveformRef.current],
    });
  }, []);

  const setSettings = useCallback(
    (next: TrainingSettings) => {
      const normalized: TrainingSettings = {
        ...next,
        trainingMode: next.trainingMode === "speed" ? "speed" : "type",
        roundDurationSeconds: clamp(next.roundDurationSeconds, 60, 600),
        totalRounds: clamp(next.totalRounds, 1, 12),
        restDurationSeconds: clamp(next.restDurationSeconds, 10, 180),
        sensitivity: clamp(next.sensitivity, 1, 5) as TrainingSettings["sensitivity"],
        roundCueSeconds: ([0, 3, 5, 10].includes(next.roundCueSeconds) ? next.roundCueSeconds : 5) as TrainingSettings["roundCueSeconds"],
      };
      settingsRef.current = normalized;
      setSettingsState(normalized);
      saveSettings(normalized);
      detectorRef.current.setSensitivity(normalized.sensitivity);
      detectorRef.current.setMode(normalized.trainingMode);

      if (phaseRef.current === "idle" || phaseRef.current === "complete") {
        timeRemainingRef.current = normalized.roundDurationSeconds;
        restRemainingRef.current = normalized.restDurationSeconds;
        roundPunchesRef.current = Array(normalized.totalRounds).fill(0);
        publish();
      }
    },
    [publish],
  );

  useEffect(() => {
    detectorRef.current.setSensitivity(settings.sensitivity);
    detectorRef.current.setMode(settings.trainingMode);
    settingsRef.current = settings;
  }, [settings]);

  const calculateStats = useCallback(() => {
    const now = Date.now();
    const startedAt = startedAtRef.current?.getTime() ?? now;

    const stats = calculateLiveTrainingStats({
      phase: phaseRef.current,
      events: punchEventsRef.current,
      startedAtMs: startedAt,
      nowMs: now,
      previous: {
        currentSpeed: currentSpeedRef.current,
        currentPpm: currentPpmRef.current,
        avgSpeed: avgSpeedRef.current,
        maxSpeed: maxSpeedRef.current,
        avgPower: avgPowerRef.current,
      },
    });

    currentSpeedRef.current = stats.currentSpeed;
    currentPpmRef.current = stats.currentPpm;
    avgSpeedRef.current = stats.avgSpeed;
    maxSpeedRef.current = stats.maxSpeed;
    avgPowerRef.current = stats.avgPower;
  }, []);

  const registerPunch = useCallback(
    (event: PunchEvent) => {
      if (phaseRef.current !== "training") return;

      const previous = punchEventsRef.current[punchEventsRef.current.length - 1];
      punchEventsRef.current.push(event);
      latestPunchRef.current = event;
      totalPunchesRef.current += 1;

      const roundIndex = Math.max(0, currentRoundRef.current - 1);
      roundPunchesRef.current[roundIndex] = (roundPunchesRef.current[roundIndex] ?? 0) + 1;

      if (!previous || event.endTime - previous.endTime > COMBO_WINDOW_MS) {
        currentComboRef.current = 1;
      } else {
        currentComboRef.current += 1;
      }
      bestComboRef.current = Math.max(bestComboRef.current, currentComboRef.current);

      sensorStatusRef.current = totalPunchesRef.current < 10 ? "calibrating" : "active";
      calculateStats();

      runTrainingFeedback(settingsRef.current).catch(() => undefined);

      publish();
    },
    [calculateStats, publish],
  );

  useEffect(() => {
    let mounted = true;
    let motionSub: { remove: () => void } | undefined;

    async function subscribe() {
      const motionAvailable = await DeviceMotion.isAvailableAsync();

      if (!mounted) return;
      if (!motionAvailable) {
        sensorStatusRef.current = "unavailable";
        publish();
        return;
      }

      const permission = await DeviceMotion.getPermissionsAsync();
      const permissionResult =
        permission.granted || !permission.canAskAgain ? permission : await DeviceMotion.requestPermissionsAsync();

      if (!mounted) return;
      if (!permissionResult.granted) {
        sensorStatusRef.current = "unavailable";
        publish();
        return;
      }

      if (process.env.EXPO_OS !== "web") {
        DeviceMotion.setUpdateInterval(10);
      }

      motionSub = DeviceMotion.addListener((motion) => {
        const frame = motionFrameMapperRef.current(motion);
        if (!frame) return;
        if (phaseRef.current !== "training") return;

        const value = Math.sqrt(frame.ax ** 2 + frame.ay ** 2 + frame.az ** 2);
        waveformRef.current = [...waveformRef.current.slice(-WAVEFORM_MAX + 1), Math.min(value, 45)];

        const punch = detectorRef.current.process(frame);
        if (punch) registerPunch(punch);
      });

      sensorStatusRef.current = "standby";
      publish();
    }

    subscribe().catch(() => {
      sensorStatusRef.current = "unavailable";
      publish();
    });

    return () => {
      mounted = false;
      motionSub?.remove();
    };
  }, [publish, registerPunch]);

  const clearTimers = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (statsRef.current) clearInterval(statsRef.current);
    timerRef.current = null;
    statsRef.current = null;
  }, []);

  const finishTraining = useCallback(async () => {
    if (!startedAtRef.current || totalPunchesRef.current === 0) {
      phaseRef.current = "idle";
      clearTimers();
      publish();
      return;
    }

    clearTimers();
    calculateStats();
    phaseRef.current = "complete";
    const endedAt = new Date();
    const counts = countPunchTypes(punchEventsRef.current);
    const session: TrainingSession = {
      id: makeId("session"),
      startedAt: startedAtRef.current.toISOString(),
      endedAt: endedAt.toISOString(),
      totalPunches: totalPunchesRef.current,
      avgSpeed: avgSpeedRef.current,
      maxSpeed: maxSpeedRef.current,
      avgPpm: Math.round(avgSpeedRef.current * 60),
      bestCombo: bestComboRef.current,
      trainingMode: settingsRef.current.trainingMode,
      rounds: settingsRef.current.totalRounds,
      roundDurationSeconds: settingsRef.current.roundDurationSeconds,
      restDurationSeconds: settingsRef.current.restDurationSeconds,
      roundPunches: [...roundPunchesRef.current],
      punchTypeCounts: counts,
      avgPower: avgPowerRef.current,
    };

    await saveSession(session);
    refreshHistory().catch(() => undefined);
    syncTrainingSession(session).catch(() => undefined);
    publish();
  }, [calculateStats, clearTimers, publish, refreshHistory]);

  const tick = useCallback(() => {
    if (phaseRef.current === "training") {
      timeRemainingRef.current -= 1;
      if (
        shouldPlayRoundCue({
          phase: phaseRef.current,
          timeRemaining: timeRemainingRef.current,
          cueSeconds: settingsRef.current.roundCueSeconds,
        })
      ) {
        playRoundCue(settingsRef.current.roundCueSeconds).catch(() => undefined);
      }
      if (timeRemainingRef.current <= 0) {
        if (currentRoundRef.current >= settingsRef.current.totalRounds) {
          finishTraining().catch(() => undefined);
          return;
        }
        phaseRef.current = "resting";
        restRemainingRef.current = settingsRef.current.restDurationSeconds;
      }
    } else if (phaseRef.current === "resting") {
      restRemainingRef.current -= 1;
      if (restRemainingRef.current <= 0) {
        currentRoundRef.current += 1;
        timeRemainingRef.current = settingsRef.current.roundDurationSeconds;
        phaseRef.current = "training";
      }
    }

    calculateStats();
    publish();
  }, [calculateStats, finishTraining, publish]);

  const startTraining = useCallback(() => {
    detectorRef.current.reset();
    detectorRef.current.setSensitivity(settingsRef.current.sensitivity);
    detectorRef.current.setMode(settingsRef.current.trainingMode);
    phaseRef.current = "training";
    sensorStatusRef.current = sensorStatusRef.current === "unavailable" ? "unavailable" : "calibrating";
    startedAtRef.current = new Date();
    totalPunchesRef.current = 0;
    currentRoundRef.current = 1;
    timeRemainingRef.current = settingsRef.current.roundDurationSeconds;
    restRemainingRef.current = settingsRef.current.restDurationSeconds;
    roundPunchesRef.current = Array(settingsRef.current.totalRounds).fill(0);
    punchEventsRef.current = [];
    currentComboRef.current = 0;
    bestComboRef.current = 0;
    maxSpeedRef.current = 0;
    currentSpeedRef.current = 0;
    currentPpmRef.current = 0;
    avgSpeedRef.current = 0;
    avgPowerRef.current = 0;
    latestPunchRef.current = undefined;
    waveformRef.current = [];
    clearTimers();
    timerRef.current = setInterval(tick, 1000);
    statsRef.current = setInterval(() => {
      calculateStats();
      publish();
    }, 250);
    publish();
  }, [calculateStats, clearTimers, publish, tick]);

  const pauseTraining = useCallback(() => {
    if (phaseRef.current !== "training" && phaseRef.current !== "resting") return;
    pausedFromRef.current = phaseRef.current;
    phaseRef.current = "paused";
    publish();
  }, [publish]);

  const resumeTraining = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    phaseRef.current = pausedFromRef.current;
    publish();
  }, [publish]);

  const resetTraining = useCallback(() => {
    clearTimers();
    detectorRef.current.reset();
    motionFrameMapperRef.current = createMotionFrameMapper();
    phaseRef.current = "idle";
    sensorStatusRef.current = sensorStatusRef.current === "unavailable" ? "unavailable" : "standby";
    startedAtRef.current = null;
    totalPunchesRef.current = 0;
    currentRoundRef.current = 1;
    timeRemainingRef.current = settingsRef.current.roundDurationSeconds;
    restRemainingRef.current = settingsRef.current.restDurationSeconds;
    roundPunchesRef.current = Array(settingsRef.current.totalRounds).fill(0);
    punchEventsRef.current = [];
    currentComboRef.current = 0;
    bestComboRef.current = 0;
    maxSpeedRef.current = 0;
    currentSpeedRef.current = 0;
    currentPpmRef.current = 0;
    avgSpeedRef.current = 0;
    avgPowerRef.current = 0;
    latestPunchRef.current = undefined;
    waveformRef.current = [];
    publish();
  }, [clearTimers, publish]);

  const simulatePunch = useCallback(() => {
    const now = Date.now();
    registerPunch({
      id: makeId("punch"),
      startTime: now - 180,
      peakTime: now - 90,
      endTime: now,
      peakAcceleration: 24,
      peakGyroscope: 7,
      type: settingsRef.current.trainingMode === "speed" ? "unknown" : "jab",
      intensity: "medium",
      powerIndex: 52,
      qualityScore: settingsRef.current.trainingMode === "speed" ? 60 : 86,
    });
  }, [registerPunch]);

  const clearHistory = useCallback(async () => {
    await clearSessions();
    await refreshHistory();
  }, [refreshHistory]);

  useEffect(() => clearTimers, [clearTimers]);

  return useMemo(
    () => ({
      settings,
      snapshot,
      history,
      setSettings,
      startTraining,
      pauseTraining,
      resumeTraining,
      finishTraining,
      resetTraining,
      simulatePunch,
      clearHistory,
      defaultSettings,
    }),
    [
      settings,
      snapshot,
      history,
      setSettings,
      startTraining,
      pauseTraining,
      resumeTraining,
      finishTraining,
      resetTraining,
      simulatePunch,
      clearHistory,
    ],
  );
}

function countPunchTypes(events: PunchEvent[]) {
  const counts = emptyPunchCounts();
  events.forEach((event) => {
    counts[event.type] += 1;
  });
  return counts;
}

function emptyPunchCounts(): Record<PunchType, number> {
  return {
    jab: 0,
    cross: 0,
    hook: 0,
    uppercut: 0,
    unknown: 0,
  };
}
