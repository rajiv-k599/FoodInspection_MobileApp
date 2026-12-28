import { type ApiError, apiClient } from '@/api/client';
import { SCAN_TIMEOUT_MS } from '@/api/config';
import type {
  AlternativeProduct,
  FlaggedIngredient,
  ScanDetailResponse,
  ScanHistoryItem,
  ScanResponse,
  ScanView,
  Verdict,
} from '@/api/types';

export interface ScanRequest {
  profileId: string;
  /** Ingredient text read on the device. Send together with the image when available. */
  ocrText?: string;
  /** Raw base64 JPEG, no `data:` prefix. */
  base64Image?: string;
  barcode?: string;
}

export const HISTORY_PAGE_SIZE = 20;

const VERDICTS: readonly Verdict[] = ['Safe', 'Caution', 'Unsafe', 'Unknown'];

function asVerdict(value: unknown): Verdict {
  return VERDICTS.includes(value as Verdict) ? (value as Verdict) : 'Unknown';
}

function asFlagged(list: unknown): FlaggedIngredient[] {
  return Array.isArray(list) ? (list as FlaggedIngredient[]) : [];
}

function asAlternatives(list: unknown): AlternativeProduct[] {
  return Array.isArray(list) ? (list as AlternativeProduct[]) : [];
}

export function fromScanResponse(r: ScanResponse): ScanView {
  return {
    scanId: r.scanId,
    verdict: asVerdict(r.overallVerdict),
    safetyScore: r.safetyScore ?? 0,
    verdictReason: r.verdictReason ?? null,
    productName: r.productName ?? null,
    brand: null,
    profileName: null,
    flaggedIngredients: asFlagged(r.flaggedIngredients),
    alternatives: asAlternatives(r.alternatives),
    foundInDatabase: !!r.foundInDatabase,
    claudeUsed: !!r.claudeUsed,
    ocrMismatch: !!r.ocrMismatch,
    ingredientsSource: r.ingredientsSource ?? null,
    scannedAt: null,
  };
}

export function fromScanDetail(r: ScanDetailResponse): ScanView {
  return {
    scanId: r.scanId,
    verdict: asVerdict(r.verdict),
    safetyScore: r.safetyScore ?? 0,
    verdictReason: r.verdictReason ?? null,
    productName: r.productName ?? null,
    brand: r.brand ?? null,
    profileName: r.profileName ?? null,
    flaggedIngredients: asFlagged(r.flaggedIngredients),
    alternatives: [],
    foundInDatabase: !!r.foundInDatabase,
    claudeUsed: !!r.claudeUsed,
    ocrMismatch: false,
    ingredientsSource: null,
    scannedAt: r.scannedAt ?? null,
  };
}

/**
 * A 422 from POST /api/scans is either "no ingredient list found", reported
 * under `Image` with a "retake the photo" message, or a problem with the
 * request itself. Only the first is fixed by a new photo.
 */
export function isNoLabelError(error: ApiError): boolean {
  if (error.status !== 422) return false;
  return Object.entries(error.fieldErrors).some(
    ([field, messages]) =>
      field.toLowerCase() === 'image' || [messages].flat().some((m) => /no ingredient list|retake/i.test(String(m)))
  );
}

export const scansApi = {
  scan: (request: ScanRequest, signal?: AbortSignal) =>
    apiClient
      .post<ScanResponse>('/api/scans', request, { timeout: SCAN_TIMEOUT_MS, signal })
      .then((r) => fromScanResponse(r.data)),

  history: (page = 1, pageSize = HISTORY_PAGE_SIZE) =>
    apiClient
      .get<ScanHistoryItem[]>('/api/scans/history', { params: { page: Math.max(1, page), pageSize } })
      .then((r) => (Array.isArray(r.data) ? r.data : [])),

  detail: (scanId: string) =>
    apiClient.get<ScanDetailResponse>(`/api/scans/${scanId}`).then((r) => fromScanDetail(r.data)),
};
