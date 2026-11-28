'use client';

import { useState } from 'react';

export default function CopyButton({ text, label = 'Copy', className = 'chip' }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement('textarea');
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } finally { t.remove(); }
    }
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  }
  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {done ? 'Copied' : label}
    </button>
  );
}
