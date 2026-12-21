import { useEffect, useRef, type CSSProperties } from 'react';
import { useIntroDone } from '../components/Intro';
import { Icon } from '../components/Pixel';
import { CONTACTS, LINKS } from '../data';

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

export default function Hero() {
  const on = useIntroDone() ? 'on' : '';

  // The name's voxel shadow falls away from the pointer, and the heading leans towards it.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onMove = (e: PointerEvent) => {
      const el = title.current;
      if (!el) return;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      el.style.setProperty('--sx', `${(-x * 2.4).toFixed(2)}px`);
      el.style.setProperty('--sy', `${(1 - y * 1.6).toFixed(2)}px`);
      el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col justify-center pb-10 pt-28">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div>
          <p className={`fade-up ${on} inline-flex items-center gap-2 border border-line bg-well px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.12em] text-leaf`}>
            <span className="cursor-blink inline-block h-2 w-2 bg-leaf" aria-hidden="true" />
            Open to junior developer roles
          </p>

          <p className={`fade-up ${on} copy mt-8 !text-lg !text-cream/70`} style={delay(150)}>
            Hi, I'm
          </p>
          <h1
            ref={title}
            className="extrude mt-2 origin-left text-[clamp(2.8rem,9vw,6.5rem)] uppercase leading-[0.95] tracking-[0.06em] text-cream transition-transform duration-300 ease-out"
          >
            <span className={`rise ${on}`} style={delay(250)}>
              <span>Lucas</span>
            </span>
            <span className={`rise ${on}`} style={delay(380)}>
              <span>Martinez</span>
            </span>
          </h1>

          <p className={`fade-up ${on} mt-6 text-sm uppercase tracking-[0.12em] text-cream sm:text-base`} style={delay(550)}>
            Junior software developer, Manchester UK
          </p>
          <p className={`fade-up ${on} copy mt-4 max-w-[46ch] sm:!text-lg`} style={delay(650)}>
            I build web and mobile apps end to end, from the first sketch to the App Store. My latest, MasterCinema, is a
            movie-trivia game for iPhone, live in English and Spanish.
          </p>

          <div className={`fade-up ${on} mt-9 flex flex-wrap gap-3`} style={delay(800)}>
            <a href="#projects" className="btn btn-primary">
              See projects <Icon name="arrowDown" />
            </a>
            <a href={LINKS.appStore} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              MasterCinema on the App Store <Icon name="arrowUpRight" />
            </a>
          </div>

          <ul className={`fade-up ${on} mt-8 flex flex-wrap gap-6 text-[0.7rem] uppercase tracking-[0.12em] text-muted`} style={delay(900)}>
            {CONTACTS.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="link-underline !border-line !pb-0.5 hover:!border-leaf"
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative">
          {/* Byte, in 3D, is drawn over this box by the canvas in VoxelDog. */}
          <div id="byte-stage" aria-hidden="true" className="h-56 w-full sm:h-72 lg:h-[400px]" />
          <figcaption className={`fade-up ${on} copy-sm mx-auto -mt-2 max-w-[30ch] text-center !text-muted`} style={delay(1100)}>
            This is Byte. Scroll down and he'll show you around.
          </figcaption>
        </figure>
      </div>

      <a
        href="#projects"
        className={`fade-up ${on} absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[0.6rem] uppercase tracking-[0.14em] text-muted hover:text-cream sm:flex`}
        style={delay(1300)}
      >
        Start the tour
        <span className="animate-bounce">
          <Icon name="arrowDown" />
        </span>
      </a>
    </section>
  );
}
