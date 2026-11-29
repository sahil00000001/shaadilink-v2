/**
 * Story page counts come from the catalogue's own label ("Story · 4 pages"): stories run 4, 5, 9
 * or 10 pages, so nothing may assume nine. Kept free of JSON imports — client components use it.
 */
export const pageCount = (d: { format: string; formatLabel?: string }) =>
  d.format === 'story' ? Number(d.formatLabel?.match(/(\d+)\s*pages?/)?.[1] || 9) : 1;

/** "4 pages", "1 page", "opens in 3D" */
export const pagesLabel = (d: { format: string; formatLabel?: string }) =>
  d.format === 'card' ? 'opens in 3D' : d.format === 'story' ? `${pageCount(d)} pages` : '1 page';
