// Finds the ingredient list in OCR text. Mirrors the backend's three strategies
// (MOBILE_REQUIREMENTS.md §6.4) so phone and server agree on what was read.
// Pure: no React Native imports, so it can be unit tested.

export type IngredientStrategy = 'labelWithColon' | 'labelLine' | 'commaDensity';

export interface IngredientSection {
  text: string;
  strategy: IngredientStrategy;
}

export const MAX_INGREDIENT_LENGTH = 5000;

const TERMINATORS = [
  'may contain',
  'contains',
  'allergen',
  'nutrition',
  'storage',
  'best before',
  'use by',
  'manufactured',
  'directions',
  'net wt',
  'warning',
  'made in',
  'product of',
];

const TERMINATOR_ALTERNATION = TERMINATORS.map((t) => t.replace(/ /g, '\\s+')).join('|');

/** A line that starts with a terminator word ends the ingredient list. */
const TERMINATOR_LINE = new RegExp(`^\\s*(?:${TERMINATOR_ALTERNATION})`, 'i');

/** A terminator followed by a colon in the middle of a line ("... salt. Contains: milk"). */
const INLINE_TERMINATOR = new RegExp(`\\b(?:${TERMINATOR_ALTERNATION})\\w*\\s*:`, 'i');

const LABEL_WITH_COLON = /\bingredients?\s*[:：]/i;
const LABEL_LINE = /^\s*ingredients?\b\s*[:：]?/i;

const MIN_COMMAS = 4;
const MIN_COMMA_RATIO = 0.15;

/** Joins words split across lines ("glu-\ncose" → "glucose") and normalizes line endings. */
export function joinHyphenatedBreaks(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/([A-Za-z])-[ \t]*\n[ \t]*([A-Za-z])/g, '$1$2');
}

function cleanUp(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_INGREDIENT_LENGTH).trim();
}

/** Cuts a line at an inline terminator; returns whether the list ended on this line. */
function cutAtInlineTerminator(line: string): { text: string; ended: boolean } {
  const match = INLINE_TERMINATOR.exec(line);
  if (!match) return { text: line, ended: false };
  return { text: line.slice(0, match.index), ended: true };
}

/** Collects lines until a terminator (and, optionally, a blank line). */
function collectLines(lines: string[], stopAtBlank: boolean): string {
  const collected: string[] = [];
  for (const line of lines) {
    if (stopAtBlank && !line.trim()) {
      if (collected.length > 0) break;
      continue;
    }
    if (TERMINATOR_LINE.test(line)) break;
    const { text, ended } = cutAtInlineTerminator(line);
    collected.push(text);
    if (ended) break;
  }
  return collected.join('\n');
}

// Strategy 1: text after "Ingredients:" up to a terminator line.
function findAfterLabelWithColon(text: string): string | null {
  const match = LABEL_WITH_COLON.exec(text);
  if (!match) return null;
  const rest = text.slice(match.index + match[0].length);
  return collectLines(rest.split('\n'), false);
}

// Strategy 2: a line starting with "Ingredients" (colon optional), joined with
// the following lines until a blank line or terminator.
function findLabelLine(text: string): string | null {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => LABEL_LINE.test(line));
  if (start === -1) return null;
  const firstLine = lines[start].replace(LABEL_LINE, '');
  return collectLines([firstLine, ...lines.slice(start + 1)], true);
}

/** Nutrition-table lines are mostly numbers and units ("Energy 1520kJ 360kcal"). */
export function isNumberHeavy(line: string): boolean {
  const compact = line.replace(/\s/g, '');
  if (!compact) return false;
  const digits = (compact.match(/\d/g) ?? []).length;
  const units = (line.match(/\d+(?:[.,]\d+)?\s*(?:g|mg|kg|kcal|kj|ml|l|%)\b/gi) ?? []).length;
  return digits / compact.length > 0.3 || units >= 2;
}

function commaStats(text: string): { commas: number; ratio: number } {
  const commas = (text.match(/,/g) ?? []).length;
  const words = text.split(/\s+/).filter(Boolean).length;
  return { commas, ratio: words === 0 ? 0 : commas / words };
}

// Strategy 3: the block with the highest comma density (≥4 commas, ~15% of words),
// ignoring number-heavy nutrition lines.
function findCommaDenseBlock(text: string, blocks?: readonly string[]): string | null {
  const candidates = blocks && blocks.length > 0 ? blocks : text.split(/\n\s*\n/);
  let best: { text: string; commas: number } | null = null;

  for (const block of candidates) {
    const kept = joinHyphenatedBreaks(block)
      .split('\n')
      .filter((line) => !isNumberHeavy(line))
      .join('\n');
    const { commas, ratio } = commaStats(kept);
    if (commas >= MIN_COMMAS && ratio >= MIN_COMMA_RATIO && (!best || commas > best.commas)) {
      best = { text: kept, commas };
    }
  }
  return best?.text ?? null;
}

/**
 * Returns the ingredient section of OCR text, or null if none was found.
 * `blocks` are optional pre-split text blocks (e.g. from ML Kit) used by the
 * comma-density fallback.
 */
export function findIngredientSection(rawText: string, blocks?: readonly string[]): IngredientSection | null {
  if (!rawText.trim()) return null;
  const text = joinHyphenatedBreaks(rawText);

  const strategies: [IngredientStrategy, () => string | null][] = [
    ['labelWithColon', () => findAfterLabelWithColon(text)],
    ['labelLine', () => findLabelLine(text)],
    ['commaDensity', () => findCommaDenseBlock(text, blocks)],
  ];

  for (const [strategy, find] of strategies) {
    const found = find();
    const cleaned = found ? cleanUp(found) : '';
    if (cleaned.length >= 3) return { text: cleaned, strategy };
  }
  return null;
}
