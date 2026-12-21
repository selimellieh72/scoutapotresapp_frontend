import { z } from 'zod';
import { parseResponse, type HttpClient } from './http';

const sponsorSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  weight: z.union([z.literal(1), z.literal(2)]),
  image: z.object({
    url: z.string().regex(/^\/sponsors\/images\/[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\.(?:jpe?g|png|webp)$/i),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    sizeBytes: z.number().int().positive(),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  }),
});

export type Sponsor = z.infer<typeof sponsorSchema>;

export async function fetchActiveSponsors(http: HttpClient, signal?: AbortSignal): Promise<Sponsor[]> {
  const response = await http.request('/sponsors/active', { signal, timeout: 8_000 });
  const { data } = parseResponse(z.object({ data: z.array(z.unknown()) }), response);
  return data.flatMap(item => {
    const parsed = sponsorSchema.safeParse(item);
    if (!parsed.success) return [];
    const sponsor = parsed.data;
    return [{ ...sponsor, image: { ...sponsor.image, url: `${http.base}${sponsor.image.url}` } }];
  });
}
