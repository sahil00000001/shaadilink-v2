'use client';

import { useRef, useState } from 'react';

/** Copies a code or line. Says "Copied" only when it really did, and keeps focus on the button. */
export default function CopyButton({ text, label = 'Copy', className = 'chip' }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const btn = useRef<HTMLButtonElement>(null);
  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // older browsers / insecure contexts: an off-screen, read-only selection
      const t = document.createElement('textarea');
      t.value = text;
      t.readOnly = true;
      t.setAttribute('aria-hidden', 'true');
      t.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.appendChild(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; } finally { t.remove(); }
    }
    btn.current?.focus({ preventScroll: true });
    setState(ok ? 'done' : 'failed');
    window.setTimeout(() => setState('idle'), ok ? 1800 : 4000);
  }
  return (
    <button ref={btn} type="button" className={className} onClick={copy} aria-live="polite">
      {state === 'done' ? 'Copied' : state === 'failed' ? `Couldn’t copy — it’s ${text}` : label}
    </button>
  );
}
