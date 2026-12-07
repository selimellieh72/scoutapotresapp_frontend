import { expect, it, vi } from 'vitest';
import { HttpClient, type Fetcher } from '../src/api/http';
import { fetchActiveSponsors } from '../src/api/sponsors';
import { planSponsorPlacements } from '../src/domain/sponsorPlacement';

const standard = { id: 'standard', weight: 1 } as const;
const priority = { id: 'priority', weight: 2 } as const;
const catalog = [standard, priority];
const posts = Array.from({ length: 100 }, (_, index) => `post-${index}`);

it('draws at 20% per eligible gap and gives priority twice the selection weight', () => {
  let placed = 0;
  let prioritySelected = 0;
  for (let seed = 0; seed < 10_000; seed++) {
    const selected = planSponsorPlacements(posts.slice(0, 4), catalog, seed).get('post-2');
    if (!selected) continue;
    placed++;
    if (selected === priority) prioritySelected++;
  }
  expect(placed / 10_000).toBeCloseTo(0.2, 2);
  expect(Math.abs(prioritySelected / placed - 2 / 3)).toBeLessThan(0.03);
});

it('starts after three distinct posts, keeps three posts between placements and never repeats a sponsor consecutively', () => {
  const placements = [...planSponsorPlacements(['post-0', ...posts], catalog, 42)];
  expect(placements.length).toBeGreaterThan(2);
  let previousIndex = -1;
  let previousSponsor: string | undefined;
  for (const [anchor, sponsor] of placements) {
    const index = posts.indexOf(anchor);
    expect(index - previousIndex).toBeGreaterThanOrEqual(3);
    expect(index).toBeLessThan(posts.length - 1);
    expect(sponsor.id).not.toBe(previousSponsor);
    previousIndex = index;
    previousSponsor = sponsor.id;
  }
  expect(planSponsorPlacements(posts, [standard], 42).size).toBe(1);
  expect(planSponsorPlacements(posts.slice(0, 3), catalog, 42).size).toBe(0);
  expect(planSponsorPlacements(posts, [], 42).size).toBe(0);
});

it('keeps previously eligible gaps stable as pages append and changes the draw with a new session seed', () => {
  const firstPage = posts.slice(0, 30);
  const original = planSponsorPlacements(firstPage, catalog, 42);
  const paginated = planSponsorPlacements(posts, [...catalog].reverse(), 42);
  for (const anchor of firstPage.slice(0, -1)) {
    expect(paginated.get(anchor)).toEqual(original.get(anchor));
  }
  expect([...planSponsorPlacements(firstPage, catalog, 43)]).not.toEqual([...original]);
});

it('loads the public catalog without auth and discards malformed records and off-origin artwork', async () => {
  const filename = '123e4567-e89b-42d3-a456-426614174000.png';
  const artwork = { url: `/sponsors/images/${filename}`, width: 620, height: 877, sizeBytes: 500, mimeType: 'image/png' };
  const sponsor = { ...standard, name: 'Sponsor', image: artwork };
  const fetcher = vi.fn<Fetcher>(async () => Response.json({ data: [
    sponsor,
    { ...sponsor, weight: 3 },
    { ...sponsor, image: { ...artwork, url: 'https://other.example/art.png' } },
  ] }));
  const client = new HttpClient('https://chikirlik.example/api', fetcher);
  await expect(fetchActiveSponsors(client)).resolves.toEqual([
    { ...sponsor, image: { ...artwork, url: `https://chikirlik.example/api/sponsors/images/${filename}` } },
  ]);
  const [url, options] = fetcher.mock.calls[0]!;
  expect(url).toBe('https://chikirlik.example/api/sponsors/active');
  expect(options?.headers).not.toHaveProperty('Authorization');
});
