/**
 * ShaadiLink identity — the official vector logo (converted from the
 * Illustrator master by scripts/pdf2svg.mjs; assets in /public/brand).
 * The mark: an infinity loop — gold and crimson, two families crossing into
 * one — crowned by a lotus for an auspicious beginning.
 * Reversed variants turn "Shaadi" cream for night surfaces; the mark keeps
 * its official colours everywhere.
 */
const LOCKUP = { w: 944.3, h: 157.3 };
const LOGO = { w: 682.9, h: 392.0 };
const MARK = { w: 417.8, h: 275.3 };

/** The infinity-and-lotus mark alone. */
export function Mark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <img
      className="mark"
      src="/brand/shaadilink-mark.svg"
      width={size}
      height={Math.round((size * MARK.h) / MARK.w)}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
    />
  );
}

/** Horizontal lockup; CSS shows the reversed file on night surfaces. */
export function Wordmark({ className = '', height = 30 }: { className?: string; height?: number }) {
  const width = Math.round((height * LOCKUP.w) / LOCKUP.h);
  return (
    <span className={`wordmark ${className}`}>
      <img className="wordmark__light" src="/brand/shaadilink-lockup.svg" width={width} height={height} alt="ShaadiLink" />
      <img className="wordmark__night" src="/brand/shaadilink-lockup-reverse.svg" width={width} height={height} alt="" aria-hidden="true" />
    </span>
  );
}

/** Stacked logo (mark over wordmark). */
export function Logo({ width = 320, reverse = false }: { width?: number; reverse?: boolean }) {
  return (
    <img
      className="logo"
      src={`/brand/shaadilink-logo${reverse ? '-reverse' : ''}.svg`}
      width={width}
      height={Math.round((width * LOGO.h) / LOGO.w)}
      alt="ShaadiLink"
      loading="lazy"
    />
  );
}

export function Arrow({ className = 'arrow' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 10h13M11 4.5 16.5 10 11 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function External({ className = 'arrow' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M6 14 14 6M7.5 5.5H14.5V12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
