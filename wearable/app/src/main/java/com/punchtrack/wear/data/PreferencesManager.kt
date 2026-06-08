package com.punchtrack.wear.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.punchtrack.wear.sensor.TrainingMode
import com.punchtrack.wear.training.TrainingSettings
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "punchtrack_settings")

class PreferencesManager(private val context: Context) {

    companion object {
        private val KEY_TRAINING_MODE = stringPreferencesKey("training_mode")
        private val KEY_ROUND_DURATION = intPreferencesKey("round_duration")
        private val KEY_TOTAL_ROUNDS = intPreferencesKey("total_rounds")
        private val KEY_REST_DURATION = intPreferencesKey("rest_duration")
        private val KEY_SENSITIVITY = intPreferencesKey("sensitivity")
        private val KEY_HAPTICS = booleanPreferencesKey("haptics_enabled")
    }

    val settingsFlow: Flow<TrainingSettings> = context.dataStore.data.map { prefs ->
        TrainingSettings(
            trainingMode = if (prefs[KEY_TRAINING_MODE] == "speed") TrainingMode.SPEED else TrainingMode.TYPE,
            roundDurationSeconds = prefs[KEY_ROUND_DURATION] ?: 180,
            totalRounds = prefs[KEY_TOTAL_ROUNDS] ?: 3,
            restDurationSeconds = prefs[KEY_REST_DURATION] ?: 60,
            sensitivity = prefs[KEY_SENSITIVITY] ?: 3,
            hapticsEnabled = prefs[KEY_HAPTICS] ?: true
        )
    }

    suspend fun saveSettings(settings: TrainingSettings) {
        context.dataStore.edit { prefs ->
            prefs[KEY_TRAINING_MODE] = if (settings.trainingMode == TrainingMode.SPEED) "speed" else "type"
            prefs[KEY_ROUND_DURATION] = settings.roundDurationSeconds
            prefs[KEY_TOTAL_ROUNDS] = settings.totalRounds
            prefs[KEY_REST_DURATION] = settings.restDurationSeconds
            prefs[KEY_SENSITIVITY] = settings.sensitivity
            prefs[KEY_HAPTICS] = settings.hapticsEnabled
        }
    }
}