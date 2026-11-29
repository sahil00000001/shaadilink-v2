import type { ElementType, ReactNode } from 'react';

/**
 * Split heading: words rise out of a mask, staggered. Words wrapped in
 * *asterisks* are set in italic vermilion — the brand's one form of emphasis.
 * The visual split is aria-hidden; screen readers get the plain sentence.
 */
export function Split({ text, as: Tag = 'h2', className = '', delay = 0, id, now = false }: { text: string; as?: ElementType; className?: string; delay?: number; id?: string; /** first screen: animate on first paint, no observer */ now?: boolean }) {
  const plain = text.replace(/\*/g, '');
  const words: { w: string; em: boolean }[] = [];
  let em = false;
  for (const raw of text.split(/\s+/)) {
    if (raw.startsWith('*')) em = true;
    words.push({ w: raw.replace(/\*/g, ''), em });
    if (/\*[.,!?;:’']?$/.test(raw) && raw.length > 1) em = false;
  }
  return (
    <Tag className={`split${now ? ' split--now' : ''} ${className}`} data-reveal={now ? undefined : ''} id={id}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {words.map((x, i) => (
          <span key={i}>
            <span className="w">
              <span style={{ ['--i' as string]: i, ['--d' as string]: `${delay}ms` }}>{x.em ? <em>{x.w}</em> : x.w}</span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}

/** Inline *emphasis* for non-animated headings. */
export function Em({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return <>{parts.map((p, i) => (p.startsWith('*') ? <em key={i}>{p.slice(1, -1)}</em> : p))}</>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="label eyebrow">{children}</p>;
}
