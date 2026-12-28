import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { type ApiErrorKind, toApiError } from '@/api/client';
import { isNoLabelError, scansApi } from '@/api/scans';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clearPendingScan, getPendingScan } from '@/scan/pendingScanStore';

type StepState = 'done' | 'active' | 'pending';

function Step({ label, state }: { label: string; state: StepState }) {
  const theme = useTheme();
  return (
    <View style={[styles.step, { borderBottomColor: theme.border }]}>
      {state === 'done' && <Ionicons name="checkmark-circle" size={18} color={theme.textSuccess} />}
      {state === 'active' && <ActivityIndicator size="small" color={theme.textAccent} />}
      {state === 'pending' && <Ionicons name="ellipse-outline" size={18} color={theme.textMuted} />}
      <ThemedText type="body" themeColor={state === 'pending' ? 'textMuted' : 'textPrimary'}>
        {label}
      </ThemedText>
    </View>
  );
}

const ERROR_MESSAGES: Partial<Record<ApiErrorKind, { title: string; body: string }>> = {
  network: {
    title: 'You’re offline',
    body: 'Scanning needs an internet connection. Your photo is kept, so you can retry when you’re back online.',
  },
  timeout: {
    title: 'This is taking too long',
    body: 'The analysis didn’t finish within 60 seconds. Try again.',
  },
  validation: {
    title: 'We couldn’t process this scan',
    body: 'Something in the scan wasn’t accepted. Go back and take a new photo, or check the selected health profile.',
  },
  notFound: {
    title: 'Profile not found',
    body: 'The selected health profile no longer exists. Choose another profile and scan again.',
  },
};

const GENERIC_ERROR = { title: 'Something went wrong', body: 'We couldn’t analyze this scan. Try again.' };

export default function ScanningScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [errorKind, setErrorKind] = useState<ApiErrorKind | null>(null);
  const [imageBase64] = useState(() => getPendingScan()?.base64Image ?? null);
  const abortRef = useRef<AbortController | null>(null);

  const runScan = useCallback(() => {
    const pending = getPendingScan();
    if (!pending) {
      router.replace('/(tabs)');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    scansApi
      .scan(pending, controller.signal)
      .then((result) => {
        clearPendingScan();
        // The scan response has fields (alternatives, ocrMismatch) that the
        // detail endpoint does not, so it is cached under its own key.
        queryClient.setQueryData(['scanResponse', result.scanId], result);
        queryClient.invalidateQueries({ queryKey: ['scans', 'history'] });
        router.replace(`/result/${result.scanId}`);
      })
      .catch((error) => {
        const apiError = toApiError(error);
        if (apiError.kind === 'canceled') return;
        if (isNoLabelError(apiError)) {
          clearPendingScan();
          router.replace('/no-label-detected');
          return;
        }
        setErrorKind(apiError.kind);
      });
  }, [queryClient]);

  useEffect(() => {
    runScan();
    return () => abortRef.current?.abort();
  }, [runScan]);

  function handleRetry() {
    setErrorKind(null);
    runScan();
  }

  function handleCancel() {
    abortRef.current?.abort();
    clearPendingScan();
    router.replace('/(tabs)');
  }

  if (errorKind) {
    const message = ERROR_MESSAGES[errorKind] ?? GENERIC_ERROR;
    // Sending the same request again can't fix these.
    const canRetry = errorKind !== 'notFound' && errorKind !== 'validation';
    return (
      <ThemedView style={styles.container}>
        <View style={styles.errorState}>
          <Ionicons
            name={errorKind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
            size={32}
            color={theme.textDanger}
          />
          <ThemedText type="link" style={styles.centerText}>
            {message.title}
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary" style={styles.centerText}>
            {message.body}
          </ThemedText>
          <View style={styles.errorActions}>
            {canRetry && <Button label="Try again" variant="primary" onPress={handleRetry} />}
            <Button label="Back to Scan" variant="secondary" onPress={handleCancel} />
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.thumbnail, { backgroundColor: theme.surface1 }]}>
        {imageBase64 ? (
          <Image
            source={{ uri: `data:image/jpeg;base64,${imageBase64}` }}
            style={styles.thumbnailImage}
            resizeMode="cover"
            accessibilityLabel="Captured label photo"
          />
        ) : (
          <Ionicons name="image-outline" size={36} color={theme.textMuted} />
        )}
      </View>
      <ActivityIndicator size="small" color={theme.textAccent} style={styles.spinner} />

      <View style={styles.steps} accessibilityLiveRegion="polite">
        <Step label="Photo captured" state="done" />
        <Step label="Analyzing label" state="active" />
        <Step label="Checking against your profile" state="pending" />
      </View>

      <View style={styles.footer}>
        <ThemedText type="caption" themeColor="textMuted" style={styles.centerText}>
          Free databases checked first — AI is only used if needed.
        </ThemedText>
        <Button label="Cancel" variant="secondary" onPress={handleCancel} />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: Spacing.four,
  },
  thumbnail: {
    width: 140,
    height: 140,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.four,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  spinner: {
    marginBottom: Spacing.four,
  },
  steps: {
    width: '100%',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    width: '100%',
    marginTop: 'auto',
    marginBottom: Spacing.four,
    gap: Spacing.three,
  },
  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  errorActions: {
    width: '100%',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
});
