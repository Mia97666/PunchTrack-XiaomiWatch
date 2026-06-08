import type { RoundCueSeconds, TrainingPhase } from "@/types/training";

type RoundCueInput = {
  phase: TrainingPhase;
  timeRemaining: number;
  cueSeconds: RoundCueSeconds;
};

export function shouldPlayRoundCue({ phase, timeRemaining, cueSeconds }: RoundCueInput) {
  return phase === "training" && cueSeconds > 0 && timeRemaining === cueSeconds;
}
