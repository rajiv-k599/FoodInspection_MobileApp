# Food Inspection

A React Native (Expo + TypeScript) app that lets a user scan a packaged food's
ingredient label and instantly checks it against their own health conditions
and allergies. Backed by the FoodInspection ASP.NET Core 8 API (see the
technical documentation for the full backend contract).

## Stack

- Expo SDK 57, expo-router (file-based routing, typed routes)
- TypeScript
- `@tanstack/react-query` for server state
- `axios` for HTTP, with a JWT bearer interceptor
- `expo-secure-store` for token persistence
- `expo-camera` for label/barcode capture
- `@expo-google-fonts/archivo-black` + `@expo-google-fonts/space-mono` for the
  display and mono type used throughout the UI

## Getting started

```bash
npm install
npx expo start
```

Then open the app in a development build, Android emulator, iOS simulator, or
Expo Go.

## Connecting to the backend API

The API base URL defaults to `https://localhost:7025` (the ASP.NET Core dev
`launchSettings.json` port) and can be overridden with an environment
variable:

```bash
# .env (copy from .env.example)
EXPO_PUBLIC_API_URL=https://localhost:7025
```

**Platform networking notes** — "localhost" means something different on
every target, so the default is adjusted automatically in
[`src/api/config.ts`](src/app/../api/config.ts):

| Target | Reaches the dev machine via |
|---|---|
| Web / iOS simulator | `localhost` works as-is |
| Android emulator | rewritten to `10.0.2.2` automatically |
| Physical device | set `EXPO_PUBLIC_API_URL` to your machine's LAN IP, e.g. `https://192.168.1.20:7025` |

**Dev-certificate note** — the ASP.NET Core dev HTTPS certificate is
self-signed. iOS/Android will refuse the connection until that certificate is
trusted on the device/emulator (or the API is run over plain `http://` for
local development). Trust the cert via `dotnet dev-certs https --trust` on
Windows, or install it manually on the device/emulator; there's no
certificate-pinning bypass baked into the app.

## Project structure

```
src/
  api/            axios client, JWT handling, per-resource API modules, DTO types
  auth/            AuthContext — login/register/logout, token persistence
  profile/         ActiveProfileContext — which health profile scans run against
  scan/            transient in-memory handoff from the camera screen to the scan-result flow
  components/      shared UI primitives (Button, TextField, Badge, ChipSelect, themed text/view)
  constants/       design tokens (color, spacing, radius, font families)
  utils/           risk/verdict → color mapping, date formatting
  app/             expo-router routes (see below)
```

### Routes

| Route | Screen |
|---|---|
| `(auth)/onboarding`, `login`, `signup` | Pre-auth flow |
| `(tabs)/index` | Scan — camera viewfinder, barcode detection, flash, profile switcher |
| `(tabs)/history` | Scan history list (+ empty state) |
| `(tabs)/profile` | Health profiles — conditions, allergens, set default, delete |
| `scanning` | In-flight scan progress screen |
| `no-label-detected` | Shown when the API can't find an ingredients list |
| `result/[scanId]` | Verdict, safety score, flagged ingredients, alternatives |
| `profile/add` | Create a new health profile |
| `profile/[profileId]/add-condition` | Add a condition to a profile |
| `profile/[profileId]/add-allergen` | Add an allergen to a profile |
| `profile/[profileId]/delete` | Delete confirmation (or blocked-if-default notice) |

## Known simplifications

- The documented `POST /api/scans` contract always requires `base64Image`, so
  barcode detection augments the captured photo with a `barcode` field rather
  than replacing the photo entirely.
- There's no discrete "add single condition/allergen" endpoint — the API
  replaces a profile's whole `conditions`/`allergens` arrays on `PUT`, so the
  add-condition/add-allergen screens merge the new entry into the existing
  arrays client-side before saving.
- The API doesn't document a password-reset or refresh-token endpoint, so
  neither is wired up in the client.
