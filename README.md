# PunchTrack - 拳击测速 APP / Boxing Speed Tracker

[中文](#chinese) | [English](#english)

---

<a name="chinese"></a>
## 中文说明

### 项目简介

PunchTrack 是一款拳击速度训练 APP，利用手表/手机的加速度计和陀螺仪传感器实时检测出拳动作，计算拳速、连击数，支持回合制训练。现已同时支持 **手机端（React Native Expo）** 和 **小米手表**。

### 平台支持

| 平台 | 目录 | 技术栈 | 适用设备 |
|------|------|--------|----------|
| 手机端 | `PunchTrack 2/` | React Native + Expo | iOS / Android 手机 |
| Wear OS 手表 | `wearable/` | Kotlin + Jetpack Compose | Xiaomi Watch 2/2 Pro/S4 等 |
| RTOS 手表 | `miui-watch/` | JavaScript 小程序 | Xiaomi Watch S1/S3 等 |

### 核心功能

- **出拳检测**：基于加速度计+陀螺仪的状态机算法，支持低通滤波、自适应校准
- **两种训练模式**：速度模式（快速计数）和拳型模式（识别刺拳/直拳/摆拳/上勾拳）
- **回合制训练**：自定义回合数、每回合时长、休息时长
- **实时统计**：当前速度 (拳/秒)、PPM (拳/分钟)、平均速度、最大速度、连击数
- **震动反馈**：每次出拳触发手表/手机震动
- **深色/浅色主题**：适配不同使用场景
- **中英文双语**：完整的中英文界面支持

### 快速开始

#### 手机端
```sh
cd "PunchTrack 2"
npm install
npm run start
```

#### Wear OS 手表
用 Android Studio 打开 `wearable/` 目录，使用 Wear OS 模拟器或真机运行。

#### RTOS 手表
用小米手表开发者工具打开 `miui-watch/` 目录进行调试。

---

<a name="english"></a>
## English

### Overview

PunchTrack is a boxing speed training app that uses the accelerometer and gyroscope sensors on your watch/phone to detect punches in real time, calculate punch speed and combos, and support round-based training. It now supports both **mobile (React Native Expo)** and **Xiaomi watches**.

### Platform Support

| Platform | Directory | Tech Stack | Devices |
|----------|-----------|------------|---------|
| Mobile | `PunchTrack 2/` | React Native + Expo | iOS / Android phones |
| Wear OS Watch | `wearable/` | Kotlin + Jetpack Compose | Xiaomi Watch 2/2 Pro/S4 etc. |
| RTOS Watch | `miui-watch/` | JavaScript Mini Program | Xiaomi Watch S1/S3 etc. |

### Core Features

- **Punch Detection**: State-machine algorithm with accelerometer + gyroscope, low-pass filtering, and adaptive calibration
- **Two Training Modes**: Speed mode (fast counting) and Type mode (classifies Jab/Cross/Hook/Uppercut)
- **Round-based Training**: Customizable rounds, round duration, and rest duration
- **Real-time Stats**: Current speed (punches/s), PPM (punches/min), average speed, max speed, combo count
- **Haptic Feedback**: Vibration on each detected punch
- **Dark/Light Themes**: Adapts to different environments
- **Bilingual UI**: Full Chinese and English interface support

### Quick Start

#### Mobile
```sh
cd "PunchTrack 2"
npm install
npm run start
```

#### Wear OS Watch
Open `wearable/` in Android Studio and run on a Wear OS emulator or device.

#### RTOS Watch
Open `miui-watch/` in the Xiaomi Watch Developer Tools for debugging.

---

### 算法说明 / Algorithm

出拳检测使用状态机 (`idle → start → peak → end`) 结合低通滤波 (`alpha=0.2`) 和自适应阈值校准实现。拳型分类基于加速度和陀螺仪各轴向的峰值分析。

The punch detection uses a state machine (`idle → start → peak → end`) with low-pass filtering (`alpha=0.2`) and adaptive threshold calibration. Punch type classification is based on peak analysis of accelerometer and gyroscope axes.