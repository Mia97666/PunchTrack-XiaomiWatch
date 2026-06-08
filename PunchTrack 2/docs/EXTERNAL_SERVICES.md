# External Services

## Supabase

The app is ready for Supabase through:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `supabase/migrations/20260604140000_create_training_sessions.sql`
- `supabase/migrations/20260605093000_add_training_mode.sql`

If a Supabase access token is available, create/link a project, run the migration, then add the URL and anon key to EAS/GitHub secrets.

## Sentry

Runtime monitoring is enabled when `EXPO_PUBLIC_SENTRY_DSN` is present. For source-map upload, add these GitHub/EAS secrets:

- `SENTRY_AUTH_TOKEN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

If the token cannot read project keys through the Sentry API, copy the DSN from Project Settings -> Client Keys (DSN) and store it as `EXPO_PUBLIC_SENTRY_DSN`.

## GitHub Actions

The repository includes:

- `.github/workflows/ci.yml`
- `.github/workflows/eas-build.yml`

Required secrets for automatic EAS builds:

- `EXPO_TOKEN`
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_SENTRY_DSN`

## Store Uploads

Production store submission additionally needs:

- `APPLE_ID`
- `APPLE_TEAM_ID`
- `ASC_APP_ID`
- `GOOGLE_SERVICE_ACCOUNT_KEY_PATH`

Android can be built and tested first with APK/internal builds. TestFlight/App Store Connect requires Apple Developer Program membership and can be added later.
