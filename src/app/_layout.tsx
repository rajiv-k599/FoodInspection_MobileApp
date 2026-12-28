import { ArchivoBlack_400Regular, useFonts as useArchivoFont } from '@expo-google-fonts/archivo-black';
import { SpaceMono_400Regular, SpaceMono_700Bold, useFonts as useSpaceMonoFont } from '@expo-google-fonts/space-mono';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { ActiveProfileProvider } from '@/profile/ActiveProfileContext';
import { QueryProvider } from '@/providers/QueryProvider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, isLoading } = useAuth();
  const [archivoLoaded] = useArchivoFont({ ArchivoBlack_400Regular });
  const [spaceMonoLoaded] = useSpaceMonoFont({ SpaceMono_400Regular, SpaceMono_700Bold });

  const ready = !isLoading && archivoLoaded && spaceMonoLoaded;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="review"
          options={{ headerShown: true, title: 'Review', headerBackTitle: 'Retake' }}
        />
        <Stack.Screen name="scanning" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="no-label-detected" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen
          name="result/[scanId]"
          options={{ headerShown: true, title: '', headerBackTitle: 'Back' }}
        />
        <Stack.Screen
          name="profile/add"
          options={{ presentation: 'formSheet', title: 'Add Profile' }}
        />
        <Stack.Screen
          name="profile/[profileId]/add-condition"
          options={{ presentation: 'formSheet', title: 'Add a Condition' }}
        />
        <Stack.Screen
          name="profile/[profileId]/add-allergen"
          options={{ presentation: 'formSheet', title: 'Add an Allergen' }}
        />
        <Stack.Screen
          name="profile/[profileId]/edit"
          options={{ presentation: 'formSheet', title: 'Rename Profile' }}
        />
        <Stack.Screen
          name="profile/[profileId]/delete"
          options={{ presentation: 'formSheet', title: 'Delete Profile' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <AuthProvider>
            <ActiveProfileProvider>
              <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                <RootNavigator />
              </ThemeProvider>
            </ActiveProfileProvider>
          </AuthProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
