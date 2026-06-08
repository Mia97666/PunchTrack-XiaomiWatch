package com.punchtrack.wear.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.*
import com.punchtrack.wear.sensor.SensorProvider
import com.punchtrack.wear.sensor.TrainingMode
import com.punchtrack.wear.training.TrainingEngine
import com.punchtrack.wear.training.TrainingPhase
import com.punchtrack.wear.training.TrainingSettings
import com.punchtrack.wear.ui.components.PunchCounter
import com.punchtrack.wear.ui.components.SpeedGauge
import com.punchtrack.wear.ui.components.TimerDisplay
import kotlinx.coroutines.flow.collectLatest

@Composable
fun TrainingScreen(
    onNavigateToSettings: () -> Unit
) {
    val context = LocalContext.current
    val engine = remember { TrainingEngine(context) }
    val sensorProvider = remember { SensorProvider(context) }
    val snapshot by engine.snapshot.collectAsState()

    LaunchedEffect(Unit) {
        if (sensorProvider.isAvailable) {
            engine.setSensorAvailable(true)
            sensorProvider.getSensorFrames().collect { frame ->
                engine.processSensorFrame(frame)
            }
        }
    }

    DisposableEffect(Unit) {
        onDispose { engine.onDestroy() }
    }

    val isRunning = snapshot.phase == TrainingPhase.TRAINING ||
            snapshot.phase == TrainingPhase.RESTING

    Scaffold(
        vignette = { Vignette(vignettePosition = VignettePosition.TopAndBottom) }
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Speed gauge
            SpeedGauge(speed = snapshot.currentSpeed)

            Spacer(modifier = Modifier.height(8.dp))

            // Punch counter
            PunchCounter(
                totalPunches = snapshot.totalPunches,
                currentCombo = snapshot.currentCombo
            )

            Spacer(modifier = Modifier.height(8.dp))

            // Timer and round
            TimerDisplay(
                timeRemaining = if (snapshot.phase == TrainingPhase.RESTING)
                    snapshot.restRemaining else snapshot.timeRemaining,
                currentRound = snapshot.currentRound,
                totalRounds = snapshot.totalRounds,
                isResting = snapshot.phase == TrainingPhase.RESTING
            )

            Spacer(modifier = Modifier.height(8.dp))

            // Action buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center
            ) {
                when (snapshot.phase) {
                    TrainingPhase.IDLE, TrainingPhase.COMPLETE -> {
                        Button(
                            onClick = { engine.startTraining() },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = Color(0xFFFF4D2D)
                            )
                        ) {
                            Text(
                                text = "START",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 14.sp
                            )
                        }
                    }
                    TrainingPhase.TRAINING, TrainingPhase.RESTING -> {
                        Button(
                            onClick = { engine.pauseTraining() },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = Color(0xFFFF9100)
                            )
                        ) {
                            Text(
                                text = "PAUSE",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 14.sp
                            )
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Button(
                            onClick = { engine.finishTraining() },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = Color(0xFFFF1744)
                            )
                        ) {
                            Text(
                                text = "STOP",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 14.sp
                            )
                        }
                    }
                    TrainingPhase.PAUSED -> {
                        Button(
                            onClick = { engine.resumeTraining() },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = Color(0xFF00E676)
                            )
                        ) {
                            Text(
                                text = "RESUME",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 14.sp
                            )
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Button(
                            onClick = { engine.finishTraining() },
                            colors = ButtonDefaults.buttonColors(
                                backgroundColor = Color(0xFFFF1744)
                            )
                        ) {
                            Text(
                                text = "STOP",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 14.sp
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Settings button (only when not active)
            if (!isRunning && snapshot.phase != TrainingPhase.PAUSED) {
                TextButton(onClick = onNavigateToSettings) {
                    Text(
                        text = "Settings",
                        color = Color(0xFFA0A0B5),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}