import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toApiError } from '@/api/client';
import { HISTORY_PAGE_SIZE, scansApi } from '@/api/scans';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VERDICT_LABELS } from '@/constants/enums';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRelativeDay } from '@/utils/date';
import { verdictFillColor } from '@/utils/riskColors';

export default function HistoryScreen() {
  const theme = useTheme();
  const { data, isLoading, isError, error, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['scans', 'history'],
      queryFn: ({ pageParam }) => scansApi.history(pageParam, HISTORY_PAGE_SIZE),
      initialPageParam: 1,
      getNextPageParam: (lastPage, allPages) =>
        lastPage.length < HISTORY_PAGE_SIZE ? undefined : allPages.length + 1,
    });

  const items = data?.pages.flat() ?? [];
  const isOffline = isError && toApiError(error).kind === 'network';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <ThemedText type="display">SCAN HISTORY</ThemedText>
        </View>

        {isLoading ? (
          <View style={styles.centerFill}>
            <ActivityIndicator color={theme.textAccent} />
          </View>
        ) : isError && items.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons
              name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
              size={26}
              color={theme.textMuted}
            />
            <ThemedText type="caption" themeColor="textSecondary" style={styles.emptyCaption}>
              {isOffline ? 'You’re offline. Connect to load your history.' : 'Something went wrong. Try again.'}
            </ThemedText>
            <Button label="Try again" variant="primary" onPress={() => refetch()} />
          </View>
        ) : items.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.surface1 }]}>
              <Ionicons name="time-outline" size={26} color={theme.textMuted} />
            </View>
            <ThemedText type="link">No scans yet</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.emptyCaption}>
              Products you scan will show up here with their verdict and score.
            </ThemedText>
            <Button label="Scan a product" variant="primary" onPress={() => router.push('/(tabs)')} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.scanId}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching && !isFetchingNextPage}
                onRefresh={() => {
                  refetch();
                }}
              />
            }
            onEndReachedThreshold={0.5}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator style={styles.footerSpinner} color={theme.textAccent} />
              ) : undefined
            }
            renderItem={({ item }) => {
              const verdictLabel = VERDICT_LABELS[item.verdict] ?? 'Unknown';
              const productName = item.productName || 'Unknown product';
              return (
                <Pressable
                  style={[styles.row, { borderBottomColor: theme.border }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${productName}, ${verdictLabel}, score ${item.safetyScore}`}
                  onPress={() => router.push(`/result/${item.scanId}`)}>
                  <View style={[styles.dot, { backgroundColor: theme[verdictFillColor(item.verdict)] }]} />
                  <View style={styles.rowText}>
                    <ThemedText type="body">{productName}</ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      {formatRelativeDay(item.scannedAt)} · {verdictLabel}
                    </ThemedText>
                  </View>
                  <ThemedText type="mono">{item.safetyScore}</ThemedText>
                </Pressable>
              );
            }}
          />
        )}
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
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footerSpinner: {
    paddingVertical: Spacing.three,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    gap: Spacing.two,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  emptyCaption: {
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: Spacing.one,
  },
});
