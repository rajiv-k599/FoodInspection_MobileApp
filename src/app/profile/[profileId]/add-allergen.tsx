import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { toApiError } from '@/api/client';
import {
  hasAllergen,
  HEALTH_PROFILES_QUERY_KEY,
  healthProfilesApi,
  toProfileUpdateInput,
} from '@/api/healthProfiles';
import type { AllergySeverity } from '@/api/types';
import { Button } from '@/components/Button';
import { ChipSelect } from '@/components/ChipSelect';
import { TextField } from '@/components/TextField';
import { ThemedView } from '@/components/themed-view';
import { ALLERGY_SEVERITIES, ALLERGY_SEVERITY_LABELS } from '@/constants/enums';
import { Spacing } from '@/constants/theme';

export default function AddAllergenScreen() {
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const queryClient = useQueryClient();
  const { data: profiles } = useQuery({ queryKey: HEALTH_PROFILES_QUERY_KEY, queryFn: healthProfilesApi.list });
  const profile = profiles?.find((p) => p.id === profileId);

  const [allergenName, setAllergenName] = useState('');
  const [reactionSeverity, setReactionSeverity] = useState<AllergySeverity>('Moderate');
  const [notes, setNotes] = useState('');
  const isDuplicate = hasAllergen(profile, allergenName);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!profile) throw new Error('Profile not found');
      const input = toProfileUpdateInput(profile);
      input.allergens = [
        ...input.allergens,
        { allergenName: allergenName.trim(), reactionSeverity, notes: notes.trim() || null },
      ];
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
      Alert.alert('Couldn’t save allergen', 'Please try again.');
    },
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TextField
          label="Allergen"
          placeholder="e.g. Peanuts"
          value={allergenName}
          onChangeText={setAllergenName}
          // Hidden while saving: the refreshed profile already contains the new entry.
          errorText={isDuplicate && !saveMutation.isPending && !saveMutation.isSuccess ? 'This allergen is already on the profile.' : undefined}
          autoFocus
        />
        <ChipSelect
          label="Reaction severity"
          options={ALLERGY_SEVERITIES}
          value={reactionSeverity}
          onChange={setReactionSeverity}
          getLabel={(option) => ALLERGY_SEVERITY_LABELS[option]}
        />
        <TextField
          label="Notes (optional)"
          placeholder="e.g. Carries an EpiPen"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          style={styles.textarea}
        />
        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" style={styles.flex} onPress={() => router.back()} />
          <Button
            label="Save"
            variant="primary"
            style={styles.flex}
            disabled={!allergenName.trim() || isDuplicate}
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
  textarea: {
    minHeight: 70,
    textAlignVertical: 'top',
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
