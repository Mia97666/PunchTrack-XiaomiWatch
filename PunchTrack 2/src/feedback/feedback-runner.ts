type FeedbackSettings = {
  hapticsEnabled: boolean;
};

type FeedbackEffects = {
  impact: () => Promise<unknown> | unknown;
  vibrate: () => Promise<unknown> | unknown;
};

export function createTrainingFeedbackRunner(effects: FeedbackEffects) {
  return async (settings: FeedbackSettings) => {
    const tasks: Array<Promise<unknown>> = [];

    if (settings.hapticsEnabled) {
      tasks.push(Promise.resolve().then(effects.impact));
      tasks.push(Promise.resolve().then(effects.vibrate));
    }

    await Promise.allSettled(tasks);
  };
}
