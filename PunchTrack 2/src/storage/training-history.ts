import "expo-sqlite/localStorage/install";

import type { TrainingMode, TrainingSession } from "@/types/training";

const HISTORY_KEY = "punchtrack.history";

export async function initHistoryStore() {
  localStorage.getItem(HISTORY_KEY);
}

export async function loadSessions(limit = 50): Promise<TrainingSession[]> {
  try {
    const rows = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as TrainingSession[];
    return rows
      .map((session) => ({
        ...session,
        trainingMode: (session.trainingMode === "speed" ? "speed" : "type") as TrainingMode,
      }))
      .slice(0, limit);
  } catch {
    return [];
  }
}

export async function saveSession(session: TrainingSession) {
  const rows = await loadSessions(100);
  const next = [session, ...rows.filter((item) => item.id !== session.id)].slice(0, 50);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}

export async function clearSessions() {
  localStorage.removeItem(HISTORY_KEY);
}
