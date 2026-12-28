import { apiClient } from '@/api/client';
import type { ConditionType, HealthProfile, HealthProfileCreateInput, HealthProfileUpdateInput } from '@/api/types';

export const HEALTH_PROFILES_QUERY_KEY = ['healthProfiles'] as const;

/** Builds the full PUT body from a profile, since PUT replaces all children. */
export function toProfileUpdateInput(profile: HealthProfile): HealthProfileUpdateInput {
  return {
    profileName: profile.profileName,
    conditions: profile.conditions.map((c) => ({
      conditionType: c.conditionType,
      severity: c.severity,
    })),
    allergens: profile.allergens.map((a) => ({
      allergenName: a.allergenName,
      reactionSeverity: a.reactionSeverity,
      notes: a.notes,
    })),
  };
}

export function hasCondition(profile: HealthProfile | undefined, conditionType: ConditionType): boolean {
  return !!profile?.conditions.some((c) => c.conditionType === conditionType);
}

/** Ignores case and extra spaces, so "peanuts " matches "Peanuts". */
export function hasAllergen(profile: HealthProfile | undefined, allergenName: string): boolean {
  const normalize = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
  const wanted = normalize(allergenName);
  return !!profile?.allergens.some((a) => normalize(a.allergenName) === wanted);
}

export const healthProfilesApi = {
  list: () => apiClient.get<HealthProfile[]>('/api/healthprofiles').then((r) => r.data ?? []),

  create: (input: HealthProfileCreateInput) =>
    apiClient.post<HealthProfile>('/api/healthprofiles', input).then((r) => r.data),

  update: (id: string, input: HealthProfileUpdateInput) =>
    apiClient.put<HealthProfile>(`/api/healthprofiles/${id}`, input).then((r) => r.data),

  remove: (id: string) => apiClient.delete<void>(`/api/healthprofiles/${id}`).then(() => undefined),

  setDefault: (id: string) =>
    apiClient.post<void>(`/api/healthprofiles/${id}/set-default`).then(() => undefined),
};
