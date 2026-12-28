import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';

import { fieldError, toApiError } from '@/api/client';
import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi } from '@/api/healthProfiles';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useActiveProfile } from '@/profile/ActiveProfileContext';

export default function AddProfileScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { setActiveProfileId } = useActiveProfile();
  const [profileName, setProfileName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const createMutation = useMutation({
    mutationFn: () =>
      healthProfilesApi.create({ profileName: profileName.trim(), isDefault, conditions: [], allergens: [] }),
    onSuccess: (profile) => {
      queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
      // Open the new profile so conditions and allergens can be added right away.
      setActiveProfileId(profile.id);
      router.back();
    },
    onError: (error) => {
      const apiError = toApiError(error);
      if (apiError.kind === 'validation') {
        setNameError(fieldError(apiError, 'profileName') ?? 'Check the profile name.');
        return;
      }
      Alert.alert('Couldn’t create profile', 'Please try again.');
    },
  });

  return (
    <ThemedView style={styles.container}>
      <View style={styles.content}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.intro}>
          Add a profile for someone else you shop for, like a child or a parent, with their own conditions and
          allergies.
        </ThemedText>
        <TextField
          label="Profile name"
          placeholder="e.g. Emma, Dad"
          value={profileName}
          onChangeText={(text) => {
            setProfileName(text);
            setNameError(undefined);
          }}
          errorText={nameError}
          autoFocus
        />
        <View style={[styles.switchRow, { borderColor: theme.border }]}>
          <ThemedText type="body" style={styles.flex}>
            Make this the default profile
          </ThemedText>
          <Switch value={isDefault} onValueChange={setIsDefault} accessibilityLabel="Make this the default profile" />
        </View>
        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" style={styles.flex} onPress={() => router.back()} />
          <Button
            label="Create"
            variant="primary"
            style={styles.flex}
            disabled={!profileName.trim()}
            loading={createMutation.isPending}
            onPress={() => createMutation.mutate()}
          />
        </View>
      </View>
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
  intro: {
    lineHeight: 18,
    marginBottom: Spacing.three,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    marginBottom: Spacing.two,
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
