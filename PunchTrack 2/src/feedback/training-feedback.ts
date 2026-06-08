import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Vibration } from "react-native";

import { createTrainingFeedbackRunner } from "@/feedback/feedback-runner";
import type { RoundCueSeconds } from "@/types/training";

const roundCueSounds: Record<Exclude<RoundCueSeconds, 0>, number> = {
  3: require("../../assets/sounds/countdown-three-seconds.mp3"),
  5: require("../../assets/sounds/countdown-five-seconds.mp3"),
  10: require("../../assets/sounds/countdown-ten-seconds.mp3"),
};

const roundCuePlayers = new Map<RoundCueSeconds, AudioPlayer>();
let audioModePromise: Promise<void> | undefined;

async function ensureAudioMode() {
  audioModePromise ??= setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: "mixWithOthers",
  }).catch(() => undefined);

  await audioModePromise;
}

export async function playRoundCue(seconds: RoundCueSeconds) {
  if (seconds === 0) return;
  await ensureAudioMode();

  let player = roundCuePlayers.get(seconds);
  if (!player) {
    player = createAudioPlayer(roundCueSounds[seconds], {
      keepAudioSessionActive: true,
      updateInterval: 1000,
    });
    player.volume = 1;
    roundCuePlayers.set(seconds, player);
  }

  await player.seekTo(0);
  player.play();
}

async function impact() {
  if (process.env.EXPO_OS === "web") return;
  await Promise.allSettled([
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm),
  ]);
}

function vibrate() {
  if (process.env.EXPO_OS === "web") return;
  Vibration.vibrate([0, 70, 25, 70]);
}

export const runTrainingFeedback = createTrainingFeedbackRunner({
  impact,
  vibrate,
});
