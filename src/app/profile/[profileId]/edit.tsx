import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { fieldError, toApiError } from '@/api/client';
import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi } from '@/api/healthProfiles';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useEditProfile } from '@/profile/useEditProfile';

export default function EditProfileScreen() {
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const { data: profiles } = useQuery({ queryKey: HEALTH_PROFILES_QUERY_KEY, queryFn: healthProfilesApi.list });
  const profile = profiles?.find((p) => p.id === profileId);
  const editProfile = useEditProfile();
  const [profileName, setProfileName] = useState(profile?.profileName ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  if (!profile) return null;

  function handleSave() {
    if (!profile) return;
    setNameError(undefined);
    editProfile.mutate(
      { profile, change: (input) => ({ ...input, profileName: profileName.trim() }) },
      {
        onSuccess: () => router.back(),
        onError: (error) => {
          const apiError = toApiError(error);
          if (apiError.kind === 'validation') {
            setNameError(fieldError(apiError, 'profileName') ?? 'Check the profile name.');
            return;
          }
          Alert.alert('Couldn’t rename profile', 'Please try again.');
        },
      }
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.content}>
        <TextField
          label="Profile name"
          value={profileName}
          onChangeText={setProfileName}
          errorText={nameError}
          autoFocus
        />
        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" style={styles.flex} onPress={() => router.back()} />
          <Button
            label="Save"
            variant="primary"
            style={styles.flex}
            disabled={!profileName.trim() || profileName.trim() === profile.profileName}
            loading={editProfile.isPending}
            onPress={handleSave}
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
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
