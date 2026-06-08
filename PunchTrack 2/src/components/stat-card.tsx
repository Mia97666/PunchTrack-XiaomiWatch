import { Text, View } from "react-native";

import { AppColors } from "@/theme/palette";

type Props = {
  label: string;
  value: string | number;
  accent?: boolean;
  colors: AppColors;
};

export function StatCard({ label, value, accent, colors }: Props) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: "47%",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: accent ? colors.brandPrimary : colors.borderDefault,
        backgroundColor: colors.bgSurface,
        padding: 14,
        gap: 6,
      }}
    >
      <Text selectable style={{ color: colors.textMuted, fontSize: 11, fontWeight: "800" }}>
        {label.toUpperCase()}
      </Text>
      <Text
        selectable
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          color: colors.textPrimary,
          fontSize: 29,
          fontWeight: "800",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
    </View>
  );
}
