import { useEffect, useRef, useState } from 'react';
import { useSecrets } from '../secrets';
import { Icon } from './Pixel';

// Byte as the tour guide. The 3D dog (VoxelDog) is drawn over the #byte-guide box in the corner;
// this component adds what he says at each stop and the button that takes you to the next one.

const STOPS = [
  { id: 'projects', name: 'Projects', say: 'These are the apps Lucas built. MasterCinema is live on the App Store.' },
  { id: 'about', name: 'About', say: "Lucas's character sheet. He speaks English and Spanish." },
  { id: 'skills', name: 'Skills', say: 'His toolbox, and where he has used each tool.' },
  { id: 'blocks', name: 'GitHub year', say: 'Every green block is a day Lucas pushed code.' },
  { id: 'log', name: 'Log', say: "Everything he's shipped, newest first." },
  { id: 'contact', name: 'Contact', say: "That's the tour! Lucas is available now, so say hi." },
];

export default function Guide() {
  const [active, setActive] = useState(false); // past the hero, so Byte is in the corner
  const [stop, setStop] = useState(-1);
  const [open, setOpen] = useState(false);
  const [woof, setWoof] = useState(false);
  const hideTimer = useRef(0);
  const { unlock } = useSecrets();

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('top');
      setActive(hero ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.3 : true);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Which stop of the tour is on screen.
  useEffect(() => {
    const sections = STOPS.map((s) => document.getElementById(s.id)?.closest('section')).filter(Boolean) as Element[];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.querySelector('h2')?.id;
          const i = STOPS.findIndex((s) => s.id === id);
          if (i >= 0) setStop(i);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // Say something new at each stop, then quiet down after a while.
  useEffect(() => {
    if (!active || stop < 0) return;
    setOpen(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setOpen(false), window.innerWidth < 640 ? 4500 : 7000);
    return () => window.clearTimeout(hideTimer.current);
  }, [stop, active]);

  useEffect(() => {
    if (!active) setOpen(false);
  }, [active]);

  useEffect(() => {
    if (!woof) return;
    const t = window.setTimeout(() => setWoof(false), 900);
    return () => window.clearTimeout(t);
  }, [woof]);

  const current = STOPS[Math.max(0, stop)];
  const next = stop >= STOPS.length - 1 ? null : STOPS[stop + 1];

  const goNext = () => {
    if (next) document.getElementById(next.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else document.getElementById('top')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <aside aria-label="Byte, your guide" className="pointer-events-none fixed bottom-2 right-2 z-30 sm:bottom-4 sm:right-4">
      <div
        className={`absolute bottom-full right-0 mb-1 w-[15rem] max-w-[calc(100vw-1rem)] sm:w-[17rem] origin-bottom-right transition duration-200 ${
          active && open ? 'pointer-events-auto scale-100 opacity-100' : 'scale-90 opacity-0'
        }`}
        style={{ transitionTimingFunction: 'steps(4)' }}
      >
        <div className="border-2 border-cream bg-cream p-4 text-ink" style={{ boxShadow: '4px 4px 0 #3a3b35' }}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-[0.6rem] uppercase tracking-[0.12em] text-ink/60">
              Stop {Math.max(0, stop) + 1} of {STOPS.length}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              tabIndex={active && open ? 0 : -1}
              aria-label="Close"
              className="-mr-1 -mt-1 px-1 text-xs leading-none text-ink/60 hover:text-ink"
            >
              ✕
            </button>
          </div>
          <p aria-live="polite" className="mt-2 font-body text-[0.95rem] leading-snug" style={{ WebkitFontSmoothing: 'antialiased' }}>
            {current.say}
          </p>
          <button
            type="button"
            onClick={goNext}
            tabIndex={active && open ? 0 : -1}
            className="mt-3 inline-flex items-center gap-2 border-b-2 border-ink pb-0.5 text-[0.65rem] uppercase tracking-[0.1em] hover:border-ember hover:text-ember"
          >
            {next ? `Next: ${next.name}` : 'Back to the top'}
            <Icon name={next ? 'arrowDown' : 'arrowUpRight'} />
          </button>
        </div>
        <span className="absolute -bottom-[9px] right-16 h-0 w-0 border-x-[8px] border-t-[10px] border-x-transparent border-t-cream" />
      </div>

      {/* Byte is drawn over this box by the 3D canvas. */}
      <div id="byte-guide" className="relative h-[100px] w-[140px] sm:h-[150px] sm:w-[210px]">
        {woof && (
          <span className="absolute -top-2 left-2 bg-cream px-2 py-1 text-[0.6rem] text-ink" aria-hidden="true">
            Woof!
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            setWoof(true);
            unlock('dog');
            setOpen((o) => !o);
          }}
          tabIndex={active ? 0 : -1}
          aria-label={open ? 'Byte, your guide: hide tip' : 'Byte, your guide: show tip'}
          aria-expanded={open}
          className={`absolute inset-0 ${active ? 'pointer-events-auto cursor-pointer' : ''}`}
        />
      </div>
    </aside>
  );
}
