import { useEffect, useMemo, useState } from 'react';
import { useSecrets } from '../secrets';
import { Dog } from './Pixel';

// Opening presentation: Byte runs in, introduces himself and Lucas, then the screen breaks into
// blocks that drop away to reveal the hero. Plays once per session; skipped under reduced motion.

const SEEN_KEY = 'lm-intro-seen';
const LINES = ["Hi, I'm Byte.", 'Let me introduce you to Lucas.'];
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
  const total = LINES.join(' ').length;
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
    if (stage === 'run' && elapsed > 1150) setStage('talk');
    if (stage === 'talk' && elapsed > MIN_MS && (byteReady || elapsed > MAX_WAIT_MS)) setStage('exit');
  }, [stage, elapsed, byteReady]);

  // Typing the speech bubble.
  useEffect(() => {
    if (stage !== 'talk') return;
    const id = window.setInterval(() => setTyped((n) => (n >= total ? n : n + 1)), 38);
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
  let left = typed;
  const shown = LINES.map((line) => {
    const part = line.slice(0, Math.max(0, left));
    left -= line.length + 1;
    return part;
  });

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
          {LINES.join(' ')} Lucas Martinez, junior software developer.
        </p>

        <div aria-hidden="true" className="relative h-24 w-full max-w-xl">
          <div
            className={`absolute -top-24 left-1/2 w-max -translate-x-1/2 border-2 border-cream bg-cream px-4 py-3 text-xs uppercase tracking-[0.1em] text-ink transition-opacity sm:text-sm ${
              stage === 'talk' ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {shown.map((s, i) => (
              <span key={i} className="block min-h-[1.4em]">
                {s}
              </span>
            ))}
            <span className="absolute -bottom-[10px] left-1/2 h-0 w-0 -translate-x-1/2 border-x-[8px] border-t-[10px] border-x-transparent border-t-cream" />
          </div>
          <div
            className="absolute bottom-0"
            style={{
              left: running ? `${Math.min(1, elapsed / 1100) * 50}%` : '50%',
              transform: `translateX(-50%) translateY(${running ? -(frame % 2) * 3 : 0}px)`,
              transition: 'left 110ms linear',
            }}
          >
            <Dog frame={running ? frame : 0} size={6} />
          </div>
        </div>
        <div aria-hidden="true" className="h-[3px] w-full max-w-xl bg-line" />

        <div aria-hidden="true" className="mt-10 flex w-full max-w-xl items-center justify-between gap-4 text-[0.65rem] uppercase tracking-[0.12em] text-muted">
          <span>Lucas Martinez · Portfolio</span>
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
