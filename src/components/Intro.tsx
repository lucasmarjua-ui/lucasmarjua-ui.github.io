import { useEffect, useMemo, useState } from 'react';
import { useSecrets } from '../secrets';
import { Dog } from './Pixel';

// Opening presentation: Lucas's name types out while Byte runs in underneath it, then the screen
// breaks into blocks that drop away to reveal the hero. Plays once per session; skipped under reduced motion.

const SEEN_KEY = 'lm-intro-seen';
const NAME = 'Lucas Martinez';
const ROLE = 'Junior software developer';
const COLS = 16;
const ROWS = 10;
const MIN_MS = 3400; // shortest the intro runs, so the lines can be read
const MAX_WAIT_MS = 6000; // never hold the page longer than this for the 3D dog to load

function markDone() {
  document.documentElement.dataset.intro = 'done';
  window.dispatchEvent(new Event('lm:intro-done'));
}

/** True once the intro has handed over to the page. */
export function useIntroDone() {
  const [done, setDone] = useState(() => document.documentElement.dataset.intro === 'done');
  useEffect(() => {
    if (done) return;
    const on = () => setDone(true);
    window.addEventListener('lm:intro-done', on);
    return () => window.removeEventListener('lm:intro-done', on);
  }, [done]);
  return done;
}

function shouldPlay() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

type Stage = 'run' | 'talk' | 'exit' | 'gone';

export default function Intro() {
  const [play] = useState(shouldPlay);
  const [stage, setStage] = useState<Stage>(play ? 'run' : 'gone');
  const [frame, setFrame] = useState(0);
  const [typed, setTyped] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [byteReady, setByteReady] = useState(() => Boolean(document.documentElement.dataset.byte));
  const { unlock } = useSecrets();
  const total = NAME.length;
  const delays = useMemo(() => Array.from({ length: COLS * ROWS }, () => Math.round(Math.random() * 520)), []);

  // Hand over straight away when the intro doesn't play.
  useEffect(() => {
    if (!play) markDone();
  }, [play]);

  useEffect(() => {
    if (stage === 'gone') return;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [stage]);

  useEffect(() => {
    const on = () => setByteReady(true);
    window.addEventListener('lm:byte-ready', on);
    return () => window.removeEventListener('lm:byte-ready', on);
  }, []);

  // Clock, running legs and the run-in.
  useEffect(() => {
    if (stage === 'gone' || stage === 'exit') return;
    const started = performance.now() - elapsed;
    const id = window.setInterval(() => {
      setElapsed(performance.now() - started);
      setFrame((f) => f + 1);
    }, 110);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage === 'run' && elapsed > 900) setStage('talk');
    if (stage === 'talk' && elapsed > MIN_MS && (byteReady || elapsed > MAX_WAIT_MS)) setStage('exit');
  }, [stage, elapsed, byteReady]);

  // Typing the speech bubble.
  useEffect(() => {
    if (stage !== 'talk') return;
    const id = window.setInterval(() => setTyped((n) => (n >= total ? n : n + 1)), 70);
    return () => window.clearInterval(id);
  }, [stage, total]);

  useEffect(() => {
    if (stage !== 'exit') return;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Ignore: the intro just plays again next time.
    }
    markDone();
    const t = window.setTimeout(() => setStage('gone'), 900);
    return () => window.clearTimeout(t);
  }, [stage]);

  useEffect(() => {
    if (stage === 'gone' || stage === 'exit') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        unlock('skip');
        setStage('exit');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, unlock]);

  if (stage === 'gone') return null;

  const running = stage === 'run';
  const progress = Math.min(100, Math.round((elapsed / MIN_MS) * (byteReady ? 100 : 90)));
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Intro">
      {/* The blocks that fall away on exit. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 grid"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
      >
        {delays.map((d, i) => (
          <span
            key={i}
            className="bg-ink"
            style={stage === 'exit' ? { animation: `block-drop 380ms cubic-bezier(.5,0,.75,0) ${d}ms forwards` } : undefined}
          />
        ))}
      </div>

      <div
        className={`relative flex h-full flex-col items-center justify-center px-6 transition-opacity duration-200 ${stage === 'exit' ? 'opacity-0' : ''}`}
      >
        <p className="sr-only">
          {NAME}, {ROLE.toLowerCase()}.
        </p>

        <div aria-hidden="true" className="w-full max-w-3xl text-center">
          <p className="extrude min-h-[1.1em] text-[clamp(2rem,7vw,4.5rem)] uppercase leading-none tracking-[0.06em] text-cream">
            {NAME.slice(0, typed)}
            {stage === 'talk' && typed < total && <span className="cursor-blink text-leaf">_</span>}
          </p>
          <p
            className={`mt-5 text-xs uppercase tracking-[0.16em] text-muted transition-opacity duration-500 sm:text-sm ${
              typed >= total ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {ROLE}
          </p>
        </div>

        <div aria-hidden="true" className="relative mt-14 h-20 w-full max-w-xl">
          <div
            className="absolute bottom-0"
            style={{
              left: running ? `${Math.min(1, elapsed / 900) * 50}%` : '50%',
              transform: `translateX(-50%) translateY(${running ? -(frame % 2) * 3 : 0}px)`,
              transition: 'left 110ms linear',
            }}
          >
            <Dog frame={running ? frame : 0} size={5} />
          </div>
        </div>
        <div aria-hidden="true" className="h-[3px] w-full max-w-xl bg-line" />

        <div aria-hidden="true" className="mt-10 flex w-full max-w-xl items-center justify-between gap-4 text-[0.65rem] uppercase tracking-[0.12em] text-muted">
          <span>Portfolio</span>
          <span className="text-cream">{String(progress).padStart(3, ' ')}%</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setStage('exit')}
        className={`absolute bottom-8 right-4 flex items-center gap-3 border-2 border-cream/70 px-4 py-2 text-[0.65rem] uppercase tracking-[0.12em] text-cream/80 hover:text-cream sm:right-8 ${
          stage === 'exit' ? 'opacity-0' : ''
        }`}
      >
        Skip intro <kbd className="border border-cream/70 px-1.5 py-0.5 text-[0.6rem]">Esc</kbd>
      </button>
    </div>
  );
}
