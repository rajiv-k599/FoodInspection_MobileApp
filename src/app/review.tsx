import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clearScanDraft, getScanDraft, setPendingScan } from '@/scan/pendingScanStore';

function Notice({
  icon,
  tone,
  children,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  tone: 'info' | 'warning';
  children: string;
}) {
  const theme = useTheme();
  const text: ThemeColor = tone === 'warning' ? 'textWarning' : 'textAccent';
  const bg: ThemeColor = tone === 'warning' ? 'bgWarning' : 'bgAccent';
  return (
    <View style={[styles.notice, { backgroundColor: theme[bg] }]}>
      <Ionicons name={icon} size={18} color={theme[text]} />
      <ThemedText type="caption" themeColor={text} style={styles.noticeText}>
        {children}
      </ThemedText>
    </View>
  );
}

export default function ReviewScreen() {
  const theme = useTheme();
  const [draft] = useState(() => getScanDraft());
  const section = draft?.reading.status === 'ok' ? draft.reading.section : null;
  const [ingredientText, setIngredientText] = useState(section?.text ?? '');

  if (!draft) return <Redirect href="/(tabs)" />;

  function handleRetake() {
    clearScanDraft();
    router.back();
  }

  function handleContinue() {
    if (!draft) return;
    const ocrText = section ? ingredientText.trim() : '';
    // Send both when we have text so the server can cross-check; otherwise image only.
    setPendingScan({
      profileId: draft.profileId,
      base64Image: draft.base64Image,
      ocrText: ocrText || undefined,
      barcode: draft.barcode,
    });
    clearScanDraft();
    router.replace('/scanning');
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.photoRow}>
            <Image
              source={{ uri: draft.imageUri }}
              style={[styles.thumbnail, { backgroundColor: theme.surface1 }]}
              resizeMode="cover"
              accessibilityLabel="Captured label photo"
            />
            <View style={styles.photoMeta}>
              <ThemedText type="link">Check the label text</ThemedText>
              {draft.barcode && (
                <ThemedText type="caption" themeColor="textMuted">
                  Barcode {draft.barcode}
                </ThemedText>
              )}
            </View>
          </View>

          {section ? (
            <>
              <Notice icon="create-outline" tone="info">
                Fix any reading mistakes, like typos. Bigger changes may be replaced by our own reading of the photo.
              </Notice>
              <TextField
                label="Ingredients"
                value={ingredientText}
                onChangeText={setIngredientText}
                multiline
                textAlignVertical="top"
                style={styles.textarea}
                accessibilityHint="Edit the ingredient list read from the photo"
              />
            </>
          ) : draft.reading.status === 'ok' ? (
            <Notice icon="warning-outline" tone="warning">
              We couldn’t find an ingredient list in this photo. Retake it with the list inside the frame, or continue
              and our server will read the photo itself.
            </Notice>
          ) : (
            <Notice icon="information-circle-outline" tone="info">
              On-device text reading isn’t available in this version of the app, so our server will read the photo.
            </Notice>
          )}
        </ScrollView>

        <View style={[styles.actions, { borderTopColor: theme.border }]}>
          <Button label="Retake" variant="secondary" style={styles.flex} onPress={handleRetake} />
          <Button label="Continue" variant="primary" style={styles.flex} onPress={handleContinue} />
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  thumbnail: {
    width: 96,
    height: 96,
    borderRadius: Radius.medium,
  },
  photoMeta: {
    flex: 1,
    gap: Spacing.one,
  },
  notice: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
  },
  noticeText: {
    flex: 1,
    lineHeight: 18,
  },
  textarea: {
    minHeight: 180,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
