import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { toApiError } from '@/api/client';
import {
  hasCondition,
  HEALTH_PROFILES_QUERY_KEY,
  healthProfilesApi,
  toProfileUpdateInput,
} from '@/api/healthProfiles';
import type { ConditionType } from '@/api/types';
import { Button } from '@/components/Button';
import { ChipSelect } from '@/components/ChipSelect';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CONDITION_LABELS, CONDITION_SEVERITIES, CONDITION_TYPES } from '@/constants/enums';
import { Spacing } from '@/constants/theme';

type ConditionSeverity = (typeof CONDITION_SEVERITIES)[number];

export default function AddConditionScreen() {
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const queryClient = useQueryClient();
  const { data: profiles } = useQuery({ queryKey: HEALTH_PROFILES_QUERY_KEY, queryFn: healthProfilesApi.list });
  const profile = profiles?.find((p) => p.id === profileId);

  const [conditionType, setConditionType] = useState<ConditionType>(
    () => CONDITION_TYPES.find((type) => !hasCondition(profile, type)) ?? 'Diabetes'
  );
  const isDuplicate = hasCondition(profile, conditionType);
  const [severity, setSeverity] = useState<ConditionSeverity>('Moderate');

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!profile) throw new Error('Profile not found');
      const input = toProfileUpdateInput(profile);
      input.conditions = [...input.conditions, { conditionType, severity }];
      return healthProfilesApi.update(profile.id, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
      router.back();
    },
    onError: (error) => {
      if (toApiError(error).kind === 'notFound') {
        queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
        Alert.alert('Profile not found', 'This profile no longer exists.');
        router.back();
        return;
      }
      Alert.alert('Couldn’t save condition', 'Please try again.');
    },
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ChipSelect
          label="Condition type"
          options={CONDITION_TYPES}
          value={conditionType}
          onChange={setConditionType}
          getLabel={(option) => CONDITION_LABELS[option]}
        />
        {/* Hidden while saving: the refreshed profile already contains the new entry. */}
        {isDuplicate && !saveMutation.isPending && !saveMutation.isSuccess && (
          <ThemedText type="caption" themeColor="textDanger" style={styles.duplicate} accessibilityLiveRegion="polite">
            {CONDITION_LABELS[conditionType]} is already on this profile. To change its severity, remove it first.
          </ThemedText>
        )}
        <ChipSelect label="Severity" options={CONDITION_SEVERITIES} value={severity} onChange={setSeverity} />
        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" style={styles.flex} onPress={() => router.back()} />
          <Button
            label="Save"
            variant="primary"
            style={styles.flex}
            disabled={isDuplicate}
            loading={saveMutation.isPending}
            onPress={() => saveMutation.mutate()}
          />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
  },
  duplicate: {
    marginBottom: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
