import { useEffect, useMemo, useRef, useState } from 'react';
import { BuildFrame, PixelCover, PopIn, TypeText, useInView, useSequence } from '../build';
import { Icon } from '../components/Pixel';
import SectionTitle from '../components/SectionTitle';
import Tilt from '../components/Tilt';
import { PROJECTS, type Project } from '../data';

// On wide screens the projects stack like cards: each one pins near the top and the next slides up
// over it, while the one underneath sinks back in 3D and dims. Screenshots change with a block wipe.

const STICK_TOP = 88; // px below the viewport top where a card pins
const STACK_STEP = 16; // each card pins a little lower, so the edges of the ones below show
const SWAP_GRID = { cols: 12, rows: 8 };

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Screenshot with a block wipe between images: blocks cover the old shot, then fall away. */
function Shots({ project, phase, onDone }: { project: Project; phase: Parameters<typeof PixelCover>[0]['phase']; onDone: () => void }) {
  const [shot, setShot] = useState(0);
  const [wipe, setWipe] = useState<'none' | 'in' | 'out'>('none');
  const pending = useRef(0);
  const current = project.shots[shot];
  const cells = SWAP_GRID.cols * SWAP_GRID.rows;
  const delays = useMemo(() => Array.from({ length: cells }, () => Math.round(Math.random() * 160)), [cells]);

  const step = (delta: number) => {
    const next = (shot + delta + project.shots.length) % project.shots.length;
    if (wipe !== 'none') return;
    if (prefersReducedMotion()) {
      setShot(next);
      return;
    }
    pending.current = next;
    setWipe('in');
  };

  useEffect(() => {
    if (wipe === 'in') {
      const t = window.setTimeout(() => {
        setShot(pending.current);
        setWipe('out');
      }, 260);
      return () => window.clearTimeout(t);
    }
    if (wipe === 'out') {
      const t = window.setTimeout(() => setWipe('none'), 320);
      return () => window.clearTimeout(t);
    }
  }, [wipe]);

  return (
    <PixelCover
      phase={phase}
      onDone={onDone}
      className={`lift aspect-[16/10] overflow-hidden border border-line bg-well lg:w-[56%] lg:shrink-0 lg:self-start`}
    >
      <img
        key={current.src}
        src={current.src}
        alt={current.alt}
        loading="lazy"
        className={`shot-in h-full w-full ${current.contain ? 'object-contain py-3' : 'object-cover'}`}
        style={{ objectPosition: current.position ?? 'center' }}
      />
      {wipe !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${SWAP_GRID.cols}, 1fr)`, gridTemplateRows: `repeat(${SWAP_GRID.rows}, 1fr)` }}
        >
          {delays.map((d, i) => (
            <span
              key={i}
              className="bg-well"
              style={{
                animation: `${wipe === 'in' ? 'wipe-in' : 'wipe-out'} 120ms steps(2) ${wipe === 'in' ? d : 160 - d}ms both`,
              }}
            />
          ))}
        </div>
      )}
      <div className="absolute bottom-2 right-2 flex gap-1">
        <button type="button" onClick={() => step(-1)} className="bg-ink/90 p-2 text-cream hover:bg-cream hover:text-ink" aria-label={`Previous ${project.name} screenshot`}>
          <Icon name="arrowLeft" />
        </button>
        <span className="flex items-center bg-ink/90 px-2 text-[0.6rem] text-muted" aria-live="polite">
          {shot + 1}/{project.shots.length}
        </span>
        <button type="button" onClick={() => step(1)} className="bg-ink/90 p-2 text-cream hover:bg-cream hover:text-ink" aria-label={`Next ${project.name} screenshot`}>
          <Icon name="arrowRight" />
        </button>
      </div>
    </PixelCover>
  );
}

function ProjectCard({ project, index, last }: { project: Project; index: number; last: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const seq = useSequence(7, inView);

  return (
    <article
      ref={ref}
      data-card
      className={`card-enter ${inView ? 'card-entered' : ''} lg:sticky ${last ? '' : 'mb-8 lg:mb-[24vh]'}`}
      style={{ top: STICK_TOP + index * STACK_STEP }}
    >
      {/* Sinks back as the next card covers it (set from Projects). */}
      <div data-stack className="stack-layer origin-top">
        <Tilt max={3}>
          <BuildFrame {...seq.props(0)} className="panel flex flex-col p-3 sm:p-4 lg:min-h-[540px] lg:flex-row lg:items-stretch lg:gap-6">
            <Shots project={project} {...seq.props(1)} />

            <div className="flex flex-1 flex-col px-1 pb-2 pt-6 sm:px-2 lg:pt-2">
              <p className="mb-3 text-[0.6rem] uppercase tracking-[0.14em] text-muted">
                {String(index + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}
              </p>
              {project.badge && (
                <p className="mb-3 inline-flex items-center gap-2 self-start border border-leaf/60 px-2 py-1 text-[0.6rem] uppercase tracking-[0.12em] text-leaf">
                  <span className="cursor-blink inline-block h-2 w-2 bg-leaf" aria-hidden="true" />
                  {project.badge}
                </p>
              )}
              <h3 className="text-xl uppercase tracking-[0.12em] sm:text-2xl">
                <TypeText text={project.name} cps={18} {...seq.props(2)} />
              </h3>
              <p className="copy-sm mt-4 max-w-[62ch]">
                <TypeText text={project.tagline} cps={90} {...seq.props(3)} />
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.08em] text-leaf">
                <TypeText text={project.stat} cps={45} {...seq.props(4)} />
              </p>
              <PopIn {...seq.props(5)}>
                <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${project.name} tech stack`}>
                  {project.stack.map((t) => (
                    <li key={t} className="tag">
                      {t}
                    </li>
                  ))}
                </ul>
              </PopIn>
              <PopIn {...seq.props(6)} className="mt-auto">
                <div className="flex flex-wrap gap-6 pt-6 text-xs uppercase tracking-[0.1em]">
                  {project.live && (
                    <a href={project.live} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex items-center gap-2">
                      {project.liveLabel ?? 'Play it'} <Icon name="arrowUpRight" />
                    </a>
                  )}
                  {project.code ? (
                    <a href={project.code} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex items-center gap-2">
                      Code <Icon name="arrowUpRight" />
                    </a>
                  ) : (
                    <span className="text-muted">Private repo</span>
                  )}
                </div>
              </PopIn>
            </div>
          </BuildFrame>
        </Tilt>
      </div>
    </article>
  );
}

export default function Projects() {
  const list = useRef<HTMLDivElement>(null);

  // Card stack: how far the next card has slid over each one drives its sink-back.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    if (prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      const cards = [...(list.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];
      const h = window.innerHeight;
      cards.forEach((card, i) => {
        const layer = card.querySelector<HTMLElement>('[data-stack]');
        if (!layer) return;
        const next = cards[i + 1];
        if (!wide.matches || !next) {
          layer.style.transform = '';
          layer.style.filter = '';
          return;
        }
        const nextPin = STICK_TOP + (i + 1) * STACK_STEP;
        const cover = Math.min(1, Math.max(0, (h - next.getBoundingClientRect().top) / (h - nextPin)));
        layer.style.transform = `perspective(1400px) translateY(${(-cover * 14).toFixed(1)}px) scale(${(1 - cover * 0.06).toFixed(4)}) rotateX(${(cover * 7).toFixed(2)}deg)`;
        layer.style.filter = cover > 0.01 ? `brightness(${(1 - cover * 0.55).toFixed(3)})` : '';
      });
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section aria-labelledby="projects" className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
      <SectionTitle id="projects" sub="Every one designed, coded, tested and shipped by me. One is on the App Store, and the rest are live and playable right now.">
        Projects
      </SectionTitle>
      <div ref={list} className="relative">
        {PROJECTS.map((p, i) => (
          <ProjectCard key={p.id} project={p} index={i} last={i === PROJECTS.length - 1} />
        ))}
      </div>
    </section>
  );
}
