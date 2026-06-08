import type { ExpoConfig, ConfigContext } from "expo/config";

const appEnv = process.env.APP_ENV ?? process.env.EXPO_PUBLIC_APP_ENV ?? "development";
const isProduction = appEnv === "production";
const envLabel = appEnv === "test" ? "Test" : appEnv === "development" ? "Dev" : "";
const idSuffix = isProduction ? "" : `.${appEnv}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isProduction ? "PunchTrack" : `PunchTrack ${envLabel}`,
  slug: "punchtrack",
  scheme: "punchtrack",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    bundleIdentifier: `com.punchtrack.app${idSuffix}`,
    infoPlist: {
      NSMotionUsageDescription:
        "PunchTrack uses motion sensors to detect punches and calculate boxing speed.",
    },
  },
  android: {
    package: `com.punchtrack.app${idSuffix}`,
    adaptiveIcon: {
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundColor: "#0D0D14",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    permissions: ["VIBRATE"],
  },
  web: {
    favicon: "./assets/favicon.png",
    bundler: "metro",
  },
  plugins: ["expo-router", "expo-secure-store", "expo-audio", "expo-asset", "expo-image"],
  extra: {
    appEnv,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? "",
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? "6c6cdfb2-da89-451b-aee3-6117c261c5cd",
    },
  },
});
