# DESIGN.md — PunchTrack 拳击计数 APP

> 健身拳击风格 · 高能量 · 运动友好 · 双主题 · 多语言

---

## 1. Visual Theme & Atmosphere（视觉主题与氛围）

**设计哲学**: 将地下拳击馆的硬核能量与数字化训练科学相结合。用户手握手机挥拳，加速度传感器自动检测每一次出拳——无需看屏幕、无需点击。暗色主题模拟拳馆灯光氛围，光色主题提供户外训练的清爽感。

- **视觉基调**: 硬核健身、能量爆发、传感器驱动、数据驱动训练
- **核心视觉关键词**: `bold` `energetic` `sensor-driven` `hands-free` `contrast-driven`
- **光影质感**: 微阴影 + 渐变光晕 + 半透明毛玻璃面板
- **运动适配**: 用户握持手机出拳时，屏幕距离眼睛约 40-70cm，核心数据需在动态模糊中可辨识；拳数/速度字号放大至 48px+；训练中用余光扫读，非凝视阅读

---

## 2. Color Palette & Roles（调色板与角色）

### 暗色主题（默认）

| Role | HEX | CSS Variable | 使用场景 |
|------|-----|-------------|---------|
| **Background** | `#0D0D14` | `--bg-primary` | 主背景 |
| **Surface** | `#181824` | `--bg-surface` | 卡片/面板 |
| **Elevated** | `#222236` | `--bg-elevated` | 浮动面板/弹窗 |
| **Border** | `#2A2A40` | `--border-default` | 默认边框 |
| **Border Active** | `#FF4D2D40` | `--border-active` | 激活态边框 |
| **Text Primary** | `#F0F0F5` | `--text-primary` | 主文字 |
| **Text Secondary** | `#A0A0B5` | `--text-secondary` | 辅助文字 |
| **Text Muted** | `#606078` | `--text-muted` | 弱化文字 |
| **Brand Red** | `#FF4D2D` | `--brand-primary` | 主品牌色、核心按钮 |
| **Brand Red Hover** | `#E63E1F` | `--brand-hover` | 悬停态 |
| **Brand Red Glow** | `rgba(255,77,45,0.35)` | `--brand-glow` | 光晕效果 |
| **Energy Orange** | `#FF9100` | `--accent-energy` | 中等强度指示 |
| **Success Green** | `#00E676` | `--accent-success` | 完成/达标 |
| **Info Blue** | `#448AFF` | `--accent-info` | 信息/计时 |
| **Warning Yellow** | `#FFD600` | `--accent-warning` | 警告 |
| **Danger Red** | `#FF1744` | `--accent-danger` | 超时/停止 |
| **Punch Zone 1** | `#00E676` | `--punch-low` | 低速区 0-2 拳/秒 |
| **Punch Zone 2** | `#FF9100` | `--punch-mid` | 中速区 2-4 拳/秒 |
| **Punch Zone 3** | `#FF4D2D` | `--punch-high` | 高速区 4-6 拳/秒 |
| **Punch Zone 4** | `#FF1744` | `--punch-max` | 极速区 6+ 拳/秒 |
| **Jab Color** | `#448AFF` | `--punch-jab` | 刺拳 Jab 专用色 |
| **Cross Color** | `#FF4D2D` | `--punch-cross` | 直拳 Cross 专用色 |
| **Hook Color** | `#FF9100` | `--punch-hook` | 摆拳 Hook 专用色 |
| **Uppercut Color** | `#AA00FF` | `--punch-uppercut` | 上勾拳 Uppercut 专用色 |
| **Power Low** | `#00E676` | `--power-low` | 力量 0-30 |
| **Power Mid** | `#FFD600` | `--power-mid` | 力量 30-60 |
| **Power High** | `#FF9100` | `--power-high` | 力量 60-80 |
| **Power Max** | `#FF1744` | `--power-max` | 力量 80-100 |
| **Shadow sm** | `rgba(0,0,0,0.30)` | `--shadow-sm` | 轻微阴影 |
| **Shadow md** | `rgba(0,0,0,0.45)` | `--shadow-md` | 中等阴影 |
| **Shadow lg** | `rgba(255,77,45,0.15)` | `--shadow-lg` | 品牌光晕阴影 |

### 光色主题

| Role | HEX | CSS Variable Override |
|------|-----|----------------------|
| **Background** | `#F5F5F7` | `--bg-primary` |
| **Surface** | `#FFFFFF` | `--bg-surface` |
| **Elevated** | `#FAFAFA` | `--bg-elevated` |
| **Border** | `#E0E0E8` | `--border-default` |
| **Text Primary** | `#1A1A2E` | `--text-primary` |
| **Text Secondary** | `#6B6B7B` | `--text-secondary` |
| **Text Muted** | `#9E9EAD` | `--text-muted` |

---

## 3. Typography Rules（排版规则）

### Font Family

```css
--font-display: 'Bebas Neue', 'Impact', system-ui, sans-serif;  /* 大数字展示 */
--font-heading: system-ui, -apple-system, 'PingFang SC', 'Noto Sans SC', sans-serif;
--font-body: system-ui, -apple-system, 'PingFang SC', 'Noto Sans SC', sans-serif;
--font-mono: 'JetBrains Mono', 'SF Mono', 'Menlo', monospace;   /* 速度/计时数字 */
```

### Type Scale

| Token | Size | Weight | Line Height | Letter Spacing | 用途 |
|-------|------|--------|-------------|----------------|------|
| **hero** | 96px / 6rem | 700 | 1.0 | -1.5px | 总拳数大数字 |
| **display** | 64px / 4rem | 700 | 1.05 | -1px | 速度显示 |
| **h1** | 40px / 2.5rem | 700 | 1.1 | -0.5px | 页面标题 |
| **h2** | 28px / 1.75rem | 600 | 1.2 | -0.3px | 区块标题 |
| **h3** | 22px / 1.375rem | 600 | 1.25 | 0 | 卡片标题 |
| **body-lg** | 18px / 1.125rem | 500 | 1.4 | 0 | 重要正文 |
| **body** | 16px / 1rem | 400 | 1.5 | 0 | 正文 |
| **body-sm** | 14px / 0.875rem | 400 | 1.5 | 0.2px | 辅助文字 |
| **caption** | 12px / 0.75rem | 500 | 1.4 | 0.3px | 标签/徽标 |
| **nano** | 10px / 0.625rem | 600 | 1.3 | 0.5px | 极小标注 |

### 设计哲学

- **超大数字**: 拳击计数和速度是最核心信息，使用 `hero` 字号在屏幕中央占据视觉重心
- **高对比度**: 运动中需要快速辨识，正文与背景对比度不低于 12:1
- **数字专用**: 所有动态数据（拳数、速度、计时）使用 `--font-mono`，确保数字对齐
- **中英文混排**: 中文字体后退到 PingFang SC，英文优先系统字体

---

## 4. Component Stylings（组件样式）

### Buttons

```css
/* Primary — 开始训练 */
.btn-primary {
  background: var(--brand-primary);
  color: #FFFFFF;
  border: none;
  border-radius: 16px;
  padding: 16px 40px;
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  box-shadow: 0 4px 20px var(--brand-glow);
  transition: all 0.2s ease;
  min-height: 56px; /* 运动友好触控区域 */
}
.btn-primary:hover { background: var(--brand-hover); transform: scale(1.02); }
.btn-primary:active { transform: scale(0.97); }

/* Secondary — 暂停/设置 */
.btn-secondary {
  background: var(--bg-elevated);
  color: var(--text-primary);
  border: 1.5px solid var(--border-default);
  border-radius: 16px;
  padding: 14px 32px;
  font-size: 1rem;
  font-weight: 600;
  min-height: 52px;
  transition: all 0.2s ease;
}
.btn-secondary:hover { border-color: var(--brand-primary); }

/* Ghost — 语言/主题切换 */
.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font-size: 0.875rem;
  font-weight: 500;
  min-height: 44px; /* 最小触控区域 */
}
.btn-ghost:active { color: var(--text-primary); background: var(--bg-elevated); }

/* Danger — 停止/重置 */
.btn-danger {
  background: var(--accent-danger);
  color: #FFFFFF;
  border: none;
  border-radius: 16px;
  padding: 14px 32px;
  font-weight: 700;
  min-height: 52px;
}
```

### Speed Gauge（速度仪表盘）

```css
.gauge-container {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 0 auto;
}
.gauge-ring {
  /* SVG 环形进度条 */
  stroke-width: 10;
  stroke-linecap: round;
  filter: drop-shadow(0 0 12px var(--brand-glow));
  transition: stroke-dashoffset 0.3s ease;
}
.gauge-value {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
}
.gauge-value .speed { font-size: 3rem; font-weight: 700; line-height: 1; }
.gauge-value .unit { font-size: 0.875rem; color: var(--text-secondary); }
```

### Cards（统计卡片）

```css
.stat-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: 20px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.2s ease;
}
.stat-card:hover { border-color: var(--brand-primary); }
.stat-card .label { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
.stat-card .value { font-size: 2rem; font-weight: 700; font-family: var(--font-mono); color: var(--text-primary); }
.stat-card .delta { font-size: 0.75rem; color: var(--accent-success); }
```

### Punch Zone Indicator（拳速区间指示）

```css
.zone-bar {
  display: flex;
  height: 8px;
  border-radius: 4px;
  overflow: hidden;
  background: var(--bg-elevated);
}
.zone-bar .zone-low { background: var(--punch-low); flex: 3; }
.zone-bar .zone-mid { background: var(--punch-mid); flex: 4; }
.zone-bar .zone-high { background: var(--punch-high); flex: 2; }
.zone-bar .zone-max { background: var(--punch-max); flex: 1; }
.zone-bar .current-marker {
  width: 4px; height: 12px; margin-top: -2px;
  background: #FFFFFF;
  border-radius: 2px;
  box-shadow: 0 0 8px rgba(255,255,255,0.6);
}
```

### Timer Display

```css
.timer-display {
  font-family: var(--font-mono);
  font-size: 4rem;
  font-weight: 700;
  letter-spacing: -2px;
  color: var(--text-primary);
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.timer-display.warning { color: var(--accent-warning); animation: pulse-warning 1s infinite; }
.timer-display.danger { color: var(--accent-danger); animation: pulse-danger 0.5s infinite; }
```

### Punch Type Indicator（拳型实时指示器）

```css
.punch-type-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 0;
}
.punch-type-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: var(--radius-full);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #FFFFFF;
  transition: all 0.2s var(--ease-spring);
  animation: badge-pop 0.3s var(--ease-spring);
}
.punch-type-badge.jab  { background: var(--punch-jab); box-shadow: 0 0 20px rgba(68,138,255,0.4); }
.punch-type-badge.cross { background: var(--punch-cross); box-shadow: 0 0 20px rgba(255,77,45,0.4); }
.punch-type-badge.hook  { background: var(--punch-hook); box-shadow: 0 0 20px rgba(255,145,0,0.4); }
.punch-type-badge.uppercut { background: var(--punch-uppercut); box-shadow: 0 0 20px rgba(170,0,255,0.4); }
@keyframes badge-pop { 0% { transform: scale(0.6); opacity: 0; } 60% { transform: scale(1.15); } 100% { transform: scale(1); opacity: 1; } }
```

### Punch Distribution Ring（拳型分布环）

```css
.punch-distribution {
  display: flex;
  gap: var(--space-sm);
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
}
.distribution-segment {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
}
.distribution-dot {
  width: 10px; height: 10px;
  border-radius: 3px;
}
.distribution-dot.jab { background: var(--punch-jab); }
.distribution-dot.cross { background: var(--punch-cross); }
.distribution-dot.hook { background: var(--punch-hook); }
.distribution-dot.uppercut { background: var(--punch-uppercut); }
```

### Power Index Bar（力量指数条）

```css
.power-bar-container {
  width: 100%;
  height: 8px;
  background: var(--bg-elevated);
  border-radius: var(--radius-full);
  overflow: hidden;
  position: relative;
}
.power-bar-fill {
  height: 100%;
  border-radius: var(--radius-full);
  transition: width 0.3s var(--ease-out), background 0.3s;
}
.power-bar-fill.low  { background: var(--power-low); width: 0%; }
.power-bar-fill.mid  { background: var(--power-mid); }
.power-bar-fill.high { background: var(--power-high); }
.power-bar-fill.max  { background: var(--power-max); }
.power-label {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  margin-top: 4px;
}
```

### Quality Score（动作质量分）

```css
.quality-score {
  text-align: center;
}
.quality-number {
  font-family: var(--font-mono);
  font-size: 36px;
  font-weight: 800;
  line-height: 1;
  transition: color 0.3s;
}
.quality-number.perfect { color: var(--accent-success); }
.quality-number.good    { color: var(--accent-info); }
.quality-number.ok      { color: var(--accent-warning); }
.quality-number.poor    { color: var(--accent-danger); }
```

### Round Duration Settings（回合时长设置）

回合时长以**秒**为单位存储（默认 180s = 3 分钟），通过 ±5 秒步进调节。设置面板显示 `MM:SS` 格式，范围 10s - 600s。

### Training History（训练历史）

**主页历史列表**: 仅显示最近 5 条训练记录，完整历史通过设置面板"查看全部"按钮打开新标签页 `history.html`。

**历史详情页** (`history.html`): 独立页面，每日聚合 + 三维排序。
- **每日聚合**: 单次训练记录按日期（YYYY-MM-DD）合并，累加总拳数、取最高速度、取最长连击、统计场次数
- **三维排序**: 
  1. 拳数排行 — 每日总拳数从高到低，前三名金银铜标识
  2. 日期 — 由近及远排列
  3. 最长连击 — 取每日最长连击记录，跨日期比较排序
- **汇总卡片**: 顶部展示总训练天数 / 总拳数 / 总场次
- 页面间通过 `window.postMessage` / `storage` 事件实时同步数据

```css
.day-card { background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-lg); padding: var(--space-md); }
.day-card.rank-1 { border-color: var(--brand-primary); box-shadow: 0 0 20px rgba(255,77,45,0.10); }
.sort-tabs { display: flex; gap: 4px; background: var(--bg-elevated); border-radius: var(--radius-md); }
.sort-tab { flex: 1; padding: 10px 6px; border-radius: var(--radius-sm); text-align: center; }
.sort-tab.active { background: var(--brand-primary); color: #FFF; }
```

---

## 5. Layout Principles（布局原则）

### Spacing System

基数: **4px**

| Token | Value | 用途 |
|-------|-------|------|
| `--space-xs` | 4px | 微间距 |
| `--space-sm` | 8px | 紧凑间距 |
| `--space-md` | 16px | 默认间距 |
| `--space-lg` | 24px | 区块间距 |
| `--space-xl` | 32px | 大区块间距 |
| `--space-2xl` | 48px | 页面级间距 |
| `--space-3xl` | 64px | 顶部留白 |

### Grid System

- **列数**: 4 列（mobile）/ 8 列（tablet）
- **列间距**: 16px
- **最大宽度**: 480px（手机容器）/ 无上限（平板）
- **Container Padding**: 16px（mobile）/ 24px（tablet）

### 留白哲学

- **运动友好**: 核心操作区域（拳击触控区）占据屏幕中心 60% 以上面积
- **呼吸感**: 统计数据卡片间保持 16px 间距，避免信息过密
- **聚焦原则**: 训练模式下，仅显示拳数、速度、计时三项核心数据，隐藏次要 UI

---

## 6. Depth & Elevation（深度与层级）

### Shadow System

```css
--shadow-xs:  0 1px 2px rgba(0, 0, 0, 0.30);
--shadow-sm:  0 2px 8px rgba(0, 0, 0, 0.35);
--shadow-md:  0 4px 16px rgba(0, 0, 0, 0.40);
--shadow-lg:  0 8px 32px rgba(0, 0, 0, 0.50);
--shadow-xl:  0 16px 48px rgba(0, 0, 0, 0.55);
--shadow-glow: 0 0 30px var(--brand-glow);
```

### Z-index Scale

| Layer | z-index | 场景 |
|-------|---------|------|
| background | 0 | 主背景 |
| surface | 10 | 卡片/面板 |
| sticky | 100 | 吸顶导航 |
| overlay | 200 | 弹窗遮罩 |
| modal | 300 | 弹窗内容 |
| toast | 400 | 提示/通知 |
| coach | 500 | 语音教练覆盖层 |

---

## 7. Do's and Don'ts（设计规范与禁忌）

### ✅ Do's

1. **大字优先** — 拳数和速度必须用 `hero`/`display` 字号，出拳晃动中余光可辨
2. **高对比度** — 运动中不可用低对比度灰色文字，所有正文对比度 ≥ 12:1
3. **免提操作** — 训练开始后用户无需触碰屏幕，全程传感器自动计数，停止/暂停按钮需大触控区
4. **即时反馈** — 加速度传感器检测到出拳后，≤50ms 内完成视觉+音效+震动三重反馈
5. **色盲友好** — 状态指示同时依赖颜色+图标+位置，不纯靠颜色传达信息
6. **横屏支持** — 训练界面需适配横屏，手机支架场景常见
7. **防误触** — "停止训练"按钮需要长按确认或二次确认弹窗，防止运动中误碰
8. **暗色优先** — 默认使用暗色主题，减少 OLED 屏幕功耗，适合室内拳馆环境

### ❌ Don'ts

1. **不用小字号** — 运动中不可使用 < 14px 字号的核心数据
2. **不用纯黑** — 暗色背景不用 `#000000`，使用 `#0D0D14` 保留层次感
3. **不自动旋转** — 训练中不自动切换横竖屏，由用户手动控制
4. **不弹广告** — 训练过程中禁止任何弹窗广告打断
5. **不用复杂动画** — 训练中不使用 duration > 300ms 的动画，影响实时观感
6. **不依赖网络** — 核心传感器计数/计时功能完全离线可用
7. **不隐藏计时器** — 计时器始终可见，不可被其他 UI 覆盖
8. **不依赖屏幕点击** — 核心计数由传感器驱动，屏幕点击仅为辅助/降级模式

---

## 8. Responsive Behavior（响应式行为）

### Breakpoints

| 名称 | 范围 | 布局策略 |
|------|------|---------|
| **mobile** | 320px - 479px | 单列、4列网格、底部导航 |
| **mobile-lg** | 480px - 767px | 单列、4列网格、更大触控区 |
| **tablet** | 768px - 1023px | 8列网格、侧边统计面板 |
| **desktop** | 1024px+ | 最大容器 480px 居中（模拟手机）|

### Touch Targets

- **最小触控区域**: 44×44px（标准）/ 56×56px（训练模式推荐）
- **拳击触控区**: 占屏幕 60% 以上，方便运动中盲操作
- **按钮间距**: 至少 12px 间隔，防止误触

### Font Scaling

| Breakpoint | hero | display | h1 | h2 | body |
|-----------|------|---------|----|----|------|
| mobile | 72px | 48px | 32px | 24px | 16px |
| tablet | 96px | 64px | 40px | 28px | 18px |
| desktop | 96px | 64px | 40px | 28px | 18px |

---

## 9. Agent Prompt Guide（AI 代理提示指南）

### Quick Reference

```
品牌: 健身拳击 PunchTrack
主色: #FF4D2D (拳击红) | 暗色背景: #0D0D14 | 光色背景: #F5F5F7
字体: Bebas Neue(数字展示) + system-ui(正文) + JetBrains Mono(速度数据)
圆角: 按钮 16px | 卡片 20px | 标签 8px
间距基数: 4px | 最小触控: 44px
```

### 组件生成 Prompt 示例

**速度仪表盘**:
```
基于 PunchTrack 设计系统，生成一个环形速度仪表盘组件：
- 外径 200px，环宽 10px
- 使用 SVG stroke-dasharray 动画
- 中心大字显示当前拳速（拳/秒）
- 颜色随速度区间变化：绿(0-2)→橙(2-4)→红(4-6)→深红(6+)
- 添加品牌光晕 drop-shadow
- 数字使用 --font-mono，字号 3rem
```

**训练计时器**:
```
基于 PunchTrack 设计系统，生成训练回合计时器：
- 使用 --font-mono，字号 4rem，tabular-nums 确保不跳动
- 剩余 30 秒切换 warning 状态（黄色+脉冲动画）
- 剩余 10 秒切换 danger 状态（红色+快速脉冲）
- 显示当前回合数 / 总回合数
- 背景半透明模糊面板
```

### Iteration Guide

1. 所有新组件默认使用暗色主题开发，光色主题通过 CSS 变量自动适配
2. 数字类数据必须使用 `--font-mono` + `font-variant-numeric: tabular-nums`
3. 触控元素检查: 最小 44×44px，训练模式元素 56×56px
4. 动画时长检查: 训练中动画不超过 300ms
5. 对比度检查: 正文/背景 ≥ 12:1，辅助文字/背景 ≥ 7:1
6. 新增颜色必须同时定义暗色和光色主题值
7. 多语言文本使用 `data-i18n` 属性标记，避免硬编码
8. 离屏状态下核心功能（计数/计时）必须正常工作
9. 每个互动必须有即时反馈（≤50ms 视觉响应）
10. 横屏布局需单独测试：计时器在左/上，拳数在右/下
