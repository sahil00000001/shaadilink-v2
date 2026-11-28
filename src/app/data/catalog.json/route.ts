import { liteCatalog } from '@/lib/lite';

/**
 * The full catalogue as a static JSON file (/data/catalog.json). The designs
 * page hydrates only its first page of cards and fetches this when a visitor
 * starts filtering — keeping ~100 KB of props out of the initial HTML.
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(liteCatalog());
}
