# Food Inspection API (for the React Native app)

Written from the current source (2026-10-25). Notes marked **Known issue** describe behavior that is currently broken or unfinished in the backend.

## Basics

- **Base URL (dev):** `http://localhost:5006` (also `https://localhost:7025`). On an Android emulator use `http://10.0.2.2:5006`. On a physical phone use your PC's LAN IP.
- **Content type:** `application/json`. JSON property names are **camelCase**.
- **Auth:** every endpoint except register and login needs the header `Authorization: Bearer <accessToken>`. Tokens expire after 24 hours (`Jwt:ExpiryHours`). There is no refresh endpoint yet; the `refreshToken` is returned but not usable.
- **Enums are strings**, for example `"Safe"` and `"Diabetes"`.
- **CORS:** open to any origin.
- **Swagger:** `/swagger`.

## Error format

Errors from the app's own exceptions look like this:

```json
{ "status": 422, "title": "Validation failed.", "errors": { "Image": ["No ingredient list detected. Please retake the photo."] } }
```

`errors` is `null` for non-422 errors.

| Status | Meaning |
|---|---|
| 401 | Missing or invalid token, wrong login, or the resource belongs to another user |
| 404 | Not found |
| 409 | Conflict (duplicate email, deleting the default profile) |
| 422 | Validation failed, or no ingredient list found |
| 500 | Unexpected error |

Missing or invalid JWT returns a bare 401 with no body (from the auth middleware).

**Known issue:** a malformed JSON body returns ASP.NET's default 400 ProblemDetails, not the shape above.

---

## Auth

### POST `/api/auth/register`  (no token)

Request:
```json
{ "email": "a@b.com", "password": "Passw0rdX1", "fullName": "Asha" }
```
- `password`: at least 8 characters, one uppercase letter, one digit.
- `fullName`: optional.

Response `201`:
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "base64...",
  "userId": "guid",
  "email": "a@b.com",
  "fullName": "Asha"
}
```
Also creates a default profile named "My Profile". Errors: `409` email already registered, `422` validation.

**Known issue:** the duplicate check is case-sensitive, so registering `A@b.com` after `a@b.com` can return 500.

### POST `/api/auth/login`  (no token)

Request: `{ "email": "a@b.com", "password": "Passw0rdX1" }`
Response `200`: same shape as register. Errors: `401` bad credentials or disabled account, `422` validation.

---

## Health profiles  (token required)

Types used below:

```ts
type HealthProfile = {
  id: string;
  profileName: string;
  isDefault: boolean;
  conditions: { id: string; conditionType: ConditionType; severity: string | null }[];
  allergens: { id: string; allergenName: string; reactionSeverity: AllergySeverity; notes: string | null }[];
};
type ConditionType = "Diabetes" | "Hypertension" | "CeliacDisease" | "LactoseIntolerance"
  | "GlutenIntolerance" | "HeartDisease" | "KidneyDisease" | "Obesity" | "Other";
type AllergySeverity = "Mild" | "Moderate" | "Severe" | "LifeThreatening";
```

### GET `/api/healthprofiles`
Response `200`: `HealthProfile[]`.

### POST `/api/healthprofiles`
Request:
```json
{
  "profileName": "Dad",
  "isDefault": false,
  "conditions": [ { "conditionType": "Diabetes", "severity": "Moderate", "metadata": { "type": 2 } } ],
  "allergens":  [ { "allergenName": "Peanuts", "reactionSeverity": "Severe", "notes": null } ]
}
```
- `userId` is taken from the token. Any value in the body is ignored.
- `conditionType` is case-insensitive. `severity`, `metadata` and `notes` are optional.
- `isDefault: true` unsets the previous default.

Response `201`: `HealthProfile`. Errors: `422`.

**Known issue:** an invalid `reactionSeverity` is not validated and returns 500.

### PUT `/api/healthprofiles/{profileId}`
Replaces the name, **all** conditions and **all** allergens. Body:
```json
{ "profileName": "Dad", "conditions": [ ... ], "allergens": [ ... ] }
```
The body fields are the same as POST, without `isDefault`. `profileId` and `userId` come from the URL and the token.
Response `200`: `HealthProfile`. Errors: `404`, `401` (not yours), `422`.

**Known issue:** this endpoint may fail with a concurrency error when replacing children. It has not been tested against the database.

### DELETE `/api/healthprofiles/{profileId}`
Response `204`. Errors: `404`, `401` (not yours), `409` (cannot delete the default profile).

### POST `/api/healthprofiles/{profileId}/set-default`
No body. Response `204`. Errors: `404`.

---

## Scans  (token required)

### POST `/api/scans`

Request body limit: about 15 MB.

```json
{
  "profileId": "guid",
  "ocrText": "Ingredients: sugar, wheat flour, ...",
  "base64Image": "<base64 or data:image/jpeg;base64,...>",
  "barcode": "5000112637922"
}
```

| Field | Required | Notes |
|---|---|---|
| `profileId` | yes | Must be your profile (401 if another user's, 404 if missing) |
| `ocrText` | one of `ocrText` / `base64Image` | Text read on the phone with ML Kit. Max 20,000 characters |
| `base64Image` | one of `ocrText` / `base64Image` | Max 10 MB decoded. A `data:image/...;base64,` prefix is accepted |
| `barcode` | no | Looked up in OpenFoodFacts then USDA before any OCR. A hit with ingredients makes `ocrText` and the photo unnecessary for reading (a photo is still stored) |

**How the server picks the ingredient list:** it looks up `barcode` first. If OpenFoodFacts or USDA returns ingredients, no OCR runs at all (free, fast) and `ingredientsSource` is `OpenFoodFacts` or `Usda`. Otherwise:

| You send | Server does | `ingredientsSource` |
|---|---|---|
| `ocrText` only | Parses it. No OCR | `MlKit` |
| `ocrText` + image | Reads the photo with Tesseract and compares. Match keeps your text. Mismatch uses the server reading and sets `ocrMismatch: true` | `MlKit` or `Tesseract` |
| `ocrText` + image, Tesseract finds no list | Keeps your text | `MlKit` |
| image only | Tesseract. Azure Vision only if the server has `Ocr:UseAzureVision=true`; if Azure is unreachable the result is a `422`, not a `500` | `Tesseract` / `AzureCognitiveServices` |
| nothing usable | `422` "Please retake the photo." | |

Send **both** `ocrText` and `base64Image` when you have both, so the server can cross-check.

Response `200`:
```json
{
  "scanId": "guid",
  "overallVerdict": "Safe | Caution | Unsafe | Unknown",
  "safetyScore": 85,
  "verdictReason": "string",
  "productName": "Unknown Product",
  "flaggedIngredients": [
    { "ingredientName": "sugar", "riskLevel": "Low | Moderate | High | Avoid", "reason": "string", "conditionTriggered": "Diabetes" }
  ],
  "alternatives": [
    { "productName": "string", "brand": "string | null", "nutriScore": "A-E | null", "reason": "string" }
  ],
  "foundInDatabase": false,
  "claudeUsed": true,
  "tokensUsed": 0,
  "ocrMismatch": false,
  "ingredientsSource": "MlKit"
}
```
Errors: `401`, `404` (profile), `422` (validation, invalid base64, no ingredient list).

**Known issues:**
- If the Claude call fails (for example a bad API key), the endpoint returns `500`. This is what happens in the current dev setup.
- `tokensUsed` is probably always `0` (token field binding bug).

### GET `/api/scans/history?page=1&pageSize=20`
Response `200`:
```json
[
  { "scanId": "guid", "productName": "string | null", "verdict": "Safe", "safetyScore": 90,
    "foundInDatabase": false, "claudeUsed": false, "scannedAt": "2026-10-25T05:22:39Z" }
]
```
Newest first. `page` starts at 1. **Known issue:** `page=0` or negative returns 500.

### GET `/api/scans/{scanId}`
Response `200`:
```json
{
  "scanId": "guid", "productName": "string | null", "brand": "string | null",
  "verdict": "Safe", "verdictReason": "string | null", "safetyScore": 90,
  "profileName": "My Profile",
  "flaggedIngredients": [ { "ingredientName": "string", "riskLevel": "High", "reason": "string", "conditionTriggered": "string | null" } ],
  "foundInDatabase": false, "claudeUsed": false, "tokensUsed": 0,
  "scannedAt": "2026-10-25T05:22:39Z"
}
```
Errors: `404`, `401` (not your scan).
Note: this response does not include `ocrMismatch` or `ingredientsSource`.

---

## React Native examples

```ts
const BASE = "http://10.0.2.2:5006"; // Android emulator

async function api<T>(path: string, token: string | null, init: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw { status: res.status, ...body }; // { status, title, errors }
  return body as T;
}

// login
const auth = await api<{ accessToken: string; userId: string }>("/api/auth/login", null, {
  method: "POST",
  body: JSON.stringify({ email, password }),
});

// scan: ML Kit text plus the photo
const result = await api("/api/scans", auth.accessToken, {
  method: "POST",
  body: JSON.stringify({ profileId, ocrText: mlKitText, base64Image, barcode }),
});
```

Android over plain `http://` needs cleartext traffic allowed in debug builds, and iOS needs an App Transport Security exception.
