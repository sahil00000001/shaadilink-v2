import Link from 'next/link';
import type { ComponentProps } from 'react';

/**
 * A Link for long lists (design cards, occasion/tradition lists, footer, journal).
 * It does not prefetch when it scrolls into view: on a phone, a fast scroll past
 * dozens of links fired 60–120 route fetches whose parsing stuttered the scroll.
 * IntentPrefetch fetches the route instead when a finger touches the link or a
 * pointer hovers it — still ahead of the tap, without the scroll-time cost.
 */
export default function IntentLink(props: ComponentProps<typeof Link>) {
  return <Link prefetch={false} data-intent="" {...props} />;
}
