# PunchTrack

PunchTrack is an Expo mobile app for boxing-speed training. It uses the phone accelerometer and gyroscope to detect punches, calculate real-time punches per second and PPM, keep round/rest timers, store local training history, and optionally sync sessions to Supabase.

## Features

- 100Hz motion sampling target with accelerometer + gyroscope.
- State-machine punch detection with smoothing, peak filtering, cooldown, adaptive sensitivity, punch type classification, power index, and quality score.
- Speed mode for fast counting and type mode for punch classification.
- Training rounds, rest countdown, pause/resume, haptic feedback, fallback punch simulation.
- Dark/light themes and Simplified Chinese/English UI.
- SQLite local history with optional Supabase sync.
- Runtime Sentry SDK initialization through `EXPO_PUBLIC_SENTRY_DSN`.
- EAS build profiles for development, test, and production.

## Local Development

```sh
npm install
npm run start
```

Use Expo Go first. Development builds are only needed for store-like validation or native credential testing.

## Environment Files

Copy one of the example files and fill service values locally:

```sh
cp .env.development.example .env.development
cp .env.test.example .env.test
cp .env.production.example .env.production
```

Do not commit real tokens or service keys. `账密/` and `.env.*` are ignored.

## Builds

```sh
npx eas-cli@20.0.0 build --profile preview --platform android
npx eas-cli@20.0.0 build --profile production --platform android
```

Android APK builds can be installed locally for testing. TestFlight/App Store Connect requires Apple Developer Program membership, so iOS distribution can be enabled later.
