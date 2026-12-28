import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fieldError, toApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

const PASSWORD_RULE = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function SignupScreen() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});

  const isPasswordValid = PASSWORD_RULE.test(password);

  async function handleSignup() {
    setIsSubmitting(true);
    setErrors({});
    try {
      await register(email.trim(), password, fullName.trim());
      router.replace('/(tabs)');
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'conflict') {
        setErrors({ email: 'This email is already registered.' });
      } else if (apiError.kind === 'validation') {
        const fieldErrors = {
          email: fieldError(apiError, 'email'),
          password: fieldError(apiError, 'password'),
          fullName: fieldError(apiError, 'fullName'),
        };
        if (fieldErrors.email || fieldErrors.password || fieldErrors.fullName) setErrors(fieldErrors);
        else Alert.alert('Sign up failed', 'Check your details and try again.');
      } else {
        Alert.alert(
          'Sign up failed',
          apiError.kind === 'network' ? 'You’re offline. Check your connection.' : 'Something went wrong. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.form}>
          <ThemedText type="displayLarge" style={styles.title}>
            Create your account
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted" style={styles.subtitle}>
            Sets up a default health profile you can edit later.
          </ThemedText>

          <TextField
            label="Full name (optional)"
            placeholder="Jane Doe"
            value={fullName}
            onChangeText={setFullName}
            errorText={errors.fullName}
          />
          <TextField
            label="Email"
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            errorText={errors.email}
            autoComplete="email"
          />
          <TextField
            label="Password"
            placeholder="8+ characters"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            errorText={errors.password}
            helperText="Min 8 characters, 1 uppercase, 1 number."
          />

          <Button
            label="Create account"
            variant="primary"
            loading={isSubmitting}
            disabled={!email || !isPasswordValid}
            onPress={handleSignup}
          />
        </View>

        <View style={styles.footer}>
          <ThemedText type="caption" themeColor="textSecondary">
            Already have an account?{' '}
          </ThemedText>
          <Link href="/(auth)/login">
            <ThemedText type="caption" themeColor="textAccent">
              Log in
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
    marginBottom: Spacing.one,
  },
  subtitle: {
    marginBottom: Spacing.four,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
});
