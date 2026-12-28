import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Badge({ label, color }: { label: string; color: { text: ThemeColor; bg: ThemeColor } }) {
  const theme = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme[color.bg] }]}>
      <ThemedText type="caption" themeColor={color.text} style={styles.text}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: Radius.small,
    alignSelf: 'flex-start',
  },
  text: {
    lineHeight: 15,
  },
});
