import { useEffect, useMemo, useState } from 'react';
import { DOG_FRAMES } from '../components/Pixel';
import { LINKS } from '../data';

const NAV = [
  { label: 'Projects', href: '#projects' },
  { label: 'About', href: '#about' },
  { label: 'Log', href: '#log' },
  { label: 'Contact', href: '#contact' },
];

const DOG_COLORS: Record<string, string> = { o: '#e5804f', d: '#9a4f2c', k: '#141412', w: '#f3d9b8' };

/** The dachshund logo, drawn in block by block from tail to nose as the page scrolls. */
function ScrollDog({ progress }: { progress: number }) {
  const cells = useMemo(() => {
    const rows = DOG_FRAMES[0];
    const list: { x: number; y: number; fill: string }[] = [];
    rows.forEach((row, y) => [...row].forEach((c, x) => DOG_COLORS[c] && list.push({ x, y, fill: DOG_COLORS[c] })));
    // Column by column, bottom to top, so it reads as a progress bar shaped like Byte.
    return list.sort((a, b) => a.x - b.x || b.y - a.y);
  }, []);
  const lit = Math.round(progress * cells.length);

  return (
    <svg viewBox="0 0 16 11" width={40} height={27.5} shapeRendering="crispEdges" aria-hidden="true">
      {cells.map((c, i) => (
        <rect
          key={`${c.x}-${c.y}`}
          x={c.x}
          y={c.y}
          width={1.02}
          height={1.02}
          fill={i < lit ? c.fill : '#2e302b'}
          style={{ transition: 'fill 120ms steps(2)' }}
        />
      ))}
    </svg>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState('');

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 40);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        // Fully drawn a little before the very bottom, so it always completes.
        setProgress(max > 0 ? Math.min(1, window.scrollY / (max * 0.96)) : 1);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Highlight the section currently under the header.
  useEffect(() => {
    const targets = NAV.map((n) => document.querySelector(n.href)?.closest('section')).filter(Boolean) as Element[];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`#${entry.target.querySelector('h2')?.id ?? ''}`);
        }
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors ${
        scrolled ? 'border-line bg-ink/85 backdrop-blur-md' : 'border-transparent'
      }`}
    >
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <a href="#top" className="group flex items-center gap-3 text-sm tracking-[0.06em]" aria-label="Lucas Martinez, back to top">
          <span className="transition-transform duration-150 group-hover:-translate-y-0.5">
            <ScrollDog progress={progress} />
          </span>
          <span className="hidden sm:inline">Lucas Martinez</span>
        </a>
        <ul className="flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.05em] text-muted sm:gap-8 sm:text-xs">
          {NAV.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                aria-current={active === link.href ? 'true' : undefined}
                className={`relative py-1 transition-colors hover:text-cream ${active === link.href ? 'text-cream' : ''}`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-1 left-0 h-[3px] bg-leaf transition-[width] duration-200 ease-[steps(4)] ${
                    active === link.href ? 'w-full' : 'w-0'
                  }`}
                />
              </a>
            </li>
          ))}
          <li className="hidden sm:block">
            <a href={LINKS.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-cream">
              GitHub
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
