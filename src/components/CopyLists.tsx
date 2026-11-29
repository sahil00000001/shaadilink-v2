'use client';

import { useEffect } from 'react';

/**
 * Wording articles carry lists of messages to copy. The original product had a
 * "Copy" button on each; this restores it as a progressive enhancement on the
 * static HTML (one delegated listener, no per-item React trees).
 */
export default function CopyLists({ target }: { target: string }) {
  useEffect(() => {
    const root = document.getElementById(target);
    if (!root) return;
    const items = root.querySelectorAll<HTMLLIElement>('ul.copy-list > li');
    items.forEach((li) => {
      if (li.querySelector('.copy-btn')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip copy-btn';
      b.textContent = 'Copy';
      li.appendChild(b);
    });
    const onClick = async (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.copy-btn');
      if (!b) return;
      const li = b.closest('li')!;
      const quote = li.querySelector(':scope > blockquote') ?? li.querySelector('blockquote, p:last-of-type');
      const text = (quote ?? li).textContent?.trim() ?? '';
      let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { ok = false; }
      // never claim a copy that didn't happen; the message stays selectable either way
      b.textContent = ok ? 'Copied' : 'Select and copy';
      window.setTimeout(() => (b.textContent = 'Copy'), ok ? 1600 : 3000);
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [target]);
  return null;
}
