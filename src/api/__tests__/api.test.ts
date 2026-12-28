import { describe, expect, it } from '@jest/globals';
import { AxiosError, AxiosHeaders, CanceledError } from 'axios';

import { type ApiErrorKind, fieldError, toApiError } from '@/api/client';
import { getTokenExpiry, isTokenExpired } from '@/api/jwt';
import { hasAllergen, hasCondition } from '@/api/healthProfiles';
import { fromScanDetail, fromScanResponse, isNoLabelError } from '@/api/scans';
import type { HealthProfile, ScanDetailResponse, ScanResponse } from '@/api/types';

function makeToken(claims: object): string {
  const encode = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256' })}.${encode(claims)}.signature`;
}

function httpError(status: number, data?: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('fail', undefined, config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data,
  });
}

describe('jwt', () => {
  it('reads exp from a token', () => {
    expect(getTokenExpiry(makeToken({ exp: 1234 }))).toBe(1234);
  });

  it('treats past, future and unreadable tokens correctly', () => {
    const now = Math.floor(Date.now() / 1000);
    expect(isTokenExpired(makeToken({ exp: now - 10 }))).toBe(true);
    expect(isTokenExpired(makeToken({ exp: now + 3600 }))).toBe(false);
    expect(isTokenExpired('not-a-jwt')).toBe(true);
    expect(isTokenExpired(makeToken({ sub: 'no-exp' }))).toBe(true);
  });
});

describe('toApiError', () => {
  it.each<[number, ApiErrorKind]>([
    [401, 'unauthorized'],
    [404, 'notFound'],
    [409, 'conflict'],
    [422, 'validation'],
    [400, 'validation'],
    [500, 'server'],
  ])('maps HTTP %i to %s', (status, kind) => {
    expect(toApiError(httpError(status)).kind).toBe(kind);
  });

  it('detects network errors, timeouts and cancellation', () => {
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK')).kind).toBe('network');
    expect(toApiError(new AxiosError('timeout', 'ECONNABORTED')).kind).toBe('timeout');
    expect(toApiError(new CanceledError()).kind).toBe('canceled');
    expect(toApiError(new Error('boom')).kind).toBe('unknown');
  });

  it('extracts 422 field errors, matching keys case-insensitively', () => {
    const error = toApiError(
      httpError(422, {
        status: 422,
        title: 'Validation failed.',
        errors: { Email: ['Email is invalid.'], 'Conditions[0].Severity': ['Too long.'] },
      })
    );
    expect(fieldError(error, 'email')).toBe('Email is invalid.');
    expect(fieldError(error, 'severity')).toBe('Too long.');
    expect(fieldError(error, 'password')).toBeUndefined();
  });

  it('copes with a 422 without an errors object', () => {
    expect(toApiError(httpError(422, { status: 422, title: 'x', errors: null })).fieldErrors).toEqual({});
  });
});

describe('isNoLabelError', () => {
  const scanError = (status: number, errors: Record<string, string[]> | null) =>
    toApiError(httpError(status, { status, title: 'Validation failed.', errors }));

  it('recognizes the "no ingredient list" 422', () => {
    expect(isNoLabelError(scanError(422, { Image: ['No ingredient list detected. Please retake the photo.'] }))).toBe(true);
    expect(isNoLabelError(scanError(422, { OcrText: ['Please retake the photo.'] }))).toBe(true);
  });

  it('does not blame the photo for other errors', () => {
    expect(isNoLabelError(scanError(422, { ProfileId: ['Profile is required.'] }))).toBe(false);
    expect(isNoLabelError(scanError(422, { Base64Image: ['Invalid base64.'] }))).toBe(false);
    expect(isNoLabelError(scanError(422, null))).toBe(false);
    expect(isNoLabelError(scanError(400, { Image: ['Bad JSON'] }))).toBe(false);
  });
});

describe('duplicate profile entries', () => {
  const profile: HealthProfile = {
    id: 'p1',
    profileName: 'Dad',
    isDefault: true,
    conditions: [{ id: 'c1', conditionType: 'Diabetes', severity: null }],
    allergens: [{ id: 'a1', allergenName: 'Tree Nuts', reactionSeverity: 'Severe', notes: null }],
  };

  it('finds conditions and allergens already on the profile', () => {
    expect(hasCondition(profile, 'Diabetes')).toBe(true);
    expect(hasCondition(profile, 'Obesity')).toBe(false);
    expect(hasAllergen(profile, '  tree  nuts ')).toBe(true);
    expect(hasAllergen(profile, 'Nuts')).toBe(false);
    expect(hasAllergen(undefined, 'Nuts')).toBe(false);
  });
});

describe('scan response normalizers', () => {
  const response: ScanResponse = {
    scanId: 's1',
    overallVerdict: 'Caution',
    safetyScore: 60,
    verdictReason: 'High sugar',
    productName: null,
    flaggedIngredients: [{ ingredientName: 'sugar', riskLevel: 'High', reason: 'r', conditionTriggered: 'Diabetes' }],
    alternatives: [{ productName: 'Oat bar', brand: null, nutriScore: null, reason: 'Less sugar' }],
    foundInDatabase: false,
    claudeUsed: true,
    tokensUsed: 0,
    ocrMismatch: true,
    ingredientsSource: 'Tesseract',
  };

  it('maps the POST /api/scans response', () => {
    const view = fromScanResponse(response);
    expect(view).toMatchObject({
      verdict: 'Caution',
      alternatives: response.alternatives,
      ocrMismatch: true,
      ingredientsSource: 'Tesseract',
      brand: null,
      scannedAt: null,
    });
  });

  it('maps the GET /api/scans/{id} response, which uses `verdict` and has no alternatives', () => {
    const detail: ScanDetailResponse = {
      scanId: 's1',
      productName: 'Cola',
      brand: 'Fizz',
      verdict: 'Unsafe',
      verdictReason: null,
      safetyScore: 20,
      profileName: 'Dad',
      flaggedIngredients: [],
      foundInDatabase: true,
      claudeUsed: false,
      tokensUsed: 0,
      scannedAt: '2026-10-25T05:22:39Z',
    };
    expect(fromScanDetail(detail)).toMatchObject({
      verdict: 'Unsafe',
      alternatives: [],
      profileName: 'Dad',
      ocrMismatch: false,
      ingredientsSource: null,
    });
  });

  it('never throws on a malformed or partial response', () => {
    const partial = { scanId: 's2', overallVerdict: 'Weird' } as unknown as ScanResponse;
    const view = fromScanResponse(partial);
    expect(view.verdict).toBe('Unknown');
    expect(view.flaggedIngredients).toEqual([]);
    expect(view.alternatives).toEqual([]);
    expect(view.safetyScore).toBe(0);
  });
});
