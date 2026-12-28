export type ConditionType =
  | 'Diabetes'
  | 'Hypertension'
  | 'CeliacDisease'
  | 'LactoseIntolerance'
  | 'GlutenIntolerance'
  | 'HeartDisease'
  | 'KidneyDisease'
  | 'Obesity'
  | 'Other';

export type AllergySeverity = 'Mild' | 'Moderate' | 'Severe' | 'LifeThreatening';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Avoid';

export type Verdict = 'Safe' | 'Caution' | 'Unsafe' | 'Unknown';

export type IngredientsSource =
  | 'MlKit'
  | 'Tesseract'
  | 'AzureCognitiveServices'
  // Barcode hit: the ingredient list came from a product database, no OCR ran.
  | 'OpenFoodFacts'
  | 'Usda';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  fullName: string | null;
}

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string | null;
}

export interface HealthCondition {
  id: string;
  conditionType: ConditionType;
  // Free text on the backend (not an enum), so it can be any string or null.
  severity: string | null;
}

export interface Allergen {
  id: string;
  allergenName: string;
  reactionSeverity: AllergySeverity;
  notes: string | null;
}

export interface HealthProfile {
  id: string;
  profileName: string;
  isDefault: boolean;
  conditions: HealthCondition[];
  allergens: Allergen[];
}

export interface HealthConditionInput {
  conditionType: ConditionType;
  severity?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface AllergenInput {
  allergenName: string;
  reactionSeverity: AllergySeverity;
  notes?: string | null;
}

export interface HealthProfileCreateInput {
  profileName: string;
  isDefault: boolean;
  conditions: HealthConditionInput[];
  allergens: AllergenInput[];
}

// PUT replaces the name and all conditions and allergens; it has no isDefault.
export type HealthProfileUpdateInput = Omit<HealthProfileCreateInput, 'isDefault'>;

export interface FlaggedIngredient {
  ingredientName: string;
  riskLevel: RiskLevel;
  reason: string;
  conditionTriggered: string | null;
}

export interface AlternativeProduct {
  productName: string;
  brand: string | null;
  nutriScore: string | null;
  reason: string;
}

/** Response of POST /api/scans. */
export interface ScanResponse {
  scanId: string;
  overallVerdict: Verdict;
  safetyScore: number;
  verdictReason: string;
  productName: string | null;
  flaggedIngredients: FlaggedIngredient[];
  alternatives: AlternativeProduct[];
  foundInDatabase: boolean;
  claudeUsed: boolean;
  tokensUsed: number;
  ocrMismatch?: boolean;
  ingredientsSource?: IngredientsSource;
}

/** Response of GET /api/scans/{scanId}. Note `verdict`, not `overallVerdict`, and no alternatives. */
export interface ScanDetailResponse {
  scanId: string;
  productName: string | null;
  brand: string | null;
  verdict: Verdict;
  verdictReason: string | null;
  safetyScore: number;
  profileName: string | null;
  flaggedIngredients: FlaggedIngredient[];
  foundInDatabase: boolean;
  claudeUsed: boolean;
  tokensUsed: number;
  scannedAt: string;
}

/** Item of GET /api/scans/history (the endpoint returns a plain array). */
export interface ScanHistoryItem {
  scanId: string;
  productName: string | null;
  verdict: Verdict;
  safetyScore: number;
  foundInDatabase: boolean;
  claudeUsed: boolean;
  scannedAt: string;
}

/** What the result screen renders; built from either scan response shape. */
export interface ScanView {
  scanId: string;
  verdict: Verdict;
  safetyScore: number;
  verdictReason: string | null;
  productName: string | null;
  brand: string | null;
  profileName: string | null;
  flaggedIngredients: FlaggedIngredient[];
  alternatives: AlternativeProduct[];
  foundInDatabase: boolean;
  claudeUsed: boolean;
  ocrMismatch: boolean;
  ingredientsSource: IngredientsSource | null;
  scannedAt: string | null;
}

export interface ProblemResponse {
  status: number;
  title: string;
  errors: Record<string, string[]> | null;
}
