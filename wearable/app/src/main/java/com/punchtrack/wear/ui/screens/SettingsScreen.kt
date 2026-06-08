package com.punchtrack.wear.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.*
import com.punchtrack.wear.data.PreferencesManager
import com.punchtrack.wear.sensor.TrainingMode
import com.punchtrack.wear.training.TrainingSettings
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(
    onNavigateBack: () -> Unit
) {
    val context = LocalContext.current
    val prefsManager = remember { PreferencesManager(context) }
    val scope = rememberCoroutineScope()

    var settings by remember { mutableStateOf(TrainingSettings()) }

    LaunchedEffect(Unit) {
        settings = prefsManager.settingsFlow.first()
    }

    Scaffold(
        vignette = { Vignette(vignettePosition = VignettePosition.TopAndBottom) }
    ) {
        val scrollState = rememberScrollState()

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 12.dp, vertical = 8.dp)
                .verticalScroll(scrollState),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Settings",
                color = Color(0xFFF0F0F5),
                fontSize = 16.sp,
                fontWeight = FontWeight.ExtraBold
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Training Mode
            Text(
                text = "Training Mode",
                color = Color(0xFFA0A0B5),
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center
            ) {
                Chip(
                    label = {
                        Text(
                            text = "Speed",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                    },
                    onClick = {
                        settings = settings.copy(trainingMode = TrainingMode.SPEED)
                        scope.launch { prefsManager.saveSettings(settings) }
                    },
                    colors = ChipDefaults.chipColors(
                        backgroundColor = if (settings.trainingMode == TrainingMode.SPEED)
                            Color(0xFFFF4D2D) else Color(0xFF222236)
                    )
                )
                Spacer(modifier = Modifier.width(8.dp))
                Chip(
                    label = {
                        Text(
                            text = "Type",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                    },
                    onClick = {
                        settings = settings.copy(trainingMode = TrainingMode.TYPE)
                        scope.launch { prefsManager.saveSettings(settings) }
                    },
                    colors = ChipDefaults.chipColors(
                        backgroundColor = if (settings.trainingMode == TrainingMode.TYPE)
                            Color(0xFFFF4D2D) else Color(0xFF222236)
                    )
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Round Duration
            SettingStepper(
                label = "Round Duration",
                value = "${settings.roundDurationSeconds / 60}:${(settings.roundDurationSeconds % 60).toString().padStart(2, '0')}",
                onMinus = {
                    settings = settings.copy(
                        roundDurationSeconds = (settings.roundDurationSeconds - 60).coerceAtLeast(60)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                },
                onPlus = {
                    settings = settings.copy(
                        roundDurationSeconds = (settings.roundDurationSeconds + 60).coerceAtMost(600)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                }
            )

            // Rounds
            SettingStepper(
                label = "Rounds",
                value = settings.totalRounds.toString(),
                onMinus = {
                    settings = settings.copy(
                        totalRounds = (settings.totalRounds - 1).coerceAtLeast(1)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                },
                onPlus = {
                    settings = settings.copy(
                        totalRounds = (settings.totalRounds + 1).coerceAtMost(12)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                }
            )

            // Rest Duration
            SettingStepper(
                label = "Rest Duration",
                value = "${settings.restDurationSeconds}s",
                onMinus = {
                    settings = settings.copy(
                        restDurationSeconds = (settings.restDurationSeconds - 30).coerceAtLeast(10)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                },
                onPlus = {
                    settings = settings.copy(
                        restDurationSeconds = (settings.restDurationSeconds + 30).coerceAtMost(180)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                }
            )

            // Sensitivity
            SettingStepper(
                label = "Sensitivity",
                value = settings.sensitivity.toString(),
                onMinus = {
                    settings = settings.copy(
                        sensitivity = (settings.sensitivity - 1).coerceAtLeast(1)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                },
                onPlus = {
                    settings = settings.copy(
                        sensitivity = (settings.sensitivity + 1).coerceAtMost(5)
                    )
                    scope.launch { prefsManager.saveSettings(settings) }
                }
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Haptics Toggle
            ToggleChip(
                checked = settings.hapticsEnabled,
                onCheckedChange = { enabled ->
                    settings = settings.copy(hapticsEnabled = enabled)
                    scope.launch { prefsManager.saveSettings(settings) }
                },
                label = {
                    Text(
                        text = "Haptics",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Back button
            Button(
                onClick = onNavigateBack,
                colors = ButtonDefaults.buttonColors(
                    backgroundColor = Color(0xFFFF4D2D)
                )
            ) {
                Text(
                    text = "BACK",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 14.sp
                )
            }

            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}

@Composable
private fun SettingStepper(
    label: String,
    value: String,
    onMinus: () -> Unit,
    onPlus: () -> Unit
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Text(
            text = label,
            color = Color(0xFFA0A0B5),
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(4.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(
                onClick = onMinus,
                colors = ButtonDefaults.buttonColors(
                    backgroundColor = Color(0xFF222236)
                ),
                modifier = Modifier.size(36.dp)
            ) {
                Text(text = "-", fontSize = 16.sp, fontWeight = FontWeight.Bold)
            }
            Text(
                text = value,
                color = Color(0xFFF0F0F5),
                fontSize = 16.sp,
                fontWeight = FontWeight.ExtraBold,
                modifier = Modifier.padding(horizontal = 12.dp)
            )
            Button(
                onClick = onPlus,
                colors = ButtonDefaults.buttonColors(
                    backgroundColor = Color(0xFF222236)
                ),
                modifier = Modifier.size(36.dp)
            ) {
                Text(text = "+", fontSize = 16.sp, fontWeight = FontWeight.Bold)
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
    }
}