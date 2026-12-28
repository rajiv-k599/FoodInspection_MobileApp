import type { Verdict } from '@/api/types';
import type { ThemeColor } from '@/constants/theme';

export interface ColorPair {
  text: ThemeColor;
  bg: ThemeColor;
}

const SUCCESS: ColorPair = { text: 'textSuccess', bg: 'bgSuccess' };
const WARNING: ColorPair = { text: 'textWarning', bg: 'bgWarning' };
const DANGER: ColorPair = { text: 'textDanger', bg: 'bgDanger' };
const NEUTRAL: ColorPair = { text: 'textSecondary', bg: 'surface1' };

// All helpers take plain strings and fall back to NEUTRAL, so an unexpected
// value from the API never breaks rendering.

export function verdictColor(verdict: Verdict | string | null | undefined): ColorPair {
  switch (verdict) {
    case 'Safe':
      return SUCCESS;
    case 'Caution':
      return WARNING;
    case 'Unsafe':
      return DANGER;
    default:
      return NEUTRAL;
  }
}

export function verdictFillColor(verdict: Verdict | string | null | undefined): ThemeColor {
  switch (verdict) {
    case 'Safe':
      return 'fillSuccess';
    case 'Caution':
      return 'fillWarning';
    case 'Unsafe':
      return 'fillDanger';
    default:
      return 'textMuted';
  }
}

export function riskLevelColor(level: string | null | undefined): ColorPair {
  switch (level) {
    case 'Low':
      return SUCCESS;
    case 'Moderate':
    case 'High':
      return WARNING;
    case 'Avoid':
      return DANGER;
    default:
      return NEUTRAL;
  }
}

export function conditionSeverityColor(severity: string | null | undefined): ColorPair {
  switch (severity?.toLowerCase()) {
    case 'mild':
      return SUCCESS;
    case 'moderate':
      return WARNING;
    case 'severe':
      return DANGER;
    default:
      return NEUTRAL;
  }
}

export function allergySeverityColor(severity: string | null | undefined): ColorPair {
  switch (severity) {
    case 'Mild':
      return SUCCESS;
    case 'Moderate':
      return WARNING;
    case 'Severe':
    case 'LifeThreatening':
      return DANGER;
    default:
      return NEUTRAL;
  }
}

export function nutriScoreColor(score: string | null | undefined): ColorPair {
  const upper = score?.toUpperCase();
  if (upper === 'A' || upper === 'B') return SUCCESS;
  if (upper === 'C') return WARNING;
  if (upper === 'D' || upper === 'E') return DANGER;
  return NEUTRAL;
}
