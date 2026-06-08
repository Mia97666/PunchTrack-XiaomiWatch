import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";

import { HistoryList } from "@/components/history-list";
import { PressableButton } from "@/components/pressable-button";
import { SettingsPanel } from "@/components/settings-panel";
import { SpeedGauge } from "@/components/speed-gauge";
import { StatCard } from "@/components/stat-card";
import { Waveform } from "@/components/waveform";
import { ZoneBar } from "@/components/zone-bar";
import { translate } from "@/i18n/translations";
import { usePunchTraining } from "@/hooks/use-punch-training";
import { palette, type AppColors } from "@/theme/palette";
import type { PunchType } from "@/types/training";
import { formatClock } from "@/utils/format";

export function PunchTrackScreen() {
  const {
    settings,
    snapshot,
    history,
    setSettings,
    startTraining,
    pauseTraining,
    resumeTraining,
    finishTraining,
    resetTraining,
    simulatePunch,
    clearHistory,
  } = usePunchTraining();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const keepAwakeActiveRef = useRef(false);
  const colors = palette[settings.theme];
  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);

  useEffect(() => {
    if (process.env.EXPO_OS === "web") return;

    if (snapshot.phase === "training" || snapshot.phase === "resting") {
      if (!keepAwakeActiveRef.current) {
        activateKeepAwakeAsync("punchtrack-training")
          .then(() => {
            keepAwakeActiveRef.current = true;
          })
          .catch(() => undefined);
      }
    } else if (keepAwakeActiveRef.current) {
      deactivateKeepAwake("punchtrack-training");
      keepAwakeActiveRef.current = false;
    }
    return () => {
      if (keepAwakeActiveRef.current) {
        deactivateKeepAwake("punchtrack-training");
        keepAwakeActiveRef.current = false;
      }
    };
  }, [snapshot.phase]);

  const mainAction = useMemo(() => {
    if (snapshot.phase === "paused") return { label: t("resume"), icon: "▶", onPress: resumeTraining };
    if (snapshot.phase === "training" || snapshot.phase === "resting") {
      return { label: t("pause"), icon: "Ⅱ", onPress: pauseTraining };
    }
    return { label: t("start"), icon: "▶", onPress: startTraining };
  }, [pauseTraining, resumeTraining, snapshot.phase, startTraining, t]);

  const sensorText =
    snapshot.sensorStatus === "active"
      ? t("sensorActive")
      : snapshot.sensorStatus === "calibrating"
        ? t("sensorCalibrating")
        : snapshot.sensorStatus === "unavailable"
          ? t("sensorUnavailable")
          : t("sensorStandby");

  const timerText =
    snapshot.phase === "resting" ? `${t("rest")} ${snapshot.restRemaining}s` : formatClock(snapshot.timeRemaining);
  const isRunning = snapshot.phase === "training" || snapshot.phase === "resting" || snapshot.phase === "paused";
  const isTypeMode = settings.trainingMode === "type";

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
      <StatusBar style={settings.theme === "dark" ? "light" : "dark"} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 54,
          paddingBottom: 36,
          gap: 18,
          maxWidth: 520,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Image
              source={require("../../assets/icon.png")}
              style={{ width: 38, height: 38, borderRadius: 8 }}
              contentFit="cover"
            />
            <Text selectable style={{ color: colors.textPrimary, fontSize: 25, fontWeight: "900" }}>
              {t("appName")}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <HeaderButton label={settings.language === "zh" ? "EN" : "中"} colors={colors} onPress={() => setSettings({ ...settings, language: settings.language === "zh" ? "en" : "zh" })} />
            <HeaderButton label={settings.theme === "dark" ? "☀" : "●"} colors={colors} onPress={() => setSettings({ ...settings, theme: settings.theme === "dark" ? "light" : "dark" })} />
            <HeaderButton label="⚙" colors={colors} onPress={() => setSettingsOpen(true)} />
          </View>
        </View>

        <View
          style={{
            alignSelf: "center",
            minHeight: 36,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: colors.borderDefault,
            backgroundColor: colors.bgSurface,
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 5,
              backgroundColor:
                snapshot.sensorStatus === "active"
                  ? colors.success
                  : snapshot.sensorStatus === "calibrating"
                    ? colors.warning
                    : snapshot.sensorStatus === "unavailable"
                      ? colors.danger
                      : colors.textMuted,
            }}
          />
          <Text selectable style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "800" }}>
            {sensorText}
          </Text>
        </View>

        <Waveform values={snapshot.waveform} colors={colors} />

        <View style={{ alignItems: "center", paddingTop: 2 }}>
          <SpeedGauge speed={snapshot.currentSpeed} colors={colors} unit={t("punchesPerSecond")} label={t("speed")} />
        </View>

        {isTypeMode ? (
          <PunchTypePanel
            colors={colors}
            counts={snapshot.punchTypeCounts}
            latestType={snapshot.latestPunch?.type}
            latestQuality={snapshot.latestPunch?.qualityScore}
            labels={{
              jab: t("jab"),
              cross: t("cross"),
              hook: t("hook"),
              uppercut: t("uppercut"),
              unknown: t("unknown"),
              offline: t("offline"),
            }}
          />
        ) : (
          <ZoneBar speed={snapshot.currentSpeed} colors={colors} labels={[t("low"), t("mid"), t("high"), t("max")]} />
        )}

        <View style={{ alignItems: "center", gap: 2 }}>
          <Text selectable style={{ color: colors.textMuted, fontSize: 13, fontWeight: "800" }}>
            {t("totalPunches").toUpperCase()}
          </Text>
          <Text
            selectable
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{
              color: colors.textPrimary,
              fontSize: 92,
              lineHeight: 100,
              fontWeight: "900",
              fontVariant: ["tabular-nums"],
              width: "100%",
              textAlign: "center",
            }}
          >
            {snapshot.totalPunches}
          </Text>
          <Text selectable style={{ color: colors.brandPrimary, fontSize: 15, fontWeight: "900", minHeight: 22 }}>
            {snapshot.currentCombo >= 5 ? `${t("combo")} x${snapshot.currentCombo}` : " "}
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18 }}>
          <Text
            selectable
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color:
                snapshot.timeRemaining <= 10 && snapshot.phase === "training"
                  ? colors.danger
                  : snapshot.timeRemaining <= 30 && snapshot.phase === "training"
                    ? colors.warning
                    : colors.textPrimary,
              fontSize: 54,
              fontWeight: "900",
              fontVariant: ["tabular-nums"],
            }}
          >
            {timerText}
          </Text>
          <View style={{ width: 1, height: 42, backgroundColor: colors.borderDefault }} />
          <View style={{ alignItems: "center" }}>
            <Text selectable style={{ color: colors.textMuted, fontSize: 11, fontWeight: "800" }}>
              {t("round").toUpperCase()}
            </Text>
            <Text selectable style={{ color: colors.textPrimary, fontSize: 21, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
              {snapshot.currentRound}/{snapshot.totalRounds}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 2 }}>
            <PressableButton label={mainAction.label} icon={mainAction.icon} variant="primary" colors={colors} onPress={mainAction.onPress} />
          </View>
          <View style={{ flex: 1 }}>
            <PressableButton
              label={isRunning ? t("stop") : t("reset")}
              icon={isRunning ? "■" : "↺"}
              variant={isRunning ? "danger" : "secondary"}
              colors={colors}
              onPress={() => {
                if (isRunning) {
                  setFinishOpen(true);
                } else {
                  resetTraining();
                }
              }}
            />
          </View>
        </View>

        <PressableButton label={t("simulate")} icon="+" variant="secondary" colors={colors} onPress={simulatePunch} disabled={snapshot.phase !== "training"} />

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <StatCard label={t("ppm")} value={snapshot.currentPpm} accent colors={colors} />
          <StatCard label={t("avgSpeed")} value={snapshot.avgSpeed.toFixed(1)} colors={colors} />
          <StatCard label={t("maxSpeed")} value={snapshot.maxSpeed.toFixed(1)} colors={colors} />
          <StatCard label={t("bestCombo")} value={snapshot.bestCombo} colors={colors} />
          {isTypeMode ? (
            <>
              <StatCard label={t("avgPower")} value={snapshot.avgPower.toFixed(1)} colors={colors} />
              <StatCard
                label={snapshot.latestPunch ? t(snapshot.latestPunch.type) : t("offline")}
                value={snapshot.latestPunch ? snapshot.latestPunch.qualityScore : "--"}
                colors={colors}
              />
            </>
          ) : null}
        </View>

        <HistoryList
          sessions={history}
          colors={colors}
          variant="recent"
          labels={{
            title: t("history"),
            empty: t("noHistory"),
            trainingDays: t("trainingDays"),
            totalPunches: t("totalPunches"),
            totalSessions: t("totalSessions"),
            bestCombo: t("bestCombo"),
            maxSpeed: t("maxSpeed"),
            modeSpeed: t("modeSpeed"),
            modeType: t("modeType"),
            sortPunches: t("sortPunches"),
            sortDate: t("sortDate"),
            sortCombo: t("sortCombo"),
            sessions: t("sessions"),
            rounds: t("rounds"),
            perRound: t("perRound"),
            typeDistribution: t("typeDistribution"),
            jab: t("jab"),
            cross: t("cross"),
            hook: t("hook"),
            uppercut: t("uppercut"),
            unknown: t("unknown"),
            clear: t("reset"),
          }}
          onClear={() => {
            Alert.alert(t("history"), t("reset"), [
              { text: t("close"), style: "cancel" },
              { text: t("reset"), style: "destructive", onPress: () => clearHistory().catch(() => undefined) },
            ]);
          }}
        />
      </ScrollView>

      <SettingsPanel
        visible={settingsOpen}
        settings={settings}
        history={history}
        colors={colors}
        onClose={() => setSettingsOpen(false)}
        onChange={setSettings}
        onClearHistory={() => clearHistory().catch(() => undefined)}
        historyLabels={{
          title: t("historyDetailTab"),
          empty: t("noHistory"),
          trainingDays: t("trainingDays"),
          totalPunches: t("totalPunches"),
          totalSessions: t("totalSessions"),
          bestCombo: t("bestCombo"),
          maxSpeed: t("maxSpeed"),
          modeSpeed: t("modeSpeed"),
          modeType: t("modeType"),
          sortPunches: t("sortPunches"),
          sortDate: t("sortDate"),
          sortCombo: t("sortCombo"),
          sessions: t("sessions"),
          rounds: t("rounds"),
          perRound: t("perRound"),
          typeDistribution: t("typeDistribution"),
          jab: t("jab"),
          cross: t("cross"),
          hook: t("hook"),
          uppercut: t("uppercut"),
          unknown: t("unknown"),
          clear: t("reset"),
        }}
        labels={{
          title: t("settings"),
          settingsTab: t("settingsTab"),
          historyDetailTab: t("historyDetailTab"),
          close: t("close"),
          confirm: t("confirm"),
          cancel: t("cancel"),
          roundDuration: t("roundDuration"),
          rounds: t("rounds"),
          restDuration: t("restDuration"),
          sensitivity: t("sensitivity"),
          trainingMode: t("trainingMode"),
          modeSpeed: t("modeSpeed"),
          modeType: t("modeType"),
          modeSpeedDescription: t("modeSpeedDescription"),
          modeTypeDescription: t("modeTypeDescription"),
          roundCue: t("roundCue"),
          cueOff: t("cueOff"),
          cue3: t("cue3"),
          cue5: t("cue5"),
          cue10: t("cue10"),
          haptics: t("haptics"),
          language: t("language"),
          theme: t("theme"),
          dark: t("dark"),
          light: t("light"),
        }}
      />
      <Modal visible={finishOpen} transparent animationType="fade" onRequestClose={() => setFinishOpen(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.56)",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 360,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.borderDefault,
              backgroundColor: colors.bgSurface,
              padding: 22,
              gap: 14,
            }}
          >
            <Text selectable style={{ color: colors.textPrimary, fontSize: 21, fontWeight: "900" }}>
              {t("stop")}
            </Text>
            <Text selectable style={{ color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontWeight: "600" }}>
              {t("completed")}
            </Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PressableButton label={t("close")} variant="secondary" colors={colors} onPress={() => setFinishOpen(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <PressableButton
                  label={t("save")}
                  variant="primary"
                  colors={colors}
                  onPress={() => {
                    setFinishOpen(false);
                    finishTraining().catch(() => undefined);
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function HeaderButton({
  label,
  colors,
  onPress,
}: {
  label: string;
  colors: AppColors;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? colors.bgElevated : "transparent",
      })}
    >
      <Text style={{ color: colors.textSecondary, fontSize: 16, fontWeight: "900" }}>{label}</Text>
    </Pressable>
  );
}

function PunchTypePanel({
  colors,
  counts,
  latestType,
  latestQuality,
  labels,
}: {
  colors: AppColors;
  counts: Record<PunchType, number>;
  latestType?: PunchType;
  latestQuality?: number;
  labels: Record<PunchType, string> & { offline: string };
}) {
  const types: Exclude<PunchType, "unknown">[] = ["jab", "cross", "hook", "uppercut"];
  const total = types.reduce((sum, type) => sum + counts[type], 0);
  const visibleType = latestType && latestType !== "unknown" ? latestType : undefined;

  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: "center", minHeight: 42, justifyContent: "center" }}>
        <View
          style={{
            borderRadius: 21,
            paddingHorizontal: 18,
            minHeight: 42,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: visibleType ? getPunchTypeColor(visibleType, colors) : colors.bgSurface,
            borderWidth: visibleType ? 0 : 1,
            borderColor: colors.borderDefault,
          }}
        >
          <Text
            selectable
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: visibleType ? colors.white : colors.textMuted,
              fontSize: 18,
              fontWeight: "900",
            }}
          >
            {visibleType ? `${labels[visibleType]} ${latestQuality ?? "--"}` : labels.offline}
          </Text>
        </View>
      </View>

      <View
        style={{
          height: 26,
          borderRadius: 8,
          overflow: "hidden",
          flexDirection: "row",
          backgroundColor: colors.bgElevated,
        }}
      >
        {types.map((type) => {
          const percent = total > 0 ? Math.round((counts[type] / total) * 100) : 0;
          return (
            <View
              key={type}
              style={{
                flex: Math.max(percent, total > 0 ? 4 : 1),
                backgroundColor: getPunchTypeColor(type, colors),
                alignItems: "center",
                justifyContent: "center",
                opacity: total > 0 ? 1 : 0.35,
              }}
            >
              {percent >= 12 ? (
                <Text style={{ color: colors.white, fontSize: 10, fontWeight: "900" }}>{percent}%</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
        {types.map((type) => (
          <View key={type} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 3,
                backgroundColor: getPunchTypeColor(type, colors),
              }}
            />
            <Text selectable style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "800" }}>
              {labels[type]} {counts[type]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function getPunchTypeColor(type: Exclude<PunchType, "unknown">, colors: AppColors) {
  if (type === "jab") return colors.punchJab;
  if (type === "cross") return colors.punchCross;
  if (type === "hook") return colors.punchHook;
  return colors.punchUppercut;
}
