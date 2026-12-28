/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  const scheme = useColorScheme();
  // RN 0.88 returns null (not 'unspecified') when no preference is set.
  const theme = scheme === 'dark' ? 'dark' : 'light';

  return Colors[theme];
}
