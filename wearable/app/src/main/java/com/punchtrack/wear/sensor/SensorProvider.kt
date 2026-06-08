package com.punchtrack.wear.sensor

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow

class SensorProvider(private val context: Context) {

    private val sensorManager: SensorManager =
        context.getSystemService(Context.SENSOR_SERVICE) as SensorManager

    private val linearAcceleration: Sensor? =
        sensorManager.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)

    private val gyroscope: Sensor? =
        sensorManager.getDefaultSensor(Sensor.TYPE_GYROSCOPE)

    val isAvailable: Boolean
        get() = linearAcceleration != null

    private var latestAccel: FloatArray? = null
    private var latestGyro: FloatArray? = null

    fun getSensorFrames(samplingPeriodUs: Int = 10000): Flow<SensorFrame> = callbackFlow {
        if (!isAvailable) {
            close()
            return@callbackFlow
        }

        val listener = object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                when (event.sensor.type) {
                    Sensor.TYPE_LINEAR_ACCELERATION -> {
                        latestAccel = event.values.clone()
                    }
                    Sensor.TYPE_GYROSCOPE -> {
                        latestGyro = event.values.clone()
                    }
                }

                val accel = latestAccel ?: return
                val gyro = latestGyro

                trySend(
                    SensorFrame(
                        timestamp = System.currentTimeMillis(),
                        ax = accel[0],
                        ay = accel[1],
                        az = accel[2],
                        gx = gyro?.get(0) ?: 0f,
                        gy = gyro?.get(1) ?: 0f,
                        gz = gyro?.get(2) ?: 0f
                    )
                )
            }

            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
        }

        sensorManager.registerListener(
            listener,
            linearAcceleration,
            samplingPeriodUs
        )

        if (gyroscope != null) {
            sensorManager.registerListener(
                listener,
                gyroscope,
                samplingPeriodUs
            )
        }

        awaitClose {
            sensorManager.unregisterListener(listener)
        }
    }
}