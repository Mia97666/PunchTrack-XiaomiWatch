package com.punchtrack.wear.sensor

import kotlin.math.abs
import kotlin.math.sqrt
import kotlin.math.roundToInt
import kotlin.math.max
import kotlin.math.min

data class SensorFrame(
    val timestamp: Long,
    val ax: Float,
    val ay: Float,
    val az: Float,
    val gx: Float,
    val gy: Float,
    val gz: Float
)

data class PunchEvent(
    val id: String,
    val startTime: Long,
    val peakTime: Long,
    val endTime: Long,
    val peakAcceleration: Float,
    val peakGyroscope: Float,
    val type: PunchType,
    val intensity: PunchIntensity,
    val powerIndex: Float,
    val qualityScore: Int
)

enum class PunchType { JAB, CROSS, HOOK, UPPERCUT, UNKNOWN }
enum class PunchIntensity { LIGHT, MEDIUM, HEAVY, EXPLOSIVE }
enum class TrainingMode { SPEED, TYPE }

class PunchDetector {

    companion object {
        private const val START_THRESHOLD = 6f
        private const val END_THRESHOLD = 3f
        private const val MIN_PEAK_ACCELERATION = 8f
        private const val START_HOLD_MS = 30L
        private const val END_HOLD_MS = 100L
        private const val MIN_DURATION_MS = 100L
        private const val MAX_DURATION_MS = 700L
        private const val DISCARD_DURATION_MS = 1200L
        private const val COOLDOWN_MS = 300L
        private const val SPEED_RETURN_SUPPRESSION_MS = 550L
        private const val LOW_PASS_ALPHA = 0.2f

        private val sensitivityThresholds = mapOf(
            1 to 12f,
            2 to 10f,
            3 to 8f,
            4 to 6.5f,
            5 to 5f
        )
    }

    private enum class DetectorState { IDLE, START, PEAK, END }

    private data class CurrentMotion(
        val startTime: Long,
        var startHoldSince: Long,
        var peakTime: Long,
        var peakAcceleration: Float,
        var peakGyroscope: Float,
        var integral: Float,
        val frames: MutableList<SensorFrame>,
        var endHoldSince: Long? = null
    )

    private var state: DetectorState = DetectorState.IDLE
    private var lastSmoothed: SensorFrame? = null
    private var current: CurrentMotion? = null
    private var lastPunchTime: Long = 0L
    private val calibrationPeaks = mutableListOf<Float>()
    private var calibratedThreshold: Float? = null
    private var sensitivity: Int = 3
    private var mode: TrainingMode = TrainingMode.TYPE

    fun setSensitivity(value: Int) {
        sensitivity = value.coerceIn(1, 5)
        resetCalibration()
    }

    fun setMode(newMode: TrainingMode) {
        if (mode == newMode) return
        mode = newMode
        state = DetectorState.IDLE
        current = null
    }

    fun resetCalibration() {
        calibrationPeaks.clear()
        calibratedThreshold = null
    }

    fun reset() {
        state = DetectorState.IDLE
        current = null
        lastPunchTime = 0L
        lastSmoothed = null
        resetCalibration()
    }

    val isCalibrating: Boolean
        get() = calibrationPeaks.isNotEmpty() && calibrationPeaks.size < 10

    val threshold: Float
        get() = calibratedThreshold ?: sensitivityThresholds[sensitivity] ?: 15f

    private var punchIdCounter = 0L

    fun process(frame: SensorFrame): PunchEvent? {
        val smoothed = smooth(frame)
        val acceleration = magnitude(smoothed.ax, smoothed.ay, smoothed.az)
        val gyroscope = magnitude(smoothed.gx, smoothed.gy, smoothed.gz)

        if (mode == TrainingMode.SPEED) {
            return processSpeedFrame(smoothed, acceleration, gyroscope)
        }

        when (state) {
            DetectorState.IDLE -> {
                if (acceleration > START_THRESHOLD) {
                    current = CurrentMotion(
                        startTime = smoothed.timestamp,
                        startHoldSince = smoothed.timestamp,
                        peakTime = smoothed.timestamp,
                        peakAcceleration = acceleration,
                        peakGyroscope = gyroscope,
                        integral = acceleration * 0.01f,
                        frames = mutableListOf(smoothed)
                    )
                    state = DetectorState.START
                }
                return null
            }

            DetectorState.START, DetectorState.PEAK, DetectorState.END -> {
                val motion = current ?: run {
                    state = DetectorState.IDLE
                    return null
                }

                motion.frames.add(smoothed)
                motion.integral += acceleration * 0.01f

                if (acceleration > motion.peakAcceleration) {
                    motion.peakAcceleration = acceleration
                    motion.peakGyroscope = max(motion.peakGyroscope, gyroscope)
                    motion.peakTime = smoothed.timestamp
                    state = DetectorState.PEAK
                } else {
                    motion.peakGyroscope = max(motion.peakGyroscope, gyroscope)
                }

                val duration = smoothed.timestamp - motion.startTime
                if (duration > DISCARD_DURATION_MS) {
                    state = DetectorState.IDLE
                    current = null
                    return null
                }

                if (state == DetectorState.START &&
                    smoothed.timestamp - motion.startHoldSince < START_HOLD_MS
                ) {
                    return null
                }

                if (acceleration < END_THRESHOLD) {
                    if (motion.endHoldSince == null) {
                        motion.endHoldSince = smoothed.timestamp
                    }
                    state = DetectorState.END
                } else {
                    motion.endHoldSince = null
                }

                if (state == DetectorState.END &&
                    motion.endHoldSince != null &&
                    smoothed.timestamp - motion.endHoldSince!! >= END_HOLD_MS
                ) {
                    val event = finishMotion(smoothed.timestamp)
                    state = DetectorState.IDLE
                    current = null
                    return event
                }

                return null
            }
        }
    }

    private fun smooth(frame: SensorFrame): SensorFrame {
        val prev = lastSmoothed
        if (prev == null) {
            lastSmoothed = frame
            return frame
        }

        fun smoothValue(next: Float, previous: Float): Float =
            LOW_PASS_ALPHA * next + (1 - LOW_PASS_ALPHA) * previous

        val smoothed = SensorFrame(
            timestamp = frame.timestamp,
            ax = smoothValue(frame.ax, prev.ax),
            ay = smoothValue(frame.ay, prev.ay),
            az = smoothValue(frame.az, prev.az),
            gx = smoothValue(frame.gx, prev.gx),
            gy = smoothValue(frame.gy, prev.gy),
            gz = smoothValue(frame.gz, prev.gz)
        )
        lastSmoothed = smoothed
        return smoothed
    }

    private fun finishMotion(endTime: Long): PunchEvent? {
        val motion = current ?: return null

        val duration = endTime - motion.startTime
        val peakAccel = motion.peakAcceleration
        val peakGyro = motion.peakGyroscope

        if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) return null
        if (peakAccel < MIN_PEAK_ACCELERATION) return null
        if (endTime - lastPunchTime < COOLDOWN_MS) return null

        recordCalibrationPeak(peakAccel)

        val thresh = threshold
        if (peakAccel < thresh) return null

        lastPunchTime = endTime
        val type = classifyPunch(motion.frames)
        val powerIndex = (peakAccel * (duration / 1000f) + motion.integral * 2f)
            .coerceIn(0f, 100f)
        val qualityScore = scoreQuality(peakAccel, powerIndex, motion.frames)

        punchIdCounter++
        return PunchEvent(
            id = "punch_${punchIdCounter}",
            startTime = motion.startTime,
            peakTime = motion.peakTime,
            endTime = endTime,
            peakAcceleration = (peakAccel * 10).roundToInt() / 10f,
            peakGyroscope = (peakGyro * 10).roundToInt() / 10f,
            type = type,
            intensity = classifyIntensity(peakAccel),
            powerIndex = (powerIndex * 10).roundToInt() / 10f,
            qualityScore = qualityScore
        )
    }

    private fun processSpeedFrame(
        frame: SensorFrame,
        peakAcceleration: Float,
        peakGyroscope: Float
    ): PunchEvent? {
        if (peakAcceleration < threshold) return null
        if (frame.timestamp - lastPunchTime < SPEED_RETURN_SUPPRESSION_MS) return null

        recordCalibrationPeak(peakAcceleration)
        lastPunchTime = frame.timestamp
        val powerIndex = ((peakAcceleration / 30f) * 100f).coerceIn(0f, 100f)

        punchIdCounter++
        return PunchEvent(
            id = "punch_${punchIdCounter}",
            startTime = frame.timestamp,
            peakTime = frame.timestamp,
            endTime = frame.timestamp,
            peakAcceleration = (peakAcceleration * 10).roundToInt() / 10f,
            peakGyroscope = (peakGyroscope * 10).roundToInt() / 10f,
            type = PunchType.UNKNOWN,
            intensity = classifyIntensity(peakAcceleration),
            powerIndex = (powerIndex * 10).roundToInt() / 10f,
            qualityScore = 60
        )
    }

    private fun recordCalibrationPeak(peakAcceleration: Float) {
        if (calibratedThreshold != null) return

        calibrationPeaks.add(peakAcceleration)
        if (calibrationPeaks.size >= 10) {
            val avg = calibrationPeaks.sum() / calibrationPeaks.size
            calibratedThreshold = max(MIN_PEAK_ACCELERATION, avg * 0.6f)
        }
    }
}

private fun magnitude(x: Float, y: Float, z: Float): Float =
    sqrt(x * x + y * y + z * z)

private fun classifyIntensity(peakAcceleration: Float): PunchIntensity = when {
    peakAcceleration >= 40f -> PunchIntensity.EXPLOSIVE
    peakAcceleration >= 35f -> PunchIntensity.HEAVY
    peakAcceleration >= 20f -> PunchIntensity.MEDIUM
    else -> PunchIntensity.LIGHT
}

private fun classifyPunch(frames: List<SensorFrame>): PunchType {
    val peak = frames.maxByOrNull { frame ->
        magnitude(frame.ax, frame.ay, frame.az)
    } ?: return PunchType.UNKNOWN

    val ax = abs(peak.ax)
    val ay = abs(peak.ay)
    val az = abs(peak.az)
    val gz = abs(peak.gz)

    return when {
        az > 10 && gz > 5 -> PunchType.CROSS
        ax > az && gz > 8 -> PunchType.HOOK
        ay > ax && ay > az && ay > 8 -> PunchType.UPPERCUT
        az > ax && az > ay && az > 8 -> PunchType.JAB
        else -> PunchType.UNKNOWN
    }
}

private fun scoreQuality(
    peakAcceleration: Float,
    powerIndex: Float,
    frames: List<SensorFrame>
): Int {
    val values = frames.map { magnitude(it.ax, it.ay, it.az) }
    val avg = values.sum() / values.size
    val variance = values.sumOf { (it - avg).toDouble() * (it - avg).toDouble() } / values.size
    val stability = (100 - sqrt(variance) * 8).coerceIn(0.0, 100.0)
    val speedScore = ((peakAcceleration / 45f) * 100f).coerceIn(0f, 100f)
    return (speedScore * 0.4 + powerIndex * 0.4 + stability * 0.2).roundToInt()
}