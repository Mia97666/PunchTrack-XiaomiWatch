import Svg, { Polyline, Line } from "react-native-svg";
import { View } from "react-native";

import { AppColors } from "@/theme/palette";

type Props = {
  values: number[];
  colors: AppColors;
};

export function Waveform({ values, colors }: Props) {
  const width = 320;
  const height = 48;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y = height - Math.min(value / 45, 1) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View
      style={{
        height,
        borderRadius: 8,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: colors.borderDefault,
        backgroundColor: colors.bgElevated,
      }}
    >
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[10, 20, 30, 40].map((line) => (
          <Line
            key={line}
            x1="0"
            x2={width}
            y1={height - (line / 45) * height}
            y2={height - (line / 45) * height}
            stroke={colors.borderDefault}
            strokeWidth="0.7"
          />
        ))}
        <Polyline points={points} fill="none" stroke={colors.brandPrimary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}
