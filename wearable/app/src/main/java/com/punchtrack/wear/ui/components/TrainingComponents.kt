package com.punchtrack.wear.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.Text

@Composable
fun SpeedGauge(
    speed: Float,
    modifier: Modifier = Modifier
) {
    val ratio = (speed / 10f).coerceIn(0f, 1f)
    val speedColor = when {
        speed <= 2f -> Color(0xFF00E676)
        speed <= 4f -> Color(0xFFFF9100)
        speed <= 6f -> Color(0xFFFF4D2D)
        else -> Color(0xFFFF1744)
    }
    val trackColor = Color(0xFF222236)
    val bgColor = Color(0xFF0D0D14)

    Box(
        modifier = modifier.size(120.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val strokeWidth = 8.dp.toPx()
            val arcSize = Size(size.width - strokeWidth, size.height - strokeWidth)
            val topLeft = Offset(strokeWidth / 2, strokeWidth / 2)

            // Track arc
            drawArc(
                color = trackColor,
                startAngle = 135f,
                sweepAngle = 270f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )

            // Speed arc
            drawArc(
                color = speedColor,
                startAngle = 135f,
                sweepAngle = 270f * ratio,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
            )
        }

        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = speed.toInt().toString(),
                color = speedColor,
                fontSize = 36.sp,
                fontWeight = FontWeight.ExtraBold
            )
            Text(
                text = "punches/s",
                color = Color(0xFFA0A0B5),
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun PunchCounter(
    totalPunches: Int,
    currentCombo: Int,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = "TOTAL",
            color = Color(0xFF606078),
            fontSize = 10.sp,
            fontWeight = FontWeight.ExtraBold
        )
        Text(
            text = totalPunches.toString(),
            color = Color(0xFFF0F0F5),
            fontSize = 56.sp,
            fontWeight = FontWeight.ExtraBold
        )
        if (currentCombo >= 5) {
            Text(
                text = "COMBO x$currentCombo",
                color = Color(0xFFFF4D2D),
                fontSize = 12.sp,
                fontWeight = FontWeight.ExtraBold
            )
        }
    }
}

@Composable
fun TimerDisplay(
    timeRemaining: Int,
    currentRound: Int,
    totalRounds: Int,
    isResting: Boolean,
    modifier: Modifier = Modifier
) {
    val minutes = timeRemaining / 60
    val seconds = timeRemaining % 60
    val timeText = "${minutes}:${seconds.toString().padStart(2, '0')}"
    val timeColor = when {
        timeRemaining <= 10 && !isResting -> Color(0xFFFF1744)
        timeRemaining <= 30 && !isResting -> Color(0xFFFFD600)
        else -> Color(0xFFF0F0F5)
    }

    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            if (isResting) {
                Text(
                    text = "REST",
                    color = Color(0xFFFF9100),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold
                )
            }
            Text(
                text = timeText,
                color = timeColor,
                fontSize = 32.sp,
                fontWeight = FontWeight.ExtraBold
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        Box(
            modifier = Modifier
                .width(1.dp)
                .height(32.dp)
                .defaultMinSize()
                .then(
                    Modifier.drawBehind {
                        drawRect(Color(0xFF2A2A40))
                    }
                )
        )
        Spacer(modifier = Modifier.width(12.dp))
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "ROUND",
                color = Color(0xFF606078),
                fontSize = 9.sp,
                fontWeight = FontWeight.ExtraBold
            )
            Text(
                text = "$currentRound/$totalRounds",
                color = Color(0xFFF0F0F5),
                fontSize = 16.sp,
                fontWeight = FontWeight.ExtraBold
            )
        }
    }
}

private fun Modifier.drawBehind(
    onDraw: androidx.compose.ui.graphics.drawscope.DrawScope.() -> Unit
): Modifier = this.then(
    androidx.compose.ui.draw.drawBehind(onDraw)
)