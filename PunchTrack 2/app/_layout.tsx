import { Stack } from "expo-router/stack";
import * as Sentry from "@sentry/react-native";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
    tracesSampleRate: process.env.EXPO_PUBLIC_APP_ENV === "production" ? 0.2 : 1,
  });
}

function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#0D0D14" },
      }}
    />
  );
}

export default Sentry.wrap(RootLayout);
