import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Switch, Text, View } from "react-native";

import { HistoryList, type HistoryListLabels } from "@/components/history-list";
import { PressableButton } from "@/components/pressable-button";
import { AppColors } from "@/theme/palette";
import type { RoundCueSeconds, TrainingSession, TrainingSettings } from "@/types/training";

type Props = {
  visible: boolean;
  settings: TrainingSettings;
  history: TrainingSession[];
  colors: AppColors;
  historyLabels: HistoryListLabels;
  labels: {
    title: string;
    settingsTab: string;
    historyDetailTab: string;
    close: string;
    confirm: string;
    cancel: string;
    roundDuration: string;
    rounds: string;
    restDuration: string;
    sensitivity: string;
    trainingMode: string;
    modeSpeed: string;
    modeType: string;
    modeSpeedDescription: string;
    modeTypeDescription: string;
    roundCue: string;
    cueOff: string;
    cue3: string;
    cue5: string;
    cue10: string;
    haptics: string;
    language: string;
    theme: string;
    dark: string;
    light: string;
  };
  onClose: () => void;
  onChange: (settings: TrainingSettings) => void;
  onClearHistory: () => void;
};

export function SettingsPanel({
  visible,
  settings,
  history,
  colors,
  historyLabels,
  labels,
  onClose,
  onChange,
  onClearHistory,
}: Props) {
  const [activeTab, setActiveTab] = useState<"settings" | "history">("settings");
  const [durationPicker, setDurationPicker] = useState<"round" | "rest" | null>(null);
  const patch = (next: Partial<TrainingSettings>) => onChange({ ...settings, ...next });
  const pickerValue =
    durationPicker === "round"
      ? settings.roundDurationSeconds
      : durationPicker === "rest"
        ? settings.restDurationSeconds
        : 0;
  const pickerTitle =
    durationPicker === "round"
      ? labels.roundDuration
      : durationPicker === "rest"
        ? labels.restDuration
        : "";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.56)",
          justifyContent: "center",
          padding: 22,
        }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: colors.bgSurface,
            borderColor: colors.borderDefault,
            borderWidth: 1,
            borderRadius: 8,
            maxHeight: "88%",
            padding: 18,
            gap: 18,
          }}
        >
          <Text selectable style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "800" }}>
            {labels.title}
          </Text>

          <View style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 8, backgroundColor: colors.bgElevated }}>
            <TabButton label={labels.settingsTab} active={activeTab === "settings"} colors={colors} onPress={() => setActiveTab("settings")} />
            <TabButton label={labels.historyDetailTab} active={activeTab === "history"} colors={colors} onPress={() => setActiveTab("history")} />
          </View>

          {activeTab === "settings" ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 18 }}>
              <DurationRow
                label={labels.roundDuration}
                value={formatDuration(settings.roundDurationSeconds)}
                colors={colors}
                onPress={() => setDurationPicker("round")}
              />
              <Stepper
                label={labels.rounds}
                value={settings.totalRounds}
                colors={colors}
                onMinus={() => patch({ totalRounds: Math.max(1, settings.totalRounds - 1) })}
                onPlus={() => patch({ totalRounds: Math.min(12, settings.totalRounds + 1) })}
              />
              <DurationRow
                label={labels.restDuration}
                value={formatDuration(settings.restDurationSeconds)}
                colors={colors}
                onPress={() => setDurationPicker("rest")}
              />
              <Stepper
                label={labels.sensitivity}
                value={settings.sensitivity}
                colors={colors}
                onMinus={() =>
                  patch({ sensitivity: Math.max(1, settings.sensitivity - 1) as TrainingSettings["sensitivity"] })
                }
                onPlus={() =>
                  patch({ sensitivity: Math.min(5, settings.sensitivity + 1) as TrainingSettings["sensitivity"] })
                }
              />

              <View style={{ gap: 8 }}>
                <View style={{ gap: 2 }}>
                  <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700" }}>
                    {labels.trainingMode}
                  </Text>
                  <Text selectable style={{ color: colors.textMuted, fontSize: 12, fontWeight: "600" }}>
                    {settings.trainingMode === "speed"
                      ? labels.modeSpeedDescription
                      : labels.modeTypeDescription}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <PressableButton
                    label={labels.modeSpeed}
                    variant={settings.trainingMode === "speed" ? "primary" : "secondary"}
                    colors={colors}
                    onPress={() => patch({ trainingMode: "speed" })}
                  />
                  <PressableButton
                    label={labels.modeType}
                    variant={settings.trainingMode === "type" ? "primary" : "secondary"}
                    colors={colors}
                    onPress={() => patch({ trainingMode: "type" })}
                  />
                </View>
              </View>

              <SegmentedCue
                label={labels.roundCue}
                value={settings.roundCueSeconds}
                labels={labels}
                colors={colors}
                onChange={(roundCueSeconds) => patch({ roundCueSeconds })}
              />
              <ToggleRow
                label={labels.haptics}
                value={settings.hapticsEnabled}
                colors={colors}
                onValueChange={(hapticsEnabled) => patch({ hapticsEnabled })}
              />

              <View style={{ gap: 8 }}>
                <Text selectable style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "700" }}>
                  {labels.language}
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <PressableButton label="中文" variant={settings.language === "zh" ? "primary" : "secondary"} colors={colors} onPress={() => patch({ language: "zh" })} />
                  <PressableButton label="English" variant={settings.language === "en" ? "primary" : "secondary"} colors={colors} onPress={() => patch({ language: "en" })} />
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text selectable style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "700" }}>
                  {labels.theme}
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <PressableButton label={labels.dark} variant={settings.theme === "dark" ? "primary" : "secondary"} colors={colors} onPress={() => patch({ theme: "dark" })} />
                  <PressableButton label={labels.light} variant={settings.theme === "light" ? "primary" : "secondary"} colors={colors} onPress={() => patch({ theme: "light" })} />
                </View>
              </View>
            </ScrollView>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              <HistoryList
                sessions={history}
                colors={colors}
                labels={historyLabels}
                variant="detail"
                onClear={onClearHistory}
              />
            </ScrollView>
          )}

          <PressableButton label={labels.close} variant="primary" colors={colors} onPress={onClose} />
        </Pressable>
      </Pressable>
      <DurationPickerModal
        visible={durationPicker !== null}
        title={pickerTitle}
        value={pickerValue}
        colors={colors}
        labels={labels}
        minSeconds={durationPicker === "round" ? 60 : 10}
        maxSeconds={durationPicker === "round" ? 600 : 180}
        onCancel={() => setDurationPicker(null)}
        onConfirm={(seconds) => {
          if (durationPicker === "round") {
            patch({ roundDurationSeconds: seconds });
          } else if (durationPicker === "rest") {
            patch({ restDurationSeconds: seconds });
          }
          setDurationPicker(null);
        }}
      />
    </Modal>
  );
}

function TabButton({
  label,
  active,
  colors,
  onPress,
}: {
  label: string;
  active: boolean;
  colors: AppColors;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 36,
        borderRadius: 7,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: active ? colors.brandPrimary : "transparent",
      }}
    >
      <Text style={{ color: active ? colors.white : colors.textMuted, fontSize: 13, fontWeight: "800" }}>{label}</Text>
    </Pressable>
  );
}

function DurationRow({
  label,
  value,
  colors,
  onPress,
}: {
  label: string;
  value: string;
  colors: AppColors;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minHeight: 46,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700", flex: 1 }}>
        {label}
      </Text>
      <View
        style={{
          minWidth: 96,
          borderRadius: 8,
          backgroundColor: colors.bgElevated,
          paddingVertical: 9,
          paddingHorizontal: 12,
          alignItems: "center",
        }}
      >
        <Text selectable style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
          {value}
        </Text>
      </View>
    </Pressable>
  );
}

function SegmentedCue({
  label,
  value,
  labels,
  colors,
  onChange,
}: {
  label: string;
  value: RoundCueSeconds;
  labels: Props["labels"];
  colors: AppColors;
  onChange: (value: RoundCueSeconds) => void;
}) {
  const options: Array<{ value: RoundCueSeconds; label: string }> = [
    { value: 0, label: labels.cueOff },
    { value: 10, label: labels.cue10 },
    { value: 5, label: labels.cue5 },
    { value: 3, label: labels.cue3 },
  ];

  return (
    <View style={{ gap: 8 }}>
      <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700" }}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 8, backgroundColor: colors.bgElevated }}>
        {options.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: 36,
              borderRadius: 7,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: value === option.value ? colors.brandPrimary : "transparent",
            }}
          >
            <Text style={{ color: value === option.value ? colors.white : colors.textMuted, fontSize: 12, fontWeight: "800" }}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function DurationPickerModal({
  visible,
  title,
  value,
  colors,
  labels,
  minSeconds,
  maxSeconds,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  value: number;
  colors: AppColors;
  labels: Props["labels"];
  minSeconds: number;
  maxSeconds: number;
  onCancel: () => void;
  onConfirm: (seconds: number) => void;
}) {
  const minuteOptions = useMemo(() => Array.from({ length: 11 }, (_, index) => index), []);
  const secondOptions = useMemo(() => Array.from({ length: 12 }, (_, index) => index * 5), []);
  const [draftMinutes, setDraftMinutes] = useState(Math.floor(value / 60));
  const [draftSeconds, setDraftSeconds] = useState(Math.round((value % 60) / 5) * 5);

  useEffect(() => {
    if (!visible) return;
    setDraftMinutes(Math.floor(value / 60));
    setDraftSeconds(Math.round((value % 60) / 5) * 5);
  }, [value, visible]);

  const apply = () => {
    const next = Math.min(maxSeconds, Math.max(minSeconds, draftMinutes * 60 + draftSeconds));
    onConfirm(next);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        onPress={onCancel}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.64)",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: 340,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.borderDefault,
            backgroundColor: colors.bgSurface,
            padding: 18,
            gap: 16,
          }}
        >
          <Text selectable style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "900" }}>
            {title}
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <WheelColumn
              values={minuteOptions}
              selected={draftMinutes}
              suffix="m"
              colors={colors}
              onSelect={setDraftMinutes}
            />
            <WheelColumn
              values={secondOptions}
              selected={draftSeconds}
              suffix="s"
              colors={colors}
              onSelect={setDraftSeconds}
            />
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <PressableButton label={labels.cancel} variant="secondary" colors={colors} onPress={onCancel} />
            </View>
            <View style={{ flex: 1 }}>
              <PressableButton label={labels.confirm} variant="primary" colors={colors} onPress={apply} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function WheelColumn({
  values,
  selected,
  suffix,
  colors,
  onSelect,
}: {
  values: number[];
  selected: number;
  suffix: string;
  colors: AppColors;
  onSelect: (value: number) => void;
}) {
  return (
    <ScrollView
      style={{ flex: 1, maxHeight: 170, borderRadius: 8, backgroundColor: colors.bgElevated }}
      contentContainerStyle={{ paddingVertical: 66 }}
      snapToInterval={34}
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
    >
      {values.map((value) => {
        const active = value === selected;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            style={{
              height: 34,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.brandPrimary : "transparent",
            }}
          >
            <Text
              selectable
              style={{
                color: active ? colors.white : colors.textPrimary,
                fontSize: active ? 18 : 15,
                fontWeight: "900",
                fontVariant: ["tabular-nums"],
              }}
            >
              {value.toString().padStart(2, "0")}
              {suffix}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Stepper({
  label,
  value,
  colors,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string | number;
  colors: AppColors;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700", flex: 1 }}>
        {label}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <RoundButton label="-" colors={colors} onPress={onMinus} />
        <Text
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            color: colors.textPrimary,
            fontSize: 18,
            minWidth: 58,
            textAlign: "center",
            fontWeight: "800",
            fontVariant: ["tabular-nums"],
          }}
        >
          {value}
        </Text>
        <RoundButton label="+" colors={colors} onPress={onPlus} />
      </View>
    </View>
  );
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function RoundButton({ label, colors, onPress }: { label: string; colors: AppColors; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.bgElevated,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: "800" }}>{label}</Text>
    </Pressable>
  );
}

function ToggleRow({
  label,
  value,
  colors,
  onValueChange,
}: {
  label: string;
  value: boolean;
  colors: AppColors;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700" }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.bgElevated, true: colors.brandPrimary }}
        thumbColor={colors.white}
      />
    </View>
  );
}
