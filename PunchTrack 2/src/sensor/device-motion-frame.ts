import type { DeviceMotionMeasurement } from "expo-sensors";

import type { SensorFrame } from "@/types/training";

const DEGREES_TO_RADIANS = Math.PI / 180;
const GRAVITY_ALPHA = 0.02;

type MotionLike = Pick<DeviceMotionMeasurement, "acceleration" | "accelerationIncludingGravity" | "rotationRate">;

export function motionToSensorFrame(motion: MotionLike, timestamp = Date.now()): SensorFrame | null {
  const acceleration = motion.acceleration;
  if (!acceleration) return null;

  const rotationRate = motion.rotationRate;

  return {
    timestamp,
    ax: acceleration.x,
    ay: acceleration.y,
    az: acceleration.z,
    gx: (rotationRate?.alpha ?? 0) * DEGREES_TO_RADIANS,
    gy: (rotationRate?.beta ?? 0) * DEGREES_TO_RADIANS,
    gz: (rotationRate?.gamma ?? 0) * DEGREES_TO_RADIANS,
  };
}

export function createMotionFrameMapper() {
  let gravity: { x: number; y: number; z: number } | undefined;

  return (motion: MotionLike, timestamp = Date.now()): SensorFrame | null => {
    if (motion.acceleration) return motionToSensorFrame(motion, timestamp);

    const accelerationWithGravity = motion.accelerationIncludingGravity;
    if (!accelerationWithGravity) return null;

    gravity ??= {
      x: accelerationWithGravity.x,
      y: accelerationWithGravity.y,
      z: accelerationWithGravity.z,
    };

    const acceleration = {
      x: accelerationWithGravity.x - gravity.x,
      y: accelerationWithGravity.y - gravity.y,
      z: accelerationWithGravity.z - gravity.z,
    };

    gravity = {
      x: gravity.x * (1 - GRAVITY_ALPHA) + accelerationWithGravity.x * GRAVITY_ALPHA,
      y: gravity.y * (1 - GRAVITY_ALPHA) + accelerationWithGravity.y * GRAVITY_ALPHA,
      z: gravity.z * (1 - GRAVITY_ALPHA) + accelerationWithGravity.z * GRAVITY_ALPHA,
    };

    return motionToSensorFrame(
      {
        ...motion,
        acceleration: { ...acceleration, timestamp: accelerationWithGravity.timestamp },
      },
      timestamp,
    );
  };
}
