import { Ionicons } from '@expo/vector-icons';
import { skipToken, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentProps } from 'react';
import { ActivityIndicator, ScrollView, Share, StyleSheet, View } from 'react-native';

import { toApiError } from '@/api/client';
import { scansApi } from '@/api/scans';
import type { ScanView, Verdict } from '@/api/types';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { INGREDIENTS_SOURCE_LABELS, VERDICT_LABELS } from '@/constants/enums';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatScanTimestamp } from '@/utils/date';
import { nutriScoreColor, riskLevelColor, verdictColor } from '@/utils/riskColors';

const VERDICT_ICONS: Record<Verdict, ComponentProps<typeof Ionicons>['name']> = {
  Safe: 'checkmark-circle',
  Caution: 'warning',
  Unsafe: 'close-circle',
  Unknown: 'help-circle',
};

const DISCLAIMER = 'Guidance only. Not medical advice. Check the label and ask a health professional if unsure.';

function joinParts(...parts: (string | null | undefined)[]): string {
  return parts.filter((p) => p && p.trim()).join(' · ');
}

export default function ScanResultScreen() {
  const { scanId } = useLocalSearchParams<{ scanId: string }>();
  const theme = useTheme();

  // Set by the analyzing screen right after a scan; richer than the detail endpoint.
  const { data: fresh } = useQuery<ScanView>({ queryKey: ['scanResponse', scanId], queryFn: skipToken });

  const detail = useQuery({
    queryKey: ['scan', scanId],
    queryFn: () => scansApi.detail(scanId),
    enabled: !fresh && !!scanId,
  });

  const data = fresh ?? detail.data;

  if (!data) {
    if (detail.isError) {
      const kind = toApiError(detail.error).kind;
      return (
        <ThemedView style={styles.loading}>
          <Ionicons name="alert-circle-outline" size={28} color={theme.textDanger} />
          <ThemedText type="body" style={styles.centerText}>
            {kind === 'notFound'
              ? 'This scan no longer exists.'
              : kind === 'network'
                ? 'You’re offline. Connect to load this scan.'
                : 'Something went wrong. Try again.'}
          </ThemedText>
          {kind !== 'notFound' && <Button label="Try again" variant="primary" onPress={() => detail.refetch()} />}
        </ThemedView>
      );
    }
    return (
      <ThemedView style={styles.loading}>
        <ActivityIndicator color={theme.textAccent} />
      </ThemedView>
    );
  }

  const verdict = verdictColor(data.verdict);
  const verdictLabel = VERDICT_LABELS[data.verdict];
  const productName = data.productName || 'Unknown product';
  const subtitle = joinParts(
    data.brand,
    data.profileName ? `Profile: ${data.profileName}` : null,
    data.scannedAt ? `Scanned ${formatScanTimestamp(data.scannedAt)}` : null
  );

  async function handleShare() {
    if (!data) return;
    await Share.share({
      message: `${productName}: ${verdictLabel} (safety score ${data.safetyScore}/100). ${DISCLAIMER}`,
    });
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="body" style={styles.productName}>
          {productName}
        </ThemedText>
        {!!subtitle && (
          <ThemedText type="caption" themeColor="textMuted">
            {subtitle}
          </ThemedText>
        )}

        <View
          style={[styles.verdictBox, { borderColor: theme.textPrimary }]}
          accessible
          accessibilityRole="summary"
          accessibilityLabel={`${verdictLabel}, safety score ${data.safetyScore} out of 100`}>
          <View style={styles.verdictRow}>
            <View style={styles.verdictLabel}>
              <Ionicons name={VERDICT_ICONS[data.verdict]} size={28} color={theme[verdict.text]} />
              <ThemedText type="verdict" themeColor={verdict.text}>
                {verdictLabel.toUpperCase()}
              </ThemedText>
            </View>
            <ThemedText type="monoLarge">{data.safetyScore}</ThemedText>
          </View>
          <ThemedText type="caption" themeColor="textMuted" style={styles.scoreCaption}>
            safety score / 100
          </ThemedText>
        </View>

        {data.ocrMismatch && (
          <View style={[styles.banner, { backgroundColor: theme.bgWarning }]}>
            <Ionicons name="information-circle-outline" size={18} color={theme.textWarning} />
            <ThemedText type="caption" themeColor="textWarning" style={styles.bannerText}>
              We read the label differently from your phone. Results use our reading. Check the ingredient list on
              the pack.
            </ThemedText>
          </View>
        )}

        {!!data.verdictReason && (
          <ThemedText
            type="caption"
            themeColor="textSecondary"
            style={[styles.reason, { borderBottomColor: theme.border }]}>
            {data.verdictReason}
          </ThemedText>
        )}

        {data.flaggedIngredients.length > 0 && (
          <>
            <ThemedText type="label" themeColor="textMuted" style={styles.sectionLabel}>
              Flagged ingredients
            </ThemedText>
            {data.flaggedIngredients.map((ingredient, index) => (
              <View
                key={`${ingredient.ingredientName}-${index}`}
                style={[styles.ingredientRow, { borderTopColor: theme.border }]}>
                <View style={styles.ingredientText}>
                  <ThemedText type="body">{ingredient.ingredientName || 'Unnamed ingredient'}</ThemedText>
                  {!!joinParts(ingredient.reason, ingredient.conditionTriggered) && (
                    <ThemedText type="caption" themeColor="textMuted">
                      {joinParts(ingredient.reason, ingredient.conditionTriggered)}
                    </ThemedText>
                  )}
                </View>
                {!!ingredient.riskLevel && (
                  <Badge label={ingredient.riskLevel} color={riskLevelColor(ingredient.riskLevel)} />
                )}
              </View>
            ))}
          </>
        )}

        {data.alternatives.length > 0 && (
          <>
            <ThemedText type="label" themeColor="textMuted" style={styles.sectionLabel}>
              Alternatives
            </ThemedText>
            {data.alternatives.map((alt, index) => (
              <View
                key={`${alt.productName}-${index}`}
                style={[styles.alternativeRow, { borderColor: theme.border }]}>
                <View style={styles.ingredientText}>
                  <ThemedText type="body">{alt.productName}</ThemedText>
                  {!!joinParts(alt.brand, alt.reason) && (
                    <ThemedText type="caption" themeColor="textMuted">
                      {joinParts(alt.brand, alt.reason)}
                    </ThemedText>
                  )}
                </View>
                {!!alt.nutriScore && (
                  <Badge label={`Nutri-Score ${alt.nutriScore}`} color={nutriScoreColor(alt.nutriScore)} />
                )}
              </View>
            ))}
          </>
        )}

        <View style={styles.infoRow}>
          <View style={styles.metaItem}>
            <Ionicons
              name={data.foundInDatabase ? 'server' : 'server-outline'}
              size={13}
              color={theme.textMuted}
            />
            <ThemedText type="caption" themeColor="textMuted">
              {data.foundInDatabase ? 'Found in database' : 'Not in database'}
            </ThemedText>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="sparkles" size={13} color={data.claudeUsed ? theme.textAccent : theme.textMuted} />
            <ThemedText type="caption" themeColor="textMuted">
              {data.claudeUsed ? 'AI analysis used' : 'No AI used'}
            </ThemedText>
          </View>
          {data.ingredientsSource && (
            <View style={styles.metaItem}>
              <Ionicons name="camera-outline" size={13} color={theme.textMuted} />
              <ThemedText type="caption" themeColor="textMuted">
                {INGREDIENTS_SOURCE_LABELS[data.ingredientsSource] ?? data.ingredientsSource}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <Button label="Scan another" variant="primary" onPress={() => router.replace('/(tabs)')} />
          <Button label="Share" variant="secondary" onPress={handleShare} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <Ionicons name="medkit-outline" size={14} color={theme.textMuted} />
        <ThemedText type="caption" themeColor="textMuted" style={styles.footerText}>
          {DISCLAIMER}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    padding: Spacing.three,
  },
  productName: {
    fontWeight: '500',
  },
  verdictBox: {
    borderTopWidth: 4,
    borderBottomWidth: 1,
    paddingVertical: Spacing.two + 2,
    marginTop: Spacing.three,
  },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verdictLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  scoreCaption: {
    textAlign: 'right',
    marginTop: 2,
  },
  banner: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    marginTop: Spacing.three,
  },
  bannerText: {
    flex: 1,
    lineHeight: 18,
  },
  reason: {
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionLabel: {
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.two,
  },
  ingredientText: {
    flex: 1,
    gap: 2,
  },
  alternativeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.medium,
    padding: Spacing.two + 2,
    marginBottom: Spacing.two,
    gap: Spacing.two,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    marginTop: Spacing.three,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: {
    flex: 1,
  },
});
