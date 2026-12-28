import { StyleSheet, Text, type TextProps } from 'react-native';

import { FontFamily, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'body'
    | 'display'
    | 'displayLarge'
    | 'verdict'
    | 'label'
    | 'caption'
    | 'mono'
    | 'monoLarge'
    | 'link';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'body', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[{ color: theme[themeColor ?? 'textPrimary'] }, styles[type], style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  display: {
    fontFamily: FontFamily.display,
    fontSize: 14,
    letterSpacing: 0.2,
  },
  displayLarge: {
    fontFamily: FontFamily.display,
    fontSize: 22,
    lineHeight: 30,
  },
  verdict: {
    fontFamily: FontFamily.display,
    fontSize: 26,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
  },
  mono: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
  },
  monoLarge: {
    fontFamily: FontFamily.monoBold,
    fontSize: 26,
  },
  link: {
    fontSize: 13,
    fontWeight: '500',
  },
});
