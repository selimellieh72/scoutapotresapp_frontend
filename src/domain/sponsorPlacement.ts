const placementProbability = 0.2;
const minimumPostGap = 3;

function sessionRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    // Mulberry32. Keep the sequence local so replaying a feed is deterministic.
    state = (state + 0x6D2B79F5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

export function planSponsorPlacements<T extends { id: string; weight: 1 | 2 }>(
  postIds: readonly string[],
  sponsors: readonly T[],
  sessionSeed: number,
): ReadonlyMap<string, T> {
  const placements = new Map<string, T>();
  if (sponsors.length === 0) return placements;

  const posts = [...new Set(postIds)];
  // API ordering can change when records are edited. Keep the draw order stable.
  const catalog = [...new Map(sponsors.map(sponsor => [sponsor.id, sponsor])).values()]
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const random = sessionRandom(sessionSeed);
  let postsSincePlacement = 0;
  let lastSponsorId: string | undefined;

  // Each placement is anchored after a normal post, with a normal post still ahead.
  for (const postId of posts.slice(0, -1)) {
    postsSincePlacement++;
    if (postsSincePlacement < minimumPostGap || random() >= placementProbability) continue;

    const candidates = catalog.filter(sponsor => sponsor.id !== lastSponsorId);
    const totalWeight = candidates.reduce((total, sponsor) => total + sponsor.weight, 0);
    let ticket = random() * totalWeight;
    const selected = candidates.find(sponsor => (ticket -= sponsor.weight) < 0);
    if (!selected) continue;

    placements.set(postId, selected);
    postsSincePlacement = 0;
    lastSponsorId = selected.id;
  }
  return placements;
}
