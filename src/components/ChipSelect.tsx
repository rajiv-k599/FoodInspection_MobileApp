import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ChipSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  getLabel = (option) => option,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (option: T) => void;
  getLabel?: (option: T) => string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <View style={styles.row}>
        {options.map((option) => {
          const active = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              style={[
                styles.chip,
                {
                  borderColor: active ? theme.borderAccent : theme.border,
                  backgroundColor: active ? theme.bgAccent : theme.surface2,
                },
              ]}>
              <ThemedText type="caption" themeColor={active ? 'textAccent' : 'textSecondary'}>
                {getLabel(option)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: Spacing.three,
  },
  label: {
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  chip: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
