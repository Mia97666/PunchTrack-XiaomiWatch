import type { TrainingSession } from "@/types/training";

export type HistorySortMode = "punches" | "date" | "combo";

export type DailyTrainingSummary = {
  dateKey: string;
  timestamp: number;
  totalPunches: number;
  maxSpeed: number;
  bestCombo: number;
  sessionCount: number;
  sessions: TrainingSession[];
};

export type TrainingHistorySummary = {
  totals: {
    trainingDays: number;
    totalPunches: number;
    totalSessions: number;
  };
  days: DailyTrainingSummary[];
};

export function summarizeTrainingHistory(
  sessions: TrainingSession[],
  sortMode: HistorySortMode = "date",
): TrainingHistorySummary {
  const daily = new Map<string, DailyTrainingSummary>();

  sessions.forEach((session) => {
    const date = new Date(session.startedAt);
    const dateKey = formatDateKey(date);
    const existing =
      daily.get(dateKey) ??
      ({
        dateKey,
        timestamp: startOfLocalDay(date).getTime(),
        totalPunches: 0,
        maxSpeed: 0,
        bestCombo: 0,
        sessionCount: 0,
        sessions: [],
      } satisfies DailyTrainingSummary);

    existing.totalPunches += session.totalPunches;
    existing.maxSpeed = Math.max(existing.maxSpeed, session.maxSpeed);
    existing.bestCombo = Math.max(existing.bestCombo, session.bestCombo);
    existing.sessionCount += 1;
    existing.sessions.push(session);
    daily.set(dateKey, existing);
  });

  const days = sortDailySummaries(
    [...daily.values()].map((day) => ({
      ...day,
      sessions: [...day.sessions].sort(
        (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      ),
    })),
    sortMode,
  );

  return {
    totals: {
      trainingDays: days.length,
      totalPunches: sessions.reduce((sum, session) => sum + session.totalPunches, 0),
      totalSessions: sessions.length,
    },
    days,
  };
}

function sortDailySummaries(days: DailyTrainingSummary[], sortMode: HistorySortMode) {
  return days.sort((a, b) => {
    if (sortMode === "punches") return b.totalPunches - a.totalPunches || b.timestamp - a.timestamp;
    if (sortMode === "combo") return b.bestCombo - a.bestCombo || b.totalPunches - a.totalPunches;
    return b.timestamp - a.timestamp;
  });
}

function formatDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
