import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { type HistorySortMode, summarizeTrainingHistory } from "@/history/history-summary";
import { AppColors } from "@/theme/palette";
import type { PunchType, TrainingSession } from "@/types/training";

export type HistoryListLabels = {
    title: string;
    empty: string;
    trainingDays: string;
    totalPunches: string;
    totalSessions: string;
    bestCombo: string;
    maxSpeed: string;
    modeSpeed: string;
    modeType: string;
    sortPunches: string;
    sortDate: string;
    sortCombo: string;
    sessions: string;
    rounds: string;
    perRound: string;
    typeDistribution: string;
    jab: string;
    cross: string;
    hook: string;
    uppercut: string;
    unknown: string;
    clear: string;
};

type Props = {
  sessions: TrainingSession[];
  colors: AppColors;
  labels: HistoryListLabels;
  variant?: "recent" | "detail";
  onClear?: () => void;
};

export function HistoryList({ sessions, colors, labels, variant = "detail", onClear }: Props) {
  const [sortMode, setSortMode] = useState<HistorySortMode>("punches");
  const [expandedDate, setExpandedDate] = useState<string | undefined>();
  const summary = useMemo(() => summarizeTrainingHistory(sessions, sortMode), [sessions, sortMode]);
  const recentSessions = useMemo(
    () =>
      [...sessions]
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
        .slice(0, 5),
    [sessions],
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text selectable style={{ color: colors.textPrimary, fontSize: 17, fontWeight: "800" }}>
          {labels.title}
        </Text>
        {sessions.length > 0 && onClear ? (
          <Pressable onPress={onClear} hitSlop={10}>
            <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: "700" }}>{labels.clear}</Text>
          </Pressable>
        ) : null}
      </View>

      {sessions.length === 0 ? (
        <View
          style={{
            minHeight: 88,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.borderDefault,
            backgroundColor: colors.bgSurface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text selectable style={{ color: colors.textMuted, fontSize: 14, fontWeight: "600" }}>
            {labels.empty}
          </Text>
        </View>
      ) : variant === "recent" ? (
        recentSessions.map((session) => <SessionSummaryCard key={session.id} session={session} colors={colors} labels={labels} />)
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <SummaryCell label={labels.trainingDays} value={summary.totals.trainingDays} colors={colors} />
            <SummaryCell label={labels.totalPunches} value={summary.totals.totalPunches} colors={colors} />
            <SummaryCell label={labels.totalSessions} value={summary.totals.totalSessions} colors={colors} />
          </View>

          <View
            style={{
              flexDirection: "row",
              gap: 4,
              padding: 4,
              borderRadius: 8,
              backgroundColor: colors.bgElevated,
            }}
          >
            <SortTab label={labels.sortPunches} active={sortMode === "punches"} colors={colors} onPress={() => setSortMode("punches")} />
            <SortTab label={labels.sortDate} active={sortMode === "date"} colors={colors} onPress={() => setSortMode("date")} />
            <SortTab label={labels.sortCombo} active={sortMode === "combo"} colors={colors} onPress={() => setSortMode("combo")} />
          </View>

          {summary.days.slice(0, 30).map((day, index) => (
            <Pressable
              key={day.dateKey}
              onPress={() => setExpandedDate(expandedDate === day.dateKey ? undefined : day.dateKey)}
              style={{
                borderRadius: 8,
                borderWidth: 1,
                borderColor: index === 0 && sortMode !== "date" ? colors.brandPrimary : colors.borderDefault,
                backgroundColor: colors.bgSurface,
                padding: 14,
                gap: 12,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "800" }}>
                    {formatDayDate(day.dateKey)}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: "800" }}>
                    #{index + 1} · {day.sessionCount} {labels.sessions}
                  </Text>
                </View>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 18,
                    fontWeight: "900",
                    transform: [{ rotate: expandedDate === day.dateKey ? "180deg" : "0deg" }],
                  }}
                >
                  ▼
                </Text>
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <DayMetric label={labels.totalPunches} value={day.totalPunches} colors={colors} highlight="primary" />
                <DayMetric label={labels.maxSpeed} value={day.maxSpeed.toFixed(1)} colors={colors} highlight="success" />
                <DayMetric label={labels.bestCombo} value={day.bestCombo} colors={colors} highlight="energy" />
              </View>

              {expandedDate === day.dateKey ? (
                <View style={{ gap: 8 }}>
                  {day.sessions.map((session) => (
                    <SessionDetail key={session.id} session={session} colors={colors} labels={labels} />
                  ))}
                </View>
              ) : null}
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

function SessionSummaryCard({
  session,
  colors,
  labels,
}: {
  session: TrainingSession;
  colors: AppColors;
  labels: HistoryListLabels;
}) {
  return (
    <View
      style={{
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.borderDefault,
        backgroundColor: colors.bgSurface,
        padding: 14,
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text selectable style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "800" }}>
          {formatSessionTime(session.startedAt)}
        </Text>
        <Text selectable style={{ color: colors.textMuted, fontSize: 12, fontWeight: "700" }}>
          {session.trainingMode === "speed" ? labels.modeSpeed : labels.modeType} · {session.rounds} {labels.rounds}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", gap: 4 }}>
        <Text selectable style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
          {session.totalPunches}
        </Text>
        <Text selectable style={{ color: colors.success, fontSize: 12, fontWeight: "800" }}>
          {labels.maxSpeed} {session.maxSpeed.toFixed(1)}
        </Text>
      </View>
    </View>
  );
}

function SessionDetail({
  session,
  colors,
  labels,
}: {
  session: TrainingSession;
  colors: AppColors;
  labels: HistoryListLabels;
}) {
  return (
    <View
      style={{
        borderRadius: 8,
        backgroundColor: colors.bgElevated,
        padding: 12,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        <Text selectable style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "900" }}>
          {formatSessionTime(session.startedAt)}
        </Text>
        <Text selectable style={{ color: colors.textMuted, fontSize: 12, fontWeight: "800" }}>
          {session.rounds} {labels.rounds}
        </Text>
      </View>
      <Text selectable style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "700" }}>
        {labels.perRound}: {session.roundPunches.join(" / ")}
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <CompactMetric label={labels.totalPunches} value={session.totalPunches} colors={colors} />
        <CompactMetric label={labels.maxSpeed} value={session.maxSpeed.toFixed(1)} colors={colors} />
        <CompactMetric label={labels.bestCombo} value={session.bestCombo} colors={colors} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {punchTypeOrder.map((type) => {
          const count = session.punchTypeCounts[type];
          if (count <= 0) return null;
          return (
            <View
              key={type}
              style={{
                borderRadius: 999,
                borderWidth: 1,
                borderColor: colors.borderDefault,
                paddingHorizontal: 8,
                paddingVertical: 4,
              }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: "800" }}>
                {labels[type]} {count}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const punchTypeOrder: PunchType[] = ["jab", "cross", "hook", "uppercut", "unknown"];

function CompactMetric({
  label,
  value,
  colors,
}: {
  label: string;
  value: string | number;
  colors: AppColors;
}) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text selectable style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "800" }}>{label}</Text>
    </View>
  );
}

function SummaryCell({ label, value, colors }: { label: string; value: number; colors: AppColors }) {
  return (
    <View
      style={{
        flex: 1,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.borderDefault,
        backgroundColor: colors.bgSurface,
        paddingVertical: 10,
        paddingHorizontal: 6,
        alignItems: "center",
        gap: 3,
      }}
    >
      <Text selectable style={{ color: colors.textPrimary, fontSize: 20, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "800", textAlign: "center" }}>{label}</Text>
    </View>
  );
}

function SortTab({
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
        paddingHorizontal: 6,
      }}
    >
      <Text style={{ color: active ? "#FFFFFF" : colors.textMuted, fontSize: 12, fontWeight: "800", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function DayMetric({
  label,
  value,
  colors,
  highlight,
}: {
  label: string;
  value: string | number;
  colors: AppColors;
  highlight: "primary" | "success" | "energy";
}) {
  const color = highlight === "primary" ? colors.brandPrimary : highlight === "success" ? colors.success : colors.energy;
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 3 }}>
      <Text selectable style={{ color, fontSize: 20, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "800", textAlign: "center" }}>{label}</Text>
    </View>
  );
}

function formatDayDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${year}/${month}/${day}`;
}

function formatSessionTime(value: string) {
  const date = new Date(value);
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}
