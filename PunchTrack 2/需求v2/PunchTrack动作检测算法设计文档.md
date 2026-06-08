# PunchTrack动作检测算法设计文档

## 版本信息

* 项目名称：PunchTrack
* 文档版本：V2.0
* 平台：Android
* 开发语言：Kotlin
* 运行模式：离线本地识别
* 检测方式：IMU传感器（加速度计 + 陀螺仪）

---

# 一、项目目标

开发一款智能拳击训练 APP。

用户手持手机进行空击训练（Shadow Boxing）或沙袋训练时，系统自动识别出拳动作，并实时统计：

* 出拳次数
* 拳击频率（PPM）
* 拳型分类
* 力量评分
* 连击次数
* 训练数据分析

无需用户点击按钮计数。

---

# 二、系统整体架构

```text
传感器采集层
        ↓
数据预处理层
        ↓
动作窗口检测层
        ↓
出拳事件检测层
        ↓
误判过滤层
        ↓
拳型识别层
        ↓
质量分析层
        ↓
统计分析层
```

整体流程：

```text
加速度传感器
陀螺仪

↓

动作检测

↓

识别有效出拳

↓

分类拳型

↓

统计训练数据
```

---

# 三、传感器采集

## 3.1 采样频率

推荐使用：

```kotlin
SensorManager.SENSOR_DELAY_FASTEST
```

控制实际采样频率：

```text
100Hz
```

即：

```text
每秒采集100次数据
```

该频率足够捕获拳击动作轨迹。

---

## 3.2 使用传感器

### 线性加速度传感器

```kotlin
TYPE_LINEAR_ACCELERATION
```

输出：

```text
ax
ay
az
```

特点：

* 已移除重力影响
* 更适合动作检测

---

### 陀螺仪

```kotlin
TYPE_GYROSCOPE
```

输出：

```text
gx
gy
gz
```

作用：

* 检测旋转动作
* 辅助拳型识别

---

## 3.3 数据结构

```kotlin
data class SensorFrame(

    val timestamp: Long,

    val ax: Float,
    val ay: Float,
    val az: Float,

    val gx: Float,
    val gy: Float,
    val gz: Float
)
```

---

# 四、数据预处理

---

## 4.1 低通滤波

目的：

消除传感器噪声和抖动。

滤波公式：

```text
y[n] = α*x[n] + (1-α)*y[n-1]
```

推荐参数：

```text
α = 0.2
```

---

## 4.2 计算合加速度

计算整体运动强度。

公式：

```text
A = √(ax² + ay² + az²)
```

实现：

```kotlin
val A = sqrt(
    ax*ax +
    ay*ay +
    az*az
)
```

---

## 4.3 计算合角速度

公式：

```text
G = √(gx² + gy² + gz²)
```

实现：

```kotlin
val G = sqrt(
    gx*gx +
    gy*gy +
    gz*gz
)
```

---

最终得到：

```text
时间戳

总加速度 A

总角速度 G
```

---

# 五、动作窗口检测

拳击动作不是一个瞬间点。

完整拳击动作包括：

```text
准备动作

↓

加速

↓

出拳

↓

收拳
```

持续时间通常：

```text
200ms ~ 600ms
```

---

## 滑动窗口

采用：

```text
500ms窗口
```

在100Hz下：

```text
50帧数据
```

维护缓存：

```kotlin
Queue<SensorFrame>
```

实时更新。

---

# 六、出拳事件检测

这是整个系统核心。

采用状态机设计。

---

## 6.1 状态机

```text
IDLE（空闲）

↓

START（开始）

↓

PEAK（峰值）

↓

END（结束）
```

---

## 6.2 开始检测

条件：

```text
A > 6 m/s²
```

持续：

```text
30ms以上
```

判定：

```text
进入出拳状态
```

---

## 6.3 峰值检测

记录动作期间最大加速度。

例如：

```text
2

4

8

13

17

15

9

4

2
```

峰值：

```text
17
```

保存：

```kotlin
peakAcceleration
```

---

## 6.4 结束检测

条件：

```text
A < 3
```

持续：

```text
100ms以上
```

判定：

```text
动作结束
```

---

## 6.5 出拳对象

```kotlin
data class PunchEvent(

    val startTime: Long,

    val peakTime: Long,

    val endTime: Long,

    val peakAcceleration: Float,

    val peakGyroscope: Float
)
```

---

# 七、误判过滤机制

这一层决定识别准确率。

---

## 7.1 时长过滤

有效拳击动作：

```text
100ms ~ 700ms
```

过滤：

```text
< 50ms
```

判定：

```text
传感器噪声
```

过滤：

```text
> 1200ms
```

判定：

```text
走路
摆手
普通运动
```

---

## 7.2 峰值过滤

要求：

```text
峰值加速度 > 8
```

否则忽略。

---

## 7.3 角速度过滤

要求：

```text
峰值角速度 > 2
```

否则忽略。

---

## 7.4 冷却时间

防止一次拳被重复统计。

推荐：

```text
300ms
```

实现：

```kotlin
if(now - lastPunchTime < 300){
    return
}
```

---

# 八、拳型识别算法

假设：

```text
手机竖直握持

屏幕朝向用户
```

坐标系：

```text
X轴 = 左右

Y轴 = 上下

Z轴 = 前后
```

---

# 九、刺拳（Jab）识别

特点：

```text
直线前冲

旋转较少
```

数据表现：

```text
Z轴加速度最大
```

例如：

```text
ax = 2
ay = 1
az = 14
```

识别规则：

```text
az > ax

az > ay

az > 8
```

分类结果：

```text
JAB
```

---

# 十、直拳（Cross）识别

特点：

```text
向前发力

伴随身体转动
```

表现：

```text
az较大

gz较大
```

例如：

```text
az = 15

gz = 10
```

规则：

```text
az > 10

gz > 5
```

分类：

```text
CROSS
```

---

# 十一、摆拳（Hook）识别

特点：

```text
水平摆动
```

表现：

```text
X轴加速度最大

角速度明显
```

例如：

```text
ax = 16

gz = 14
```

规则：

```text
ax > az

gz > 8
```

分类：

```text
HOOK
```

---

# 十二、上勾拳（Uppercut）识别

特点：

```text
向上发力
```

表现：

```text
Y轴加速度最大
```

例如：

```text
ay = 15
```

规则：

```text
ay > ax

ay > az

ay > 8
```

分类：

```text
UPPERCUT
```

---

# 十三、力量评分系统

手机无法测量真实拳力。

采用：

```text
Power Index（力量指数）
```

估算。

---

## 计算方式

方案一：

```text
峰值加速度 × 动作持续时间
```

方案二：

```text
加速度曲线积分
```

公式：

```text
∫A(t)dt
```

---

## 分级

```text
0~30     轻击

30~60    中等

60~80    重击

80~100   爆发拳
```

---

# 十四、动作质量评分

每拳生成：

```text
0~100分
```

---

评分维度

## 速度

依据：

```text
峰值加速度
```

权重：

```text
40%
```

---

## 力量

依据：

```text
加速度积分面积
```

权重：

```text
40%
```

---

## 控制力

依据：

```text
动作稳定程度
```

权重：

```text
20%
```

---

最终：

```text
质量评分

85/100
```

---

# 十五、连击识别

记录所有出拳时间。

例如：

```text
第1拳

1000ms

第2拳

1300ms

第3拳

1600ms
```

如果：

```text
相邻出拳间隔 < 600ms
```

则判定为连击。

例如：

```text
1-2

1-2-3

1-1-2
```

自动统计。

---

# 十六、实时PPM计算

PPM：

```text
Punches Per Minute
```

每分钟出拳数。

---

不要统计完整60秒。

响应太慢。

推荐：

```text
最近10秒窗口
```

例如：

```text
10秒内

25拳
```

计算：

```text
25 × 6

=
150 PPM
```

每500ms刷新一次。

---

# 十七、训练统计

每次训练保存：

```text
总拳数

Jab数量

Cross数量

Hook数量

Uppercut数量

平均PPM

最高PPM

平均力量

最大连击

训练时长
```

用于历史分析。

---

# 十八、AI升级方案（V2.0）

规则算法预计准确率：

```text
70% ~ 80%
```

足以完成MVP版本。

---

## 数据采集

保存每次出拳窗口：

```json
{
  "ax":[],
  "ay":[],
  "az":[],
  "gx":[],
  "gy":[],
  "gz":[],
  "label":"jab"
}
```

窗口长度：

```text
50帧
```

输入维度：

```text
50 × 6
```

---

## 推荐模型

### Random Forest

优点：

* 训练简单
* 推理速度快
* 手机运行压力小

预计准确率：

```text
85% ~ 92%
```

---

### 1D-CNN

优点：

* 自动学习动作特征
* 分类效果最好

预计准确率：

```text
90% ~ 97%
```

部署方式：

```text
TensorFlow Lite
```

---

# MVP开发建议

V1.0优先实现：

* 100Hz传感器采样
* 滑动窗口
* 状态机检测
* 误判过滤
* Jab/Cross/Hook/Uppercut规则分类
* 实时PPM统计
* 力量评分
* 历史训练记录

完成以上功能后，即可形成具备商业化能力的智能拳击训练APP原型。
