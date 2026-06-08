import { View, Text, type DimensionValue } from "react-native";

import { AppColors } from "@/theme/palette";

type Props = {
  speed: number;
  labels: string[];
  colors: AppColors;
};

export function ZoneBar({ speed, labels, colors }: Props) {
  const left = `${Math.min((speed / 10) * 100, 100)}%` as DimensionValue;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {labels.map((label) => (
          <Text key={label} selectable style={{ color: colors.textMuted, fontSize: 11, fontWeight: "700" }}>
            {label}
          </Text>
        ))}
      </View>
      <View
        style={{
          height: 12,
          borderRadius: 999,
          overflow: "hidden",
          flexDirection: "row",
          backgroundColor: colors.bgElevated,
        }}
      >
        <View style={{ flex: 25, backgroundColor: colors.punchLow }} />
        <View style={{ flex: 30, backgroundColor: colors.punchMid }} />
        <View style={{ flex: 25, backgroundColor: colors.punchHigh }} />
        <View style={{ flex: 20, backgroundColor: colors.punchMax }} />
      </View>
      <View style={{ position: "absolute", left, bottom: -2, width: 4, height: 20, borderRadius: 2, backgroundColor: colors.white }} />
    </View>
  );
}
