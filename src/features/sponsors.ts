import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchActiveSponsors } from '../api/sponsors';
import { sponsorHttp } from '../config';
import { planSponsorPlacements } from '../domain/sponsorPlacement';

// The application runtime owns the seed. Navigating, refreshing and paginating reuse it.
const preview = __DEV__ && process.env.EXPO_PUBLIC_SPONSOR_PREVIEW === '1';
// This seed puts both local test artworks near the top while exercising the same placement rules.
const sessionSeed = preview ? 9 : Math.floor(Math.random() * 0x100000000);

export function useSponsorPlacements(postIds: readonly string[], enabled: boolean) {
  const sponsors = useQuery({
    queryKey: ['active-sponsors', sponsorHttp.base],
    queryFn: ({ signal }) => fetchActiveSponsors(sponsorHttp, signal),
    enabled: enabled && postIds.length >= 4,
    staleTime: 5 * 60_000,
  });

  return useMemo(
    () => planSponsorPlacements(postIds, enabled ? sponsors.data ?? [] : [], sessionSeed),
    [enabled, postIds, sponsors.data],
  );
}
