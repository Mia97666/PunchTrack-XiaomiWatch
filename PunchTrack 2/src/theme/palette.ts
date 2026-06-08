import type { ThemeMode } from "@/types/training";

export const palette = {
  dark: {
    bgPrimary: "#0D0D14",
    bgSurface: "#181824",
    bgElevated: "#222236",
    borderDefault: "#2A2A40",
    borderActive: "rgba(255,77,45,0.28)",
    textPrimary: "#F0F0F5",
    textSecondary: "#A0A0B5",
    textMuted: "#606078",
    brandPrimary: "#FF4D2D",
    brandHover: "#E63E1F",
    brandGlow: "rgba(255,77,45,0.35)",
    energy: "#FF9100",
    success: "#00E676",
    info: "#448AFF",
    warning: "#FFD600",
    danger: "#FF1744",
    punchLow: "#00E676",
    punchMid: "#FF9100",
    punchHigh: "#FF4D2D",
    punchMax: "#FF1744",
    punchJab: "#448AFF",
    punchCross: "#FF4D2D",
    punchHook: "#FF9100",
    punchUppercut: "#AA00FF",
    white: "#FFFFFF",
  },
  light: {
    bgPrimary: "#F5F5F7",
    bgSurface: "#FFFFFF",
    bgElevated: "#FAFAFA",
    borderDefault: "#E0E0E8",
    borderActive: "rgba(255,77,45,0.22)",
    textPrimary: "#1A1A2E",
    textSecondary: "#6B6B7B",
    textMuted: "#9E9EAD",
    brandPrimary: "#FF4D2D",
    brandHover: "#E63E1F",
    brandGlow: "rgba(255,77,45,0.20)",
    energy: "#FF9100",
    success: "#00B85C",
    info: "#2F6FEA",
    warning: "#B88900",
    danger: "#D91E42",
    punchLow: "#00B85C",
    punchMid: "#FF9100",
    punchHigh: "#FF4D2D",
    punchMax: "#D91E42",
    punchJab: "#2F6FEA",
    punchCross: "#FF4D2D",
    punchHook: "#D87800",
    punchUppercut: "#8A12D6",
    white: "#FFFFFF",
  },
} as const;

export type AppColors = (typeof palette)[ThemeMode];

export function getSpeedColor(speed: number, colors: AppColors) {
  if (speed <= 2) return colors.punchLow;
  if (speed <= 4) return colors.punchMid;
  if (speed <= 6) return colors.punchHigh;
  return colors.punchMax;
}
