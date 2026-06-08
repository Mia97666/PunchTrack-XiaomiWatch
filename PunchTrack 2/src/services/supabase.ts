import "react-native-url-polyfill/auto";

import { createClient } from "@supabase/supabase-js";

import type { TrainingSession } from "@/types/training";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;

export async function syncTrainingSession(session: TrainingSession) {
  if (!supabase) return { skipped: true };

  const { error } = await supabase.from("training_sessions").upsert({
    id: session.id,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    total_punches: session.totalPunches,
    avg_speed: session.avgSpeed,
    max_speed: session.maxSpeed,
    avg_ppm: session.avgPpm,
    best_combo: session.bestCombo,
    training_mode: session.trainingMode,
    rounds: session.rounds,
    round_duration_seconds: session.roundDurationSeconds,
    rest_duration_seconds: session.restDurationSeconds,
    round_punches: session.roundPunches,
    jab_count: session.punchTypeCounts.jab,
    cross_count: session.punchTypeCounts.cross,
    hook_count: session.punchTypeCounts.hook,
    uppercut_count: session.punchTypeCounts.uppercut,
    avg_power: session.avgPower,
  });

  if (error) throw error;
  return { skipped: false };
}
