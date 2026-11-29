import { preload } from 'react-dom';

/** First headings with *emphasis* set words in Instrument Serif italic: fetch it with the page. */
export function preloadItalic(text?: string) {
  if (!text || text.includes('*')) preload('/fonts/instrument-serif-italic-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
}
