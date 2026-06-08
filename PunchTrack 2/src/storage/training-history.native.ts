import * as SQLite from "expo-sqlite";

import type { TrainingSession } from "@/types/training";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb() {
  dbPromise ??= SQLite.openDatabaseAsync("punchtrack.db");
  return dbPromise;
}

export async function initHistoryStore() {
  const db = await getDb();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS training_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      total_punches INTEGER NOT NULL,
      avg_speed REAL NOT NULL,
      max_speed REAL NOT NULL,
      avg_ppm REAL NOT NULL,
      best_combo INTEGER NOT NULL,
      training_mode TEXT NOT NULL DEFAULT 'type',
      rounds INTEGER NOT NULL,
      round_duration_seconds INTEGER NOT NULL,
      rest_duration_seconds INTEGER NOT NULL,
      round_punches TEXT NOT NULL,
      punch_type_counts TEXT NOT NULL,
      avg_power REAL NOT NULL
    );
  `);
  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(training_sessions)");
  if (!columns.some((column) => column.name === "training_mode")) {
    await db.execAsync("ALTER TABLE training_sessions ADD COLUMN training_mode TEXT NOT NULL DEFAULT 'type';");
  }
}

export async function loadSessions(limit = 50): Promise<TrainingSession[]> {
  await initHistoryStore();
  const db = await getDb();
  const rows = await db.getAllAsync<Record<string, string | number>>(
    "SELECT * FROM training_sessions ORDER BY started_at DESC LIMIT ?",
    [limit],
  );

  return rows.map((row) => ({
    id: String(row.id),
    startedAt: String(row.started_at),
    endedAt: String(row.ended_at),
    totalPunches: Number(row.total_punches),
    avgSpeed: Number(row.avg_speed),
    maxSpeed: Number(row.max_speed),
    avgPpm: Number(row.avg_ppm),
    bestCombo: Number(row.best_combo),
    trainingMode: String(row.training_mode) === "speed" ? "speed" : "type",
    rounds: Number(row.rounds),
    roundDurationSeconds: Number(row.round_duration_seconds),
    restDurationSeconds: Number(row.rest_duration_seconds),
    roundPunches: JSON.parse(String(row.round_punches)),
    punchTypeCounts: JSON.parse(String(row.punch_type_counts)),
    avgPower: Number(row.avg_power),
  }));
}

export async function saveSession(session: TrainingSession) {
  await initHistoryStore();
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO training_sessions (
      id, started_at, ended_at, total_punches, avg_speed, max_speed, avg_ppm,
      best_combo, training_mode, rounds, round_duration_seconds, rest_duration_seconds,
      round_punches, punch_type_counts, avg_power
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.startedAt,
      session.endedAt,
      session.totalPunches,
      session.avgSpeed,
      session.maxSpeed,
      session.avgPpm,
      session.bestCombo,
      session.trainingMode,
      session.rounds,
      session.roundDurationSeconds,
      session.restDurationSeconds,
      JSON.stringify(session.roundPunches),
      JSON.stringify(session.punchTypeCounts),
      session.avgPower,
    ],
  );
}

export async function clearSessions() {
  await initHistoryStore();
  const db = await getDb();
  await db.runAsync("DELETE FROM training_sessions");
}
