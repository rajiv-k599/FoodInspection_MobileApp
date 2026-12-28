import { useMutation, useQueryClient } from '@tanstack/react-query';

import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi, toProfileUpdateInput } from '@/api/healthProfiles';
import type { HealthProfile, HealthProfileUpdateInput } from '@/api/types';

interface EditProfileVariables {
  profile: HealthProfile;
  /** Returns the new full PUT body; PUT replaces the name and all conditions and allergens. */
  change: (current: HealthProfileUpdateInput) => HealthProfileUpdateInput;
}

export function useEditProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ profile, change }: EditProfileVariables) =>
      healthProfilesApi.update(profile.id, change(toProfileUpdateInput(profile))),
    onSettled: () => queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY }),
  });
}

/** Builds a change that drops one condition, matched by id (the PUT body keeps the profile's order). */
export function withoutCondition(profile: HealthProfile, conditionId: string) {
  return (input: HealthProfileUpdateInput): HealthProfileUpdateInput => ({
    ...input,
    conditions: input.conditions.filter((_, i) => profile.conditions[i]?.id !== conditionId),
  });
}

export function withoutAllergen(profile: HealthProfile, allergenId: string) {
  return (input: HealthProfileUpdateInput): HealthProfileUpdateInput => ({
    ...input,
    allergens: input.allergens.filter((_, i) => profile.allergens[i]?.id !== allergenId),
  });
}
