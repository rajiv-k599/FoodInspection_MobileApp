import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin() {
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (error) {
      const kind = toApiError(error).kind;
      const message =
        kind === 'unauthorized'
          ? 'Email or password is incorrect.'
          : kind === 'validation'
            ? 'Enter a valid email and password.'
            : kind === 'network'
              ? 'You’re offline. Check your connection.'
              : 'Something went wrong. Please try again.';
      Alert.alert('Log in failed', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.form}>
          <ThemedText type="displayLarge" style={styles.title}>
            Welcome back
          </ThemedText>

          <TextField
            label="Email"
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextField
            label="Password"
            placeholder="Your password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Button
            label="Log in"
            variant="primary"
            loading={isSubmitting}
            disabled={!email || !password}
            onPress={handleLogin}
            style={styles.submit}
          />
        </View>

        <View style={styles.footer}>
          <ThemedText type="caption" themeColor="textSecondary">
            New here?{' '}
          </ThemedText>
          <Link href="/(auth)/signup">
            <ThemedText type="caption" themeColor="textAccent">
              Create an account
            </ThemedText>
          </Link>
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
    justifyContent: 'space-between',
  },
  form: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  title: {
    marginBottom: Spacing.four,
  },
  submit: {
    marginTop: Spacing.one,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
});
