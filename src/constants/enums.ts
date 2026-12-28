// Mirrors the backend enums. Keep in sync with API.md until the API exposes them.
import type { AllergySeverity, ConditionType, IngredientsSource, RiskLevel, Verdict } from '@/api/types';

export const CONDITION_TYPES: readonly ConditionType[] = [
  'Diabetes',
  'Hypertension',
  'CeliacDisease',
  'LactoseIntolerance',
  'GlutenIntolerance',
  'HeartDisease',
  'KidneyDisease',
  'Obesity',
  'Other',
];

export const CONDITION_LABELS: Record<ConditionType, string> = {
  Diabetes: 'Diabetes',
  Hypertension: 'Hypertension',
  CeliacDisease: 'Celiac disease',
  LactoseIntolerance: 'Lactose intolerance',
  GlutenIntolerance: 'Gluten intolerance',
  HeartDisease: 'Heart disease',
  KidneyDisease: 'Kidney disease',
  Obesity: 'Obesity',
  Other: 'Other',
};

// Condition severity is free text on the backend; these are the values the app offers.
export const CONDITION_SEVERITIES = ['Mild', 'Moderate', 'Severe'] as const;

export const ALLERGY_SEVERITIES: readonly AllergySeverity[] = ['Mild', 'Moderate', 'Severe', 'LifeThreatening'];

export const ALLERGY_SEVERITY_LABELS: Record<AllergySeverity, string> = {
  Mild: 'Mild',
  Moderate: 'Moderate',
  Severe: 'Severe',
  LifeThreatening: 'Life-threatening',
};

export const RISK_LEVELS: readonly RiskLevel[] = ['Low', 'Moderate', 'High', 'Avoid'];

export const VERDICT_LABELS: Record<Verdict, string> = {
  Safe: 'Safe',
  Caution: 'Caution',
  Unsafe: 'Unsafe',
  Unknown: 'Unknown',
};

export const INGREDIENTS_SOURCE_LABELS: Record<IngredientsSource, string> = {
  MlKit: 'Read on your phone',
  Tesseract: 'Read by our server',
  AzureCognitiveServices: 'Read by our server',
  OpenFoodFacts: 'From the barcode (Open Food Facts)',
  Usda: 'From the barcode (USDA)',
};

export function conditionLabel(type: string): string {
  return CONDITION_LABELS[type as ConditionType] ?? type;
}

export function allergySeverityLabel(severity: string): string {
  return ALLERGY_SEVERITY_LABELS[severity as AllergySeverity] ?? severity;
}
