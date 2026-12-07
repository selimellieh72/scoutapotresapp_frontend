import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchActiveSponsors } from '../api/sponsors';
import { sponsorHttp } from '../config';
import { planSponsorPlacements } from '../domain/sponsorPlacement';

// The application runtime owns the seed. Navigating, refreshing and paginating reuse it.
const sessionSeed = Math.floor(Math.random() * 0x100000000);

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
