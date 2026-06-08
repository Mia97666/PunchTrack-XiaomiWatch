package com.punchtrack.wear.ui.theme

import androidx.compose.runtime.Composable
import androidx.wear.compose.material.MaterialTheme

val PunchTrackColors = androidx.wear.compose.material.Colors(
    primary = 0xFFFF4D2D,
    primaryVariant = 0xFFE63E1F,
    secondary = 0xFF448AFF,
    secondaryVariant = 0xFF2F6FEA,
    background = 0xFF0D0D14,
    surface = 0xFF181824,
    error = 0xFFFF1744,
    onPrimary = 0xFFFFFFFF,
    onSecondary = 0xFFFFFFFF,
    onBackground = 0xFFF0F0F5,
    onSurface = 0xFFA0A0B5,
    onError = 0xFFFFFFFF,
)

@Composable
fun PunchTrackTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colors = PunchTrackColors,
        content = content
    )
}