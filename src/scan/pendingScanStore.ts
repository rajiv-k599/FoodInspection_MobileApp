import type { ScanRequest } from '@/api/scans';
import type { LabelReading } from '@/scan/ocr';

/** A captured photo waiting on the Review screen. */
export interface ScanDraft {
  profileId: string;
  imageUri: string;
  /** Compressed JPEG, raw base64. */
  base64Image: string;
  barcode?: string;
  reading: LabelReading;
}

let scanDraft: ScanDraft | null = null;

export function setScanDraft(draft: ScanDraft) {
  scanDraft = draft;
}

export function getScanDraft(): ScanDraft | null {
  return scanDraft;
}

export function clearScanDraft() {
  scanDraft = null;
}

// Holds the scan between the Review and Analyzing screens. It is kept (not
// consumed) until the scan succeeds, so a failed or timed-out scan can be
// retried without retaking the photo.
let pendingScan: ScanRequest | null = null;

export function setPendingScan(request: ScanRequest) {
  pendingScan = request;
}

export function getPendingScan(): ScanRequest | null {
  return pendingScan;
}

export function clearPendingScan() {
  pendingScan = null;
}
