import "expo-sqlite/localStorage/install";

import type { TrainingSettings } from "@/types/training";

const SETTINGS_KEY = "punchtrack.settings";

export const defaultSettings: TrainingSettings = {
  trainingMode: "type",
  roundDurationSeconds: 180,
  totalRounds: 3,
  restDurationSeconds: 60,
  sensitivity: 3,
  soundEnabled: true,
  roundCueSeconds: 5,
  hapticsEnabled: true,
  theme: "dark",
  language: "zh",
};

export function loadSettings(): TrainingSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    const parsed = { ...defaultSettings, ...JSON.parse(raw) } as TrainingSettings;
    const trainingMode =
      parsed.trainingMode === "speed" || parsed.trainingMode === "type"
        ? parsed.trainingMode
        : defaultSettings.trainingMode;
    const roundCueSeconds = [0, 3, 5, 10].includes(parsed.roundCueSeconds)
      ? parsed.roundCueSeconds
      : defaultSettings.roundCueSeconds;
    return { ...parsed, trainingMode, roundCueSeconds };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: TrainingSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
