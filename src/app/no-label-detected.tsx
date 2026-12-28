import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function NoLabelDetectedScreen() {
  const theme = useTheme();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.frameArea, { backgroundColor: theme.surface1 }]}>
          <View style={[styles.frame, { borderColor: theme.borderDanger }]} />
        </View>

        <View style={[styles.banner, { backgroundColor: theme.bgDanger }]}>
          <Ionicons name="warning-outline" size={20} color={theme.textDanger} />
          <View style={styles.bannerText}>
            <ThemedText type="link" themeColor="textDanger">
              No ingredients list detected
            </ThemedText>
            <ThemedText type="caption" themeColor="textDanger" style={styles.bannerCaption}>
              Make sure the label is well lit and fully inside the frame.
            </ThemedText>
          </View>
        </View>

        <View style={styles.actions}>
          <Button label="Retake photo" variant="primary" onPress={() => router.replace('/(tabs)')} />
          <Button label="Back to Scan" variant="secondary" onPress={() => router.replace('/(tabs)')} />
        </View>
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
  frameArea: {
    flex: 1,
    margin: Spacing.three,
    marginBottom: 0,
    borderRadius: Radius.medium,
    minHeight: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frame: {
    position: 'absolute',
    top: 24,
    left: 24,
    right: 24,
    bottom: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: Radius.small,
  },
  banner: {
    flexDirection: 'row',
    gap: Spacing.two,
    margin: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.medium,
  },
  bannerText: {
    flex: 1,
    gap: 4,
  },
  bannerCaption: {
    lineHeight: 17,
  },
  actions: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
});
