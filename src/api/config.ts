import { Platform } from 'react-native';

// API.md: the dev API listens on http://localhost:5006 (and https://localhost:7025).
// Plain http avoids the self-signed dev certificate, which devices reject.
const DEV_API_URL = 'http://localhost:5006';

function resolveBaseUrl(): string {
  const url = (process.env.EXPO_PUBLIC_API_URL || DEV_API_URL).replace(/\/+$/, '');

  // The Android emulator's "localhost" is the emulator itself, not the host
  // machine, so the dev API must be reached via the special 10.0.2.2 alias.
  // This also applies to a localhost URL coming from .env.
  if (Platform.OS === 'android') {
    return url.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/, '//10.0.2.2');
  }
  return url;
}

export const API_BASE_URL = resolveBaseUrl();

/** Scans run OCR and an AI call on the server, so they get a longer timeout. */
export const SCAN_TIMEOUT_MS = 60_000;
export const DEFAULT_TIMEOUT_MS = 20_000;
