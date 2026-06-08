import type { PunchEvent, TrainingPhase } from "@/types/training";
import { round } from "@/utils/format";

export type LiveTrainingStats = {
  currentSpeed: number;
  currentPpm: number;
  avgSpeed: number;
  maxSpeed: number;
  avgPower: number;
};

type StatsInput = {
  phase: TrainingPhase;
  events: Array<Pick<PunchEvent, "endTime" | "powerIndex">>;
  startedAtMs: number;
  nowMs: number;
  previous: LiveTrainingStats;
};

export function calculateLiveTrainingStats({
  phase,
  events,
  startedAtMs,
  nowMs,
  previous,
}: StatsInput): LiveTrainingStats {
  if (phase === "paused") return previous;

  const timestamps = events.map((event) => event.endTime);
  const lastSecond = timestamps.filter((time) => nowMs - time <= 1000).length;
  const lastTenSeconds = timestamps.filter((time) => nowMs - time <= 10000).length;
  const elapsedSeconds = Math.max((nowMs - startedAtMs) / 1000, 1);
  const avgPower =
    events.length > 0
      ? round(events.reduce((sum, event) => sum + event.powerIndex, 0) / events.length, 1)
      : previous.avgPower;

  return {
    currentSpeed: lastSecond,
    currentPpm: Math.round(lastTenSeconds * 6),
    avgSpeed: round(events.length / elapsedSeconds, 1),
    maxSpeed: Math.max(previous.maxSpeed, lastSecond),
    avgPower,
  };
}
