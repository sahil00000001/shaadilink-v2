'use client';

import Link from '@/components/IntentLink';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Arrow, Mark } from '../Brand';
import { app } from '@/lib/site';

export type InviteEvent = { name: string; date: string; time: string; iso: string; end: string; venue: string; city: string };
export type InviteCopy = {
  kind: 'wedding' | 'birthday' | 'celebration' | 'remembrance';
  invocation?: string;
  invocationLang?: string;
  /** line above the names (default "With joy, we invite you to celebrate") */
  kicker?: string;
  /** the events heading, plain + emphasised part */
  eventsTitle?: [string, string];
  closing?: string;
  /** a remembrance has no countdown and no "joyfully" */
  countdown?: boolean;
  rsvp?: { yes: string; no: string };
  hosts: string;
  names: [string, string?];
  line: string;
  events: InviteEvent[];
  blessings: { label: string; text: string }[];
};

type Props = {
  design: { slug: string; name: string; image: string | null; alt: string; classic?: string };
  occasion: string;
  copy: InviteCopy;
};

const PETALS = Array.from({ length: 22 }, (_, i) => i);

/** iCalendar TEXT escaping (RFC 5545 §3.3.11): commas and semicolons would otherwise cut fields short. */
const icsText = (v: string) => v.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function ics(e: InviteEvent, title: string) {
  const stamp = (s: string) => s.replace(/[-:]/g, '').replace(/\.\d+/, '');
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShaadiLink//Invitation//EN', 'BEGIN:VEVENT',
    `UID:${stamp(e.iso)}-${e.name.toLowerCase().replace(/\W/g, '')}@shaadilink`,
    `DTSTAMP:${stamp(new Date(Date.UTC(2026, 10, 1)).toISOString())}`,
    `DTSTART:${stamp(e.iso)}`, `DTEND:${stamp(e.end)}`,
    `SUMMARY:${icsText(`${title} · ${e.name}`)}`, `LOCATION:${icsText(`${e.venue}, ${e.city}`)}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

function useCountdown(targetIso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return null;
  const ms = Math.max(0, new Date(targetIso).getTime() - now);
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms / 36e5) % 24), m: Math.floor((ms / 6e4) % 60), s: Math.floor((ms / 1e3) % 60) };
}

export default function Invitation({ design, occasion, copy }: Props) {
  const [state, setState] = useState<'closed' | 'opening' | 'open'>('closed');
  const [rsvp, setRsvp] = useState<'idle' | 'sent'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const detailsRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const sealRef = useRef<HTMLButtonElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const focusThanks = useRef(false);
  const focusSeal = useRef(false);
  const main = copy.events.find((e) => /wedding|vivah|birthday|celebration|nikah/i.test(e.name)) ?? copy.events[copy.events.length - 1];
  const cd = useCountdown(main.iso);
  const title = copy.names[1] ? `${copy.names[0]} & ${copy.names[1]}` : copy.names[0];
  const art = design.image ? `/media/${design.image.replace(/\.webp$/, '')}-480.webp` : null;

  // remember a sent reply on this device (sample only — production posts to the RSVP API)
  useEffect(() => {
    try { if (localStorage.getItem(`shaadilink-rsvp-${design.slug}`)) setRsvp('sent'); } catch { /* storage blocked */ }
  }, [design.slug]);

  // one cancellable timer, so "Skip opening" also works while the doors are mid-swing
  const open = (skip = false) => {
    if (state === 'open') return;
    const still = skip || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { window.clearTimeout(timer.current); setState('open'); return; }
    if (state !== 'closed') return;
    setState('opening');
    timer.current = window.setTimeout(() => setState('open'), 2100);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (state === 'open') detailsRef.current?.focus({ preventScroll: true });
    if (state === 'closed' && focusSeal.current) { focusSeal.current = false; sealRef.current?.focus({ preventScroll: true }); }
  }, [state]);
  // after a reply the form unmounts: move focus to the confirmation instead of dropping it on <body>
  useEffect(() => {
    if (rsvp === 'sent' && focusThanks.current) { focusThanks.current = false; thanksRef.current?.focus(); }
  }, [rsvp]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errs: Record<string, string> = {};
    const name = String(fd.get('name') || '').trim();
    const phone = String(fd.get('phone') || '').trim();
    if (!name) errs.name = 'Please write your name so the family knows who replied.';
    if (phone && !/^\+?\d{7,15}$/.test(phone.replace(/[\s().-]/g, ''))) errs.phone = 'That number doesn’t look right — or leave it empty.';
    if (!fd.get('attending')) errs.attending = 'Let them know if you can come.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`);
      first?.focus();
      return;
    }
    try { localStorage.setItem(`shaadilink-rsvp-${design.slug}`, JSON.stringify({ name, attending: fd.get('attending'), at: Date.now() })); } catch { /* ignore */ }
    focusThanks.current = true;
    setRsvp('sent');
  };

  const petals = useMemo(() => PETALS.map((i) => ({
    left: (i * 37) % 100, delay: (i * 0.17) % 2.4, dur: 5 + ((i * 13) % 5), rot: (i * 47) % 360, hue: i % 4,
  })), []);

  return (
    <div className={`invite night is-${state}`}>
      <div className="invite__bar">
        <Link href={`/designs/${design.slug}/`} className="invite__back"><span aria-hidden="true">←</span> {design.name}</Link>
        <p className="invite__flag">Sample invitation · names, dates and places are made up</p>
        <a href={app.create(design.slug, occasion)} className="btn btn--small">Use this design</a>
      </div>

      {/* ---------------- the closed card ---------------- */}
      <section className="invite__cover" aria-label="Invitation cover" hidden={state === 'open'}>
        <p className="invite__for label">{copy.hosts}</p>
        <div className="invite__card">
          <div className="invite__half invite__half--l" style={art ? { backgroundImage: `url(${art})` } : undefined} />
          <div className="invite__half invite__half--r" style={art ? { backgroundImage: `url(${art})` } : undefined} />
          <div className="invite__glow" aria-hidden="true" />
          <button ref={sealRef} type="button" className="invite__seal" onClick={() => open()} aria-label={`Open the invitation from ${title}`}>
            <Mark size={46} />
            <span>Open</span>
          </button>
        </div>
        <p className="invite__names-sm">{title}</p>
        <button type="button" className="invite__skip" onClick={() => open(true)}>Skip opening</button>
        <div className="invite__petals" aria-hidden="true">
          {petals.map((p, i) => (
            <i key={i} style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ['--r' as string]: `${p.rot}deg` }} data-h={p.hue} />
          ))}
        </div>
      </section>

      {/* ---------------- the opened invitation ---------------- */}
      <div className="invite__details" ref={detailsRef} tabIndex={-1} hidden={state !== 'open'}>
        <section className="invite__hero">
          <div className="invite__art doorway is-in">
            {art ? <img src={art} alt={design.alt} width={480} height={640} /> : <div className="invite__classic" />}
          </div>
          <div className="invite__words">
            {copy.invocation ? <p className="invite__invocation native" lang={copy.invocationLang ?? 'hi'} dir={copy.invocationLang === 'ar' || copy.invocationLang === 'ur' ? 'rtl' : undefined}>{copy.invocation}</p> : null}
            <p className="label">{copy.kicker ?? 'With joy, we invite you to celebrate'}</p>
            <h1 className="invite__names">
              {copy.names[0]}
              {copy.names[1] ? <><em>&amp;</em>{copy.names[1]}</> : null}
            </h1>
            <p className="invite__line">{copy.line}</p>
            <p className="invite__date">{main.date}</p>
          </div>
        </section>

        {copy.countdown === false ? null : <section className="invite__count" aria-label="Countdown">
          <p className="label">Counting down to the {main.name.toLowerCase()}</p>
          <ol className="num">
            {(['d', 'h', 'm', 's'] as const).map((k) => (
              <li key={k}><b>{cd ? String(cd[k]).padStart(2, '0') : '––'}</b><span>{{ d: 'days', h: 'hours', m: 'minutes', s: 'seconds' }[k]}</span></li>
            ))}
          </ol>
        </section>}

        <section className="invite__events" aria-labelledby="events-title">
          <h2 id="events-title" className="h2">{(copy.eventsTitle ?? ['From morning', 'to night'])[0]} <em>{(copy.eventsTitle ?? ['From morning', 'to night'])[1]}</em></h2>
          <ol>
            {copy.events.map((ev) => (
              <li key={ev.name} className="invite__event">
                <p className="label">{ev.name}</p>
                <p className="invite__when">{ev.date}<span>{ev.time}</span></p>
                <p className="invite__where">{ev.venue}, {ev.city}</p>
                <div className="cluster">
                  <a className="chip" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.venue}, ${ev.city}`)}`} target="_blank" rel="noopener">Directions</a>
                  <a className="chip" href={ics(ev, title)} download={`${title.replace(/\W+/g, '-')}-${ev.name.toLowerCase()}.ics`}>Add to calendar</a>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="invite__family" aria-labelledby="family-title">
          <h2 id="family-title" className="h2">With love <em>from the family</em></h2>
          <dl>
            {copy.blessings.map((b) => (
              <div key={b.label}><dt className="label">{b.label}</dt><dd>{b.text}</dd></div>
            ))}
          </dl>
        </section>

        <section className="invite__rsvp" aria-labelledby="rsvp-title">
          <h2 id="rsvp-title" className="h2">Will you <em>join us?</em></h2>
          {rsvp === 'sent' ? (
            <div className="invite__thanks" role="status" ref={thanksRef} tabIndex={-1}>
              <Mark size={40} />
              <p className="h3">Thank you — the family has your reply.</p>
              <p className="muted">You can change it any time from this page.</p>
              <button type="button" className="link" onClick={() => { try { localStorage.removeItem(`shaadilink-rsvp-${design.slug}`); } catch { /* */ } setRsvp('idle'); }}>Change my reply</button>
            </div>
          ) : (
            <form className="invite__form" onSubmit={onSubmit} noValidate>
              <p className="muted">Let the family know if you can come. You can change your reply any time.</p>
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input id="name" name="name" className="input" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
                {errors.name ? <p className="error" id="name-err">{errors.name}</p> : null}
              </div>
              <div className="field">
                <label htmlFor="phone">Phone number <span className="hint">· optional</span></label>
                <input id="phone" name="phone" className="input" inputMode="tel" autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-err' : undefined} />
                {errors.phone ? <p className="error" id="phone-err">{errors.phone}</p> : null}
              </div>
              <fieldset className="field" aria-describedby={errors.attending ? 'att-err' : undefined}>
                <legend>Will you be there?</legend>
                <div className="choice">
                  <label><input type="radio" name="attending" value="yes" aria-invalid={!!errors.attending || undefined} aria-describedby={errors.attending ? 'att-err' : undefined} /> {copy.rsvp?.yes ?? 'Joyfully accept'}</label>
                  <label><input type="radio" name="attending" value="no" aria-invalid={!!errors.attending || undefined} aria-describedby={errors.attending ? 'att-err' : undefined} /> {copy.rsvp?.no ?? 'Regretfully decline'}</label>
                </div>
                {errors.attending ? <p className="error" id="att-err">{errors.attending}</p> : null}
              </fieldset>
              {copy.events.length > 1 ? (
                <fieldset className="field">
                  <legend>Which functions? <span className="hint">· optional</span></legend>
                  <div className="choice choice--multi">
                    {copy.events.map((ev) => <label key={ev.name}><input type="checkbox" name="events" value={ev.name} defaultChecked /> {ev.name}</label>)}
                  </div>
                </fieldset>
              ) : null}
              <div className="field">
                <label htmlFor="note">A note for the family <span className="hint">· optional</span></label>
                <textarea id="note" name="note" className="input" rows={3} />
              </div>
              <button type="submit" className="btn">Send reply <Arrow /></button>
            </form>
          )}
        </section>

        <footer className="invite__end">
          <p className="h3">{copy.closing ?? 'Your presence is the greatest gift.'}</p>
          <button type="button" className="link" onClick={() => { focusSeal.current = true; setState('closed'); window.scrollTo({ top: 0 }); }}>Watch the opening again</button>
          <div className="invite__made">
            <Mark size={22} />
            <span>Made with ShaadiLink</span>
            <a href={app.startFree} className="link">Create your own invitation <Arrow /></a>
          </div>
        </footer>
      </div>
    </div>
  );
}
