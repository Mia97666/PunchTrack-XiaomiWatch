package com.punchtrack.wear.training

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.punchtrack.wear.sensor.PunchDetector
import com.punchtrack.wear.sensor.PunchEvent
import com.punchtrack.wear.sensor.PunchType
import com.punchtrack.wear.sensor.TrainingMode
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlin.math.max

enum class TrainingPhase { IDLE, TRAINING, PAUSED, RESTING, COMPLETE }
enum class SensorStatus { STANDBY, CALIBRATING, ACTIVE, UNAVAILABLE }

data class TrainingSettings(
    val trainingMode: TrainingMode = TrainingMode.TYPE,
    val roundDurationSeconds: Int = 180,
    val totalRounds: Int = 3,
    val restDurationSeconds: Int = 60,
    val sensitivity: Int = 3,
    val hapticsEnabled: Boolean = true
)

data class TrainingSnapshot(
    val phase: TrainingPhase = TrainingPhase.IDLE,
    val sensorStatus: SensorStatus = SensorStatus.STANDBY,
    val currentRound: Int = 1,
    val totalRounds: Int = 3,
    val timeRemaining: Int = 180,
    val restRemaining: Int = 60,
    val totalPunches: Int = 0,
    val currentSpeed: Float = 0f,
    val currentPpm: Int = 0,
    val avgSpeed: Float = 0f,
    val maxSpeed: Float = 0f,
    val bestCombo: Int = 0,
    val currentCombo: Int = 0,
    val avgPower: Float = 0f,
    val latestPunch: PunchEvent? = null,
    val punchTypeCounts: Map<PunchType, Int> = emptyMap(),
    val roundPunches: List<Int> = emptyList()
)

class TrainingEngine(private val context: Context) {

    companion object {
        private const val COMBO_WINDOW_MS = 600L
    }

    private val detector = PunchDetector()
    private val vibrator: Vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
        manager.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    }

    private val _snapshot = MutableStateFlow(TrainingSnapshot())
    val snapshot: StateFlow<TrainingSnapshot> = _snapshot.asStateFlow()

    private var settings = TrainingSettings()
    private var phase = TrainingPhase.IDLE
    private var sensorStatus = SensorStatus.STANDBY
    private var currentRound = 1
    private var timeRemaining = 180
    private var restRemaining = 60
    private var totalPunches = 0
    private var currentSpeed = 0f
    private var currentPpm = 0
    private var avgSpeed = 0f
    private var maxSpeed = 0f
    private var bestCombo = 0
    private var currentCombo = 0
    private var avgPower = 0f
    private var latestPunch: PunchEvent? = null
    private val punchEvents = mutableListOf<PunchEvent>()
    private val roundPunches = mutableListOf<Int>()

    private var timerJob: Job? = null
    private var statsJob: Job? = null
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())

    fun updateSettings(newSettings: TrainingSettings) {
        settings = newSettings
        detector.setSensitivity(newSettings.sensitivity)
        detector.setMode(newSettings.trainingMode)

        if (phase == TrainingPhase.IDLE || phase == TrainingPhase.COMPLETE) {
            timeRemaining = newSettings.roundDurationSeconds
            restRemaining = newSettings.restDurationSeconds
            roundPunches.clear()
            repeat(newSettings.totalRounds) { roundPunches.add(0) }
            publish()
        }
    }

    fun processSensorFrame(frame: com.punchtrack.wear.sensor.SensorFrame) {
        if (phase != TrainingPhase.TRAINING) return

        val punch = detector.process(frame) ?: return
        registerPunch(punch)
    }

    fun startTraining() {
        detector.reset()
        detector.setSensitivity(settings.sensitivity)
        detector.setMode(settings.trainingMode)

        phase = TrainingPhase.TRAINING
        sensorStatus = if (sensorStatus == SensorStatus.UNAVAILABLE)
            SensorStatus.UNAVAILABLE else SensorStatus.CALIBRATING

        totalPunches = 0
        currentRound = 1
        timeRemaining = settings.roundDurationSeconds
        restRemaining = settings.restDurationSeconds
        roundPunches.clear()
        repeat(settings.totalRounds) { roundPunches.add(0) }
        punchEvents.clear()
        currentCombo = 0
        bestCombo = 0
        maxSpeed = 0f
        currentSpeed = 0f
        currentPpm = 0
        avgSpeed = 0f
        avgPower = 0f
        latestPunch = null

        clearTimers()
        timerJob = scope.launch {
            while (isActive) {
                delay(1000L)
                tick()
            }
        }
        statsJob = scope.launch {
            while (isActive) {
                delay(250L)
                calculateStats()
                publish()
            }
        }
        publish()
    }

    fun pauseTraining() {
        if (phase != TrainingPhase.TRAINING && phase != TrainingPhase.RESTING) return
        phase = TrainingPhase.PAUSED
        publish()
    }

    fun resumeTraining() {
        if (phase != TrainingPhase.PAUSED) return
        // Resume from whatever phase we were in before pause
        // For simplicity, resume to training
        if (timeRemaining > 0 && currentRound <= settings.totalRounds) {
            phase = TrainingPhase.TRAINING
        }
        publish()
    }

    fun finishTraining() {
        clearTimers()
        calculateStats()
        phase = TrainingPhase.COMPLETE
        publish()
    }

    fun resetTraining() {
        clearTimers()
        detector.reset()
        phase = TrainingPhase.IDLE
        sensorStatus = if (sensorStatus == SensorStatus.UNAVAILABLE)
            SensorStatus.UNAVAILABLE else SensorStatus.STANDBY
        totalPunches = 0
        currentRound = 1
        timeRemaining = settings.roundDurationSeconds
        restRemaining = settings.restDurationSeconds
        roundPunches.clear()
        repeat(settings.totalRounds) { roundPunches.add(0) }
        punchEvents.clear()
        currentCombo = 0
        bestCombo = 0
        maxSpeed = 0f
        currentSpeed = 0f
        currentPpm = 0
        avgSpeed = 0f
        avgPower = 0f
        latestPunch = null
        publish()
    }

    fun setSensorAvailable(available: Boolean) {
        sensorStatus = if (available) SensorStatus.STANDBY else SensorStatus.UNAVAILABLE
        publish()
    }

    private fun registerPunch(event: PunchEvent) {
        if (phase != TrainingPhase.TRAINING) return

        val previous = punchEvents.lastOrNull()
        punchEvents.add(event)
        latestPunch = event
        totalPunches++

        val roundIndex = (currentRound - 1).coerceAtLeast(0)
        if (roundIndex < roundPunches.size) {
            roundPunches[roundIndex] = roundPunches[roundIndex] + 1
        }

        if (previous == null || event.endTime - previous.endTime > COMBO_WINDOW_MS) {
            currentCombo = 1
        } else {
            currentCombo++
        }
        bestCombo = max(bestCombo, currentCombo)

        sensorStatus = if (totalPunches < 10) SensorStatus.CALIBRATING else SensorStatus.ACTIVE
        calculateStats()

        if (settings.hapticsEnabled) {
            triggerHapticFeedback()
        }

        publish()
    }

    private fun triggerHapticFeedback() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(
                    VibrationEffect.createOneShot(50, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(50)
            }
        } catch (_: Exception) {}
    }

    private fun tick() {
        when (phase) {
            TrainingPhase.TRAINING -> {
                timeRemaining--
                if (timeRemaining <= 0) {
                    if (currentRound >= settings.totalRounds) {
                        finishTraining()
                        return
                    }
                    phase = TrainingPhase.RESTING
                    restRemaining = settings.restDurationSeconds
                }
            }
            TrainingPhase.RESTING -> {
                restRemaining--
                if (restRemaining <= 0) {
                    currentRound++
                    timeRemaining = settings.roundDurationSeconds
                    phase = TrainingPhase.TRAINING
                }
            }
            else -> {}
        }
        calculateStats()
        publish()
    }

    private fun calculateStats() {
        val now = System.currentTimeMillis()
        val timestamps = punchEvents.map { it.endTime }

        val lastSecond = timestamps.count { now - it <= 1000L }
        val lastTenSeconds = timestamps.count { now - it <= 10000L }

        currentSpeed = lastSecond.toFloat()
        currentPpm = (lastTenSeconds * 6)

        if (punchEvents.isNotEmpty()) {
            val elapsedSeconds = max(
                (now - punchEvents.first().startTime) / 1000f,
                1f
            )
            avgSpeed = punchEvents.size / elapsedSeconds
            maxSpeed = max(maxSpeed, currentSpeed)
            avgPower = punchEvents.map { it.powerIndex }.average().toFloat()
        }
    }

    private fun publish() {
        _snapshot.value = TrainingSnapshot(
            phase = phase,
            sensorStatus = sensorStatus,
            currentRound = currentRound,
            totalRounds = settings.totalRounds,
            timeRemaining = timeRemaining,
            restRemaining = restRemaining,
            totalPunches = totalPunches,
            currentSpeed = currentSpeed,
            currentPpm = currentPpm,
            avgSpeed = avgSpeed,
            maxSpeed = maxSpeed,
            bestCombo = bestCombo,
            currentCombo = currentCombo,
            avgPower = avgPower,
            latestPunch = latestPunch,
            punchTypeCounts = countPunchTypes(),
            roundPunches = roundPunches.toList()
        )
    }

    private fun countPunchTypes(): Map<PunchType, Int> {
        val counts = mutableMapOf(
            PunchType.JAB to 0,
            PunchType.CROSS to 0,
            PunchType.HOOK to 0,
            PunchType.UPPERCUT to 0,
            PunchType.UNKNOWN to 0
        )
        punchEvents.forEach { event ->
            counts[event.type] = (counts[event.type] ?: 0) + 1
        }
        return counts
    }

    private fun clearTimers() {
        timerJob?.cancel()
        statsJob?.cancel()
        timerJob = null
        statsJob = null
    }

    fun onDestroy() {
        clearTimers()
        scope.cancel()
    }
}