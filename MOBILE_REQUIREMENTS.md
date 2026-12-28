# Food Inspection App - Mobile App Requirements (React Native / Expo)

Audience: a developer or Claude Code building the mobile client. The backend (.NET 8 API) already defines the contract; this file says what the app must do and how it talks to the API.

Items marked **CONFIRM** are assumptions the owner should check before building.

---

## 1. Purpose

Users photograph a product's ingredient label. The app reads the ingredient text on the phone, sends it (with the photo) to the API, and shows a Safe / Caution / Unsafe verdict based on the user's health profile (conditions, allergies).

## 2. Tech stack

| Concern | Choice |
| --- | --- |
| Framework | React Native with Expo, TypeScript (strict) |
| Build type | **Expo development build** (EAS). Expo Go cannot run ML Kit (native module). |
| Navigation | Expo Router or React Navigation (pick one, stay consistent) |
| Server state | TanStack Query |
| Client state | Zustand (auth session, selected profile) |
| Forms | React Hook Form + Zod |
| HTTP | Axios or fetch wrapper with an auth interceptor |
| Secure storage | `expo-secure-store` for tokens |
| Camera | `expo-camera` (photo + barcode scanning) |
| On-device OCR | Google ML Kit text recognition (e.g. `@react-native-ml-kit/text-recognition`) |
| Image processing | `expo-image-manipulator` (resize/compress) |
| Tests | Jest + React Native Testing Library; optional Maestro for end-to-end |

**CONFIRM:** iOS and Android both, or Android first.

## 3. Configuration

- `API_BASE_URL` per environment (dev / staging / prod) via `app.config.ts` and `EXPO_PUBLIC_` env vars.
- No secrets in the app. The Anthropic, USDA and Azure keys live only on the server.
- Production builds must use HTTPS only.

## 4. Screens and navigation

```
Auth stack:   Welcome -> Register / Login
Main tabs:    Scan | History | Profiles | Settings
Scan flow:    Scan (camera) -> Review text -> Analyzing -> Result
History:      History list -> Scan detail
Profiles:     Profile list -> Profile editor
```

### 4.1 Register / Login
- Fields: email, password (and optional full name on register).
- Password rule shown live: min 8 characters, 1 uppercase, 1 digit.
- 409 on register: "This email is already registered."
- 401 on login: "Email or password is incorrect."
- On success: store tokens securely, load profiles, go to Scan.

### 4.2 Scan (camera)
- Camera permission request with a clear reason; if denied, show a screen with a button to open system settings.
- Live preview with a framing guide ("Fit the ingredient list in the box").
- Capture button, flash toggle, and a switch to **Barcode mode** (optional barcode is sent with the scan).
- Shows which health profile will be used, with a quick switch (defaults to the user's default profile).
- Pick from gallery as an alternative to the camera.

### 4.3 Review text (before sending)
After capture, run on-device checks (section 6), then show the extracted ingredient text in an editable box with the photo thumbnail.
- User can fix OCR mistakes, retake, or continue.
- If edited, the edited text is what gets sent as `ocrText`.

**CONFIRM:** whether editing is allowed. Backend cross-checks `ocrText` against the photo, so heavy edits that change the ingredients will be flagged and replaced by the server's reading. Recommended: allow typo fixes, and show a notice if the server later reports `ocrMismatch`.

### 4.4 Analyzing
- Full-screen progress with cancel. Timeout at 60 s with a retry option.

### 4.5 Result
- Large verdict badge: Safe (green), Caution (amber), Unsafe (red). Never rely on colour alone: also show an icon and the word.
- Safety score (0-100), product name (if known), verdict reason.
- **Flagged ingredients** list: ingredient, risk level (Low / Moderate / High / Avoid), reason, which condition triggered it.
- **Alternatives** list: product name, brand, Nutri-Score, reason.
- Small info row: "Found in database", "AI analysis used" (from `foundInDatabase`, `claudeUsed`).
- If `ocrMismatch` is true: banner "We read the label differently from your phone. Results use our reading. Check the ingredient list on the pack."
- Always-visible disclaimer: "Guidance only. Not medical advice. Check the label and ask a health professional if unsure."
- Actions: Save (already saved by server), Scan another, Share.

### 4.6 History
- Paginated list (infinite scroll, page size 20): product name, verdict badge, score, date.
- Pull to refresh. Empty state with a button to scan.
- Tap opens Scan detail (`GET /api/scans/{id}`): full flagged ingredients, profile used, verdict.

### 4.7 Profiles
- List of profiles; default marked. Swipe or menu: edit, delete, set as default.
- Cannot delete the default profile (API returns 409): disable the option and explain.
- Editor: profile name, default toggle, conditions (type + severity), allergens (name + reaction severity + notes).
- Condition types and allergy severities come from backend enums. **CONFIRM:** the full enum value lists, or ask the backend to expose them (`GET /api/meta/enums`); until then keep them in one constants file.
- Offer a "Add profile for someone else" wording (e.g. child, parent).

### 4.8 Settings
- Account (email, name), logout, delete-account (**CONFIRM:** backend endpoint does not exist yet), app version, privacy policy, terms, medical disclaimer, language.

## 5. API contract

Base path `/api`. JSON. JWT sent as `Authorization: Bearer <accessToken>`.

| Method | Route | Auth | Used by |
| --- | --- | --- | --- |
| POST | `/auth/register` | no | Register |
| POST | `/auth/login` | no | Login |
| GET | `/healthprofiles` | yes | Profiles, Scan |
| POST | `/healthprofiles` | yes | Profile editor |
| PUT | `/healthprofiles/{id}` | yes | Profile editor |
| DELETE | `/healthprofiles/{id}` | yes | Profiles |
| POST | `/healthprofiles/{id}/set-default` | yes | Profiles |
| POST | `/scans` | yes | Scan |
| GET | `/scans/history?page=&pageSize=` | yes | History |
| GET | `/scans/{id}` | yes | Scan detail |

### 5.1 Auth response (register 201, login 200)
```json
{ "accessToken": "...", "refreshToken": "...", "userId": "guid", "email": "...", "fullName": "..." }
```

### 5.2 Scan request: `POST /api/scans`
```json
{
  "profileId": "guid",
  "ocrText": "Ingredients: sugar, wheat flour ...",
  "base64Image": "<base64 jpeg, no data: prefix>",
  "barcode": "3017620422003"
}
```
- `profileId` required. `ocrText` and `base64Image` are each optional but **at least one must be sent**.
- **Send both whenever possible.** The server uses `ocrText` and cross-checks it against the photo with Tesseract.
- Only send `ocrText` when ML Kit actually found an ingredient section (section 6). Otherwise send the image only.
- `barcode` optional.
- Image must be under 10 MB after base64: resize and compress (section 6.3).

### 5.3 Scan response
```json
{
  "scanId": "guid",
  "overallVerdict": "Safe | Caution | Unsafe",
  "safetyScore": 65,
  "verdictReason": "...",
  "productName": "...",
  "flaggedIngredients": [
    { "ingredientName": "...", "riskLevel": "Low|Moderate|High|Avoid", "reason": "...", "conditionTriggered": "..." }
  ],
  "alternatives": [
    { "productName": "...", "brand": "...", "nutriScore": "A", "reason": "..." }
  ],
  "foundInDatabase": true,
  "claudeUsed": false,
  "tokensUsed": 0,
  "ocrMismatch": false,
  "ingredientsSource": "MlKit | Tesseract | AzureCognitiveServices"
}
```
`ocrMismatch` and `ingredientsSource` are added by the OCR change on the backend (tasks/01-ocr-flow.md). Treat both as optional in the TypeScript types until that ships.

### 5.4 Error handling

| Status | Meaning | App behaviour |
| --- | --- | --- |
| 401 | Bad credentials, expired token, or resource belongs to another user | See 5.5 |
| 404 | Not found | "This item no longer exists." Refresh the list |
| 409 | Duplicate email, or deleting the default profile | Show the specific message |
| 422 | Validation error, or **no ingredient list found** | Map field errors to form fields. On scan: "We couldn't find an ingredient list. Retake the photo." |
| 5xx | Server problem | "Something went wrong. Try again." with retry |
| network | Offline or timeout | Offline banner, keep the captured photo, retry button |

422 body contains a field-level error dictionary; show messages next to the matching form field.

### 5.5 Token handling (important)
- Store `accessToken` and `refreshToken` in `expo-secure-store`, never AsyncStorage.
- **The API documentation lists no refresh endpoint**, although it returns a `refreshToken`. Until one exists, an expired access token means: clear the session and go to Login. **CONFIRM** with the backend owner whether `POST /api/auth/refresh` will be added; if so, implement silent refresh with a single in-flight refresh promise.
- A 401 is also returned for "resource belongs to another user". To avoid logging users out wrongly, decode the access token's `exp` on the client: if the token is expired, treat 401 as session expiry; if it is still valid, treat 401 as a permission error and show a message. (Better: ask the backend to return 403 for ownership.)
- Logout clears secure storage and the query cache.

## 6. On-device OCR and image handling

### 6.1 Flow
1. User captures a photo.
2. Run **image quality checks** (6.2). If poor, ask to retake. Nothing is sent.
3. Run **ML Kit text recognition** on the photo.
4. Run the **ingredient-section finder** (6.4) on the text.
   - Found: show it in the Review screen; send as `ocrText`.
   - Not found: tell the user and offer retake; if they continue anyway, send the image only (the server runs its own OCR).
5. Compress the photo (6.3) and send both.

### 6.2 Quality checks (before any network call)
- Blur: reject if the recognised text is very short or if a Laplacian-variance style check is below a threshold (tune on real labels).
- No text found at all: "No text detected. Move closer and make sure the label is lit."
- Keep checks fast (under 1 s).

### 6.3 Compression
- Resize so the longest side is about 1600 px, JPEG quality about 0.7. Target under 1.5 MB.
- Send raw base64 with no `data:image/...;base64,` prefix.
- Do not upload a photo that failed the quality check.

### 6.4 Ingredient-section finder (mirror of the backend logic)
Use the same three strategies as the server so both sides agree:
1. Text after `Ingredients:` up to a terminator line (Contains, May contain, Allergen, Nutrition, Storage, Best before, Use by, Manufactured, Directions, Net wt, Warning, Made in, Product of).
2. A line that starts with "Ingredients" (colon optional), joined with following lines until a blank line or terminator.
3. A block with a high comma density (at least 4 commas, about 15 percent of words), ignoring number-heavy nutrition table lines.

Join hyphenated line breaks (`glu-\ncose` becomes `glucose`) and collapse whitespace. Cap length at 5000 characters.
Put this in one pure function with unit tests so it can be tested without the camera.

## 7. State, caching, offline

- Profiles and history cached with TanStack Query; invalidate after profile create / update / delete / set-default and after each scan.
- Selected profile persisted (non-sensitive) in AsyncStorage.
- History readable offline from cache; scanning requires network. Show a clear offline state.
- Never cache the access token outside secure storage.

## 8. Non-functional requirements

- **Performance:** cold start under 3 s on a mid-range phone; camera preview opens under 1 s; OCR step under 2 s; result screen renders without layout jumps.
- **Privacy:** photos are sent only on explicit scan. Do not log ingredient text, health data or tokens. No analytics on health content. Explain data use on first launch.
- **Security:** HTTPS only; no secrets in the bundle; sign out wipes the session.
- **Accessibility:** screen-reader labels on all controls, verdict announced as text ("Unsafe, score 20"), 4.5:1 contrast, dynamic font sizes, touch targets at least 44 pt, never colour-only meaning.
- **Localisation:** all strings in a translation file from day one (English first). **CONFIRM:** whether Nepali is needed.
- **Dark mode:** supported.
- **Errors:** no raw error text from the server shown to users; log with a crash reporter (e.g. Sentry) with PII scrubbed.
- **Safety wording:** the app gives guidance, not medical advice. The disclaimer is shown on every result.

## 9. Folder structure (suggested)

```
src/
  app/ or screens/        # routes / screens
  components/             # shared UI (VerdictBadge, IngredientRow, ...)
  features/
    auth/                 # api, hooks, store, screens
    profiles/
    scan/                 # camera, ocr, ingredientSection.ts, api
    history/
  api/                    # http client, interceptors, types
  lib/                    # secureStorage, image, errors, i18n
  theme/
  constants/              # enums mirrored from the backend
__tests__/
```

## 10. Build phases (check off as you go)

### Phase M0: Project setup
- [ ] Expo + TypeScript strict project, lint, formatter, path aliases
- [ ] EAS development build for iOS/Android
- [ ] Environment config, API client with base URL
- [ ] Theme (light/dark), i18n scaffold, navigation skeleton

### Phase M1: Authentication
- [ ] Register and login screens with validation
- [ ] Secure token storage, auth store, auto-login on launch
- [ ] 401 handling per 5.5, logout

### Phase M2: Health profiles
- [ ] Profile list, editor, delete (409 handling), set default
- [ ] Constants for condition types and allergy severities

### Phase M3: Camera and OCR
- [ ] Camera permission flow and capture screen, gallery picker
- [ ] Quality checks, compression
- [ ] ML Kit text recognition
- [ ] Ingredient-section finder with unit tests
- [ ] Review screen with editable text

### Phase M4: Scan and result
- [ ] Scan API call (ocrText + image + optional barcode)
- [ ] Analyzing screen, timeout and cancel
- [ ] Result screen with verdict, flagged ingredients, alternatives, disclaimer
- [ ] 422 "retake photo" flow, `ocrMismatch` banner
- [ ] Barcode mode

### Phase M5: History
- [ ] Paginated history list with pull to refresh
- [ ] Scan detail screen

### Phase M6: Polish and release
- [ ] Accessibility pass, dark mode pass
- [ ] Offline states and error screens
- [ ] Crash reporting, privacy policy and terms links
- [ ] Unit tests (finder, API client, stores) and one end-to-end flow
- [ ] Store listings, app icons, splash, EAS production build

## 11. Acceptance criteria (summary)

- A new user can register, create a profile with a condition and allergen, scan a label, and see a verdict.
- With no network, history still opens from cache and scanning shows a clear offline message.
- A blurry photo is rejected on the device without calling the API.
- A label with no ingredient list leads to a "retake" message, not a crash.
- Sending `ocrText` plus the image works; sending the image alone also works.
- Logging out removes all tokens from the device.
- The disclaimer is visible on every result.
- The app never crashes on a malformed or partial API response.

## 12. Open questions for the owner

1. iOS, Android, or both for the first release?
2. Can users edit the extracted ingredient text before sending?
3. Will the backend add `POST /api/auth/refresh`, and return 403 (not 401) for ownership errors?
4. Is a delete-account endpoint planned (app stores require account deletion when sign-up exists)?
5. Which languages are needed (English only, or Nepali too)?
6. Should the app expose the enum lists via an API instead of hard-coding them?
