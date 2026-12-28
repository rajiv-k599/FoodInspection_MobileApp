import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi } from '@/api/healthProfiles';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { allergySeverityLabel, conditionLabel } from '@/constants/enums';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useActiveProfile } from '@/profile/ActiveProfileContext';
import { useEditProfile, withoutAllergen, withoutCondition } from '@/profile/useEditProfile';
import { allergySeverityColor, conditionSeverityColor } from '@/utils/riskColors';

function IconButton({
  icon,
  label,
  onPress,
  disabled,
  color,
}: {
  icon: 'add' | 'trash-outline' | 'create-outline';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={12}
      style={[styles.iconButton, { opacity: disabled ? 0.4 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <Ionicons name={icon} size={18} color={color} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { profiles, isLoading, loadErrorKind, retryLoad, activeProfile, activeProfileId, setActiveProfileId } =
    useActiveProfile();
  const editProfile = useEditProfile();

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => healthProfilesApi.setDefault(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: HEALTH_PROFILES_QUERY_KEY }),
    onError: () => Alert.alert('Couldn’t set default', 'Please try again.'),
  });

  function confirmRemove(name: string, run: () => void) {
    Alert.alert(`Remove ${name}?`, 'It will no longer be checked when you scan.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: run },
    ]);
  }

  function removeCondition(conditionId: string, name: string) {
    if (!activeProfile) return;
    const profile = activeProfile;
    confirmRemove(name, () =>
      editProfile.mutate(
        { profile, change: withoutCondition(profile, conditionId) },
        { onError: () => Alert.alert('Couldn’t remove condition', 'Please try again.') }
      )
    );
  }

  function removeAllergen(allergenId: string, name: string) {
    if (!activeProfile) return;
    const profile = activeProfile;
    confirmRemove(name, () =>
      editProfile.mutate(
        { profile, change: withoutAllergen(profile, allergenId) },
        { onError: () => Alert.alert('Couldn’t remove allergen', 'Please try again.') }
      )
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <ThemedText type="display">HEALTH PROFILES</ThemedText>
        </View>

        {isLoading ? (
          <View style={styles.centerFill}>
            <ActivityIndicator color={theme.textAccent} />
          </View>
        ) : loadErrorKind ? (
          <View style={[styles.centerFill, styles.errorState]}>
            <Ionicons
              name={loadErrorKind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
              size={26}
              color={theme.textMuted}
            />
            <ThemedText type="caption" themeColor="textSecondary" style={styles.centerText}>
              {loadErrorKind === 'network'
                ? 'You’re offline. Connect to load your health profiles.'
                : 'We couldn’t load your health profiles. Try again.'}
            </ThemedText>
            <Button label="Try again" variant="primary" style={styles.retryButton} onPress={retryLoad} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {profiles.map((p) => {
                const isActive = p.id === activeProfileId;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setActiveProfileId(p.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`${p.profileName}${p.isDefault ? ', default profile' : ''}`}
                    style={[
                      styles.chip,
                      {
                        borderColor: isActive ? theme.borderStrong : theme.border,
                        backgroundColor: isActive ? theme.surface1 : theme.surface2,
                      },
                    ]}>
                    {p.isDefault && <Ionicons name="star" size={12} color={theme.textWarning} />}
                    <ThemedText type="caption" themeColor={isActive ? 'textPrimary' : 'textSecondary'}>
                      {p.profileName}
                    </ThemedText>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => router.push('/profile/add')}
                accessibilityRole="button"
                style={[styles.chip, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
                <ThemedText type="caption" themeColor="textAccent">
                  + Add profile
                </ThemedText>
              </Pressable>
            </ScrollView>

            {activeProfile && (
              <>
                <View style={styles.titleRow}>
                  <View style={styles.rowText}>
                    <ThemedText type="display">{activeProfile.profileName}</ThemedText>
                    {activeProfile.isDefault && (
                      <ThemedText type="caption" themeColor="textMuted">
                        Default profile · used for new scans
                      </ThemedText>
                    )}
                  </View>
                  <IconButton
                    icon="create-outline"
                    label="Rename profile"
                    color={theme.textAccent}
                    onPress={() => router.push(`/profile/${activeProfile.id}/edit`)}
                  />
                </View>

                <View style={styles.sectionHeader}>
                  <ThemedText type="label" themeColor="textMuted">
                    Conditions
                  </ThemedText>
                  <IconButton
                    icon="add"
                    label="Add a condition"
                    color={theme.textAccent}
                    onPress={() => router.push(`/profile/${activeProfile.id}/add-condition`)}
                  />
                </View>
                {activeProfile.conditions.length === 0 ? (
                  <ThemedText type="caption" themeColor="textMuted">
                    No conditions added yet.
                  </ThemedText>
                ) : (
                  activeProfile.conditions.map((condition) => {
                    const name = conditionLabel(condition.conditionType);
                    return (
                      <View key={condition.id} style={[styles.row, { borderTopColor: theme.border }]}>
                        <ThemedText type="body" style={styles.rowText}>
                          {name}
                        </ThemedText>
                        {!!condition.severity && (
                          <Badge label={condition.severity} color={conditionSeverityColor(condition.severity)} />
                        )}
                        <IconButton
                          icon="trash-outline"
                          label={`Remove ${name}`}
                          color={theme.textMuted}
                          disabled={editProfile.isPending}
                          onPress={() => removeCondition(condition.id, name)}
                        />
                      </View>
                    );
                  })
                )}

                <View style={[styles.sectionHeader, styles.sectionSpacing]}>
                  <ThemedText type="label" themeColor="textMuted">
                    Allergens
                  </ThemedText>
                  <IconButton
                    icon="add"
                    label="Add an allergen"
                    color={theme.textAccent}
                    onPress={() => router.push(`/profile/${activeProfile.id}/add-allergen`)}
                  />
                </View>
                {activeProfile.allergens.length === 0 ? (
                  <ThemedText type="caption" themeColor="textMuted">
                    No allergens added yet.
                  </ThemedText>
                ) : (
                  activeProfile.allergens.map((allergen) => (
                    <View key={allergen.id} style={[styles.row, { borderTopColor: theme.border }]}>
                      <View style={styles.rowText}>
                        <ThemedText type="body">{allergen.allergenName}</ThemedText>
                        {allergen.notes ? (
                          <ThemedText type="caption" themeColor="textMuted">
                            {allergen.notes}
                          </ThemedText>
                        ) : null}
                      </View>
                      <Badge
                        label={allergySeverityLabel(allergen.reactionSeverity)}
                        color={allergySeverityColor(allergen.reactionSeverity)}
                      />
                      <IconButton
                        icon="trash-outline"
                        label={`Remove ${allergen.allergenName}`}
                        color={theme.textMuted}
                        disabled={editProfile.isPending}
                        onPress={() => removeAllergen(allergen.id, allergen.allergenName)}
                      />
                    </View>
                  ))
                )}

                <View style={styles.actions}>
                  {!activeProfile.isDefault && (
                    <Button
                      label="Set as default profile"
                      variant="secondary"
                      loading={setDefaultMutation.isPending}
                      onPress={() => setDefaultMutation.mutate(activeProfile.id)}
                    />
                  )}
                  <Button
                    label="Delete profile"
                    variant="secondary"
                    style={styles.deleteButton}
                    disabled={activeProfile.isDefault}
                    onPress={() => router.push(`/profile/${activeProfile.id}/delete`)}
                  />
                  {activeProfile.isDefault && (
                    <ThemedText type="caption" themeColor="textMuted" style={styles.centerText}>
                      The default profile can’t be deleted. Set another profile as default first.
                    </ThemedText>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorState: {
    gap: Spacing.three,
    padding: Spacing.four,
  },
  retryButton: {
    paddingHorizontal: Spacing.four,
  },
  content: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  chipRow: {
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 3,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  iconButton: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.one,
  },
  sectionSpacing: {
    marginTop: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.two,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  actions: {
    marginTop: Spacing.four,
    gap: Spacing.two,
  },
  deleteButton: {
    borderColor: 'transparent',
  },
});
