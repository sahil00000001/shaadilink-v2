import JsonLd from './JsonLd';

/** Native <details> accordion — works without JavaScript, animates where supported. */
export default function Faq({ items, schema = true, id }: { items: { q: string; a: string }[]; schema?: boolean; id?: string }) {
  if (!items.length) return null;
  return (
    <div className="faq" id={id}>
      {items.map((f, i) => (
        <details className="faq__item" key={i} data-reveal="">
          <summary>
            <span className="faq__q">{f.q}</span>
            <span className="faq__icon" aria-hidden="true" />
          </summary>
          <div className="faq__a"><p>{f.a}</p></div>
        </details>
      ))}
      {schema ? (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }}
        />
      ) : null}
    </div>
  );
}
