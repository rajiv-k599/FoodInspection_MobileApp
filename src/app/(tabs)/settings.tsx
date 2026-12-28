import Constants from 'expo-constants';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function Row({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderTopColor: theme.border }]}>
      <ThemedText type="body">{label}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.rowValue}>
        {value}
      </ThemedText>
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const { user, logout } = useAuth();

  function confirmLogout() {
    Alert.alert('Log out?', 'You’ll need to log in again to scan.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout() },
    ]);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <ThemedText type="display">SETTINGS</ThemedText>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="label" themeColor="textMuted" style={styles.sectionLabel}>
            Account
          </ThemedText>
          <Row label="Email" value={user?.email ?? ''} />
          {!!user?.fullName && <Row label="Name" value={user.fullName} />}

          <ThemedText type="label" themeColor="textMuted" style={styles.sectionLabel}>
            About
          </ThemedText>
          <Row label="App version" value={Constants.expoConfig?.version ?? '—'} />
          <View style={[styles.row, { borderTopColor: theme.border }]}>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.disclaimer}>
              Food Inspection gives guidance only. It is not medical advice. Always check the label and ask a
              health professional if unsure.
            </ThemedText>
          </View>

          <Button label="Log out" variant="danger" style={styles.logout} onPress={confirmLogout} />
        </ScrollView>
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
  content: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  sectionLabel: {
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  disclaimer: {
    flex: 1,
    lineHeight: 18,
  },
  logout: {
    marginTop: Spacing.five,
  },
});
