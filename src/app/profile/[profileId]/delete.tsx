import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { toApiError } from '@/api/client';
import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi } from '@/api/healthProfiles';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function DeleteProfileScreen() {
  const { profileId } = useLocalSearchParams<{ profileId: string }>();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { data: profiles } = useQuery({ queryKey: HEALTH_PROFILES_QUERY_KEY, queryFn: healthProfilesApi.list });
  const profile = profiles?.find((p) => p.id === profileId);

  const deleteMutation = useMutation({
    mutationFn: () => healthProfilesApi.remove(profileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
      router.back();
    },
    onError: (error) => {
      const kind = toApiError(error).kind;
      if (kind === 'notFound') {
        // Already gone: refresh the list and close.
        queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
        router.back();
        return;
      }
      if (kind === 'conflict') {
        queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY });
        Alert.alert('Can’t delete default profile', 'Set another profile as default before deleting this one.');
        return;
      }
      Alert.alert('Couldn’t delete profile', 'Please try again.');
    },
  });

  if (!profile) return null;

  if (profile.isDefault) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.banner, { backgroundColor: theme.bgWarning }]}>
          <Ionicons name="warning-outline" size={18} color={theme.textWarning} />
          <ThemedText type="caption" themeColor="textWarning" style={styles.bannerText}>
            This is your default profile. Set another as default before deleting it.
          </ThemedText>
        </View>
        <Button label="Got it" variant="secondary" onPress={() => router.back()} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="display" style={styles.title}>
        Delete this profile?
      </ThemedText>
      <ThemedText type="body" themeColor="textSecondary" style={styles.body}>
        You&apos;ll lose its conditions and allergens for good. This can&apos;t be undone.
      </ThemedText>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" style={styles.flex} onPress={() => router.back()} />
        <Button
          label="Delete"
          variant="danger"
          style={styles.flex}
          loading={deleteMutation.isPending}
          onPress={() => deleteMutation.mutate()}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.three,
  },
  title: {
    marginBottom: Spacing.one,
  },
  body: {
    lineHeight: 22,
    marginBottom: Spacing.four,
  },
  banner: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 12,
    marginBottom: Spacing.four,
  },
  bannerText: {
    flex: 1,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
