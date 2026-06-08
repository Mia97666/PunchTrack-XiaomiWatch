import Svg, { Circle } from "react-native-svg";
import { Text, View } from "react-native";

import { AppColors, getSpeedColor } from "@/theme/palette";

type Props = {
  speed: number;
  colors: AppColors;
  unit: string;
  label: string;
};

const size = 188;
const strokeWidth = 10;
const radius = (size - strokeWidth) / 2;
const circumference = 2 * Math.PI * radius;

export function SpeedGauge({ speed, colors, unit, label }: Props) {
  const ratio = Math.min(speed / 10, 1);
  const strokeDashoffset = circumference * (1 - ratio);
  const speedColor = getSpeedColor(speed, colors);

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.bgElevated}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={speedColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
        />
      </Svg>
      <Text
        selectable
        style={{
          color: speedColor,
          fontSize: 52,
          fontWeight: "800",
          fontVariant: ["tabular-nums"],
          lineHeight: 58,
        }}
      >
        {speed.toFixed(0)}
      </Text>
      <Text selectable style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "700" }}>
        {unit}
      </Text>
      <Text selectable style={{ color: colors.textMuted, fontSize: 11, fontWeight: "700", marginTop: 8 }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}
