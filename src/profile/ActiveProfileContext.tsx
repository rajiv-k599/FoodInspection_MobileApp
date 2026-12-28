import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { type ApiErrorKind, toApiError } from '@/api/client';
import { HEALTH_PROFILES_QUERY_KEY, healthProfilesApi } from '@/api/healthProfiles';
import type { HealthProfile } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';

interface ActiveProfileContextValue {
  profiles: HealthProfile[];
  isLoading: boolean;
  /** Set when profiles couldn't be loaded and there is no cached copy to show. */
  loadErrorKind: ApiErrorKind | null;
  retryLoad: () => void;
  activeProfile: HealthProfile | null;
  activeProfileId: string | null;
  setActiveProfileId: (id: string) => void;
}

const ActiveProfileContext = createContext<ActiveProfileContextValue | undefined>(undefined);

// Not sensitive, so plain AsyncStorage is fine (tokens stay in SecureStore).
const storageKey = (userId: string) => `activeProfileId:${userId}`;

export function ActiveProfileProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const userId = user?.userId ?? null;
  // Tagged with the user so a selection never leaks to the next account.
  const [selection, setSelection] = useState<{ userId: string; profileId: string } | null>(null);
  const selectedProfileId = selection && selection.userId === userId ? selection.profileId : null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    AsyncStorage.getItem(storageKey(userId))
      .then((profileId) => {
        if (!cancelled && profileId) setSelection((s) => (s?.userId === userId ? s : { userId, profileId }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setActiveProfileId = useCallback(
    (profileId: string) => {
      if (!userId) return;
      setSelection({ userId, profileId });
      AsyncStorage.setItem(storageKey(userId), profileId).catch(() => {});
    },
    [userId]
  );

  const {
    data: profiles = [],
    isLoading,
    isLoadingError,
    error,
    refetch,
  } = useQuery({
    queryKey: HEALTH_PROFILES_QUERY_KEY,
    queryFn: healthProfilesApi.list,
    enabled: !!user,
  });
  const loadErrorKind = isLoadingError ? toApiError(error).kind : null;
  const retryLoad = useCallback(() => {
    refetch();
  }, [refetch]);

  // Falls back to the default profile when nothing is selected, or when the
  // selection no longer exists (deleted, or it belonged to a previous user).
  const activeProfile = useMemo(
    () =>
      profiles.find((p) => p.id === selectedProfileId) ?? profiles.find((p) => p.isDefault) ?? profiles[0] ?? null,
    [profiles, selectedProfileId]
  );
  const activeProfileId = activeProfile?.id ?? null;

  const value = useMemo(
    () => ({ profiles, isLoading, loadErrorKind, retryLoad, activeProfile, activeProfileId, setActiveProfileId }),
    [profiles, isLoading, loadErrorKind, retryLoad, activeProfile, activeProfileId, setActiveProfileId]
  );

  return <ActiveProfileContext.Provider value={value}>{children}</ActiveProfileContext.Provider>;
}

export function useActiveProfile() {
  const ctx = useContext(ActiveProfileContext);
  if (!ctx) throw new Error('useActiveProfile must be used within an ActiveProfileProvider');
  return ctx;
}
