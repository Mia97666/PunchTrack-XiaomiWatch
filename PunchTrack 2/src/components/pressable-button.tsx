import { Pressable, Text } from "react-native";

import { AppColors } from "@/theme/palette";

type Props = {
  label: string;
  icon?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  colors: AppColors;
  onPress: () => void;
  disabled?: boolean;
};

export function PressableButton({ label, icon, variant = "secondary", colors, onPress, disabled }: Props) {
  const backgroundColor =
    variant === "primary"
      ? colors.brandPrimary
      : variant === "danger"
        ? colors.danger
        : variant === "ghost"
          ? "transparent"
          : colors.bgElevated;
  const textColor = variant === "primary" || variant === "danger" ? colors.white : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: variant === "ghost" ? 44 : 56,
        paddingHorizontal: variant === "ghost" ? 12 : 18,
        borderRadius: variant === "ghost" ? 8 : 8,
        borderWidth: variant === "secondary" ? 1 : 0,
        borderColor: colors.borderDefault,
        backgroundColor,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        opacity: disabled ? 0.55 : pressed ? 0.82 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {icon ? <Text style={{ color: textColor, fontSize: 16, fontWeight: "800" }}>{icon}</Text> : null}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ color: textColor, fontSize: 16, fontWeight: "800" }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
