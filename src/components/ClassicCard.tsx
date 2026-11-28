/**
 * The twelve free "Classic 3D cards" are drawn in code, not painted. v2 gives
 * each its own colourway and motif in the ShaadiLink card language: an arch-topped
 * panel, a foil rule, names set in the display serif.
 */
const THEMES: Record<string, { bg: string; ink: string; accent: string; motif: 'petals' | 'dots' | 'lines' | 'stripes' | 'lattice' | 'rays' }> = {
  marigold: { bg: 'linear-gradient(160deg,#f0b24a,#c8611e)', ink: '#3a1a08', accent: '#fff3d6', motif: 'petals' },
  rose: { bg: 'linear-gradient(160deg,#f2d4cf,#d99a92)', ink: '#4a1d1f', accent: '#8e2e36', motif: 'petals' },
  emerald: { bg: 'linear-gradient(160deg,#1e5a45,#0f3b2e)', ink: '#f1e3be', accent: '#d9b46a', motif: 'lattice' },
  kasavu: { bg: 'linear-gradient(180deg,#f6efdf,#efe2c6)', ink: '#3b2a12', accent: '#b8862e', motif: 'stripes' },
  paithani: { bg: 'linear-gradient(160deg,#8a2d6b,#4e1a52)', ink: '#f7e6c4', accent: '#4fb59a', motif: 'stripes' },
  phulkari: { bg: 'linear-gradient(160deg,#c23a20,#8e2414)', ink: '#fce9b8', accent: '#f2b33d', motif: 'lattice' },
  bandhani: { bg: 'linear-gradient(160deg,#a8202f,#741420)', ink: '#fbe7d0', accent: '#f6c445', motif: 'dots' },
  alpona: { bg: 'linear-gradient(160deg,#8a2014,#5e130b)', ink: '#fff4e6', accent: '#fff4e6', motif: 'lines' },
  gopuram: { bg: 'linear-gradient(160deg,#e7762f,#b9461e)', ink: '#2b1408', accent: '#ffe3a3', motif: 'rays' },
  monogram: { bg: 'linear-gradient(160deg,#1b1713,#0b0907)', ink: '#e2c688', accent: '#e2c688', motif: 'lines' },
  rangmahal: { bg: 'linear-gradient(160deg,#3a2a6b,#1f2a55)', ink: '#f5e3c0', accent: '#e06a5a', motif: 'rays' },
  scroll: { bg: 'linear-gradient(180deg,#efe3c8,#dcc8a0)', ink: '#3e2b17', accent: '#9e2d19', motif: 'lines' },
};

export default function ClassicCard({ theme, name }: { theme: string; name: string }) {
  const t = THEMES[theme] ?? THEMES.monogram;
  return (
    <div
      className={`classic classic--${t.motif}`}
      style={{ ['--c-bg' as string]: t.bg, ['--c-ink' as string]: t.ink, ['--c-accent' as string]: t.accent }}
      role="img"
      aria-label={`${name}: a classic 3D card drawn in code`}
    >
      <div className="classic__panel">
        <span className="classic__bless native" lang="hi">शुभ विवाह</span>
        <span className="classic__names">Anaya<em>&amp;</em>Vihaan</span>
        <span className="classic__rule" />
        <span className="classic__date num">14 · II · 2027</span>
      </div>
    </div>
  );
}
