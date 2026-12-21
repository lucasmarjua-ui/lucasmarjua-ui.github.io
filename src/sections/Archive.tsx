import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { CONTACTS } from "../data";
import { START_TAPE, TAPES, TIMELINE, type Tape } from "./archive-data";
import Emblem, { EmblemArt } from "./Emblem";
import "./archive.css";

// Projects as a curved shelf of VHS tapes. Spines stand on an arc that recedes into depth on both
// sides; the centre tape turns 90° to show its cover. Drag, arrows, keys or the timeline move the
// shelf; clicking the cover grows a sheet out of it with the project's details, and its cover art
// bleeds in like ink. One requestAnimationFrame loop plus the Web Animations API.

const N = TAPES.length;
const COPIES = 7; // the tapes repeat round the shelf so it never runs out
const TOTAL = N * COPIES;
const P = 1400; // CSS perspective
const EASE = "cubic-bezier(.2,.8,.2,1)";
const INK = [
  [150, 330, 0],
  [340, 600, 120],
  [250, 120, 220],
  [90, 760, 300],
  [400, 250, 360],
  [260, 860, 420],
  [230, 470, 180],
];

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const mod = (a: number, n: number) => ((a % n) + n) % n;

function tapeVars(t: Tape) {
  return {
    "--cloth": t.colors.cloth,
    "--foil": t.colors.foil,
    "--acc": t.colors.accent,
  } as CSSProperties;
}

function Cover({ tape }: { tape: Tape }) {
  return (
    <div className="ar-cv-in">
      <p className="ar-cv-top">A Lucas Martinez {tape.kind.toLowerCase()}</p>
      <p className="ar-cv-title">
        {tape.cover.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
      <span className="ar-orn" aria-hidden="true" />
      <Emblem id={tape.id} className="ar-cv-art" />
      <p className="ar-cv-blurb">{tape.blurb}</p>
      <div className="ar-cv-foot">
        <span>Martinez</span>
        <span className="ar-vhs">VHS</span>
      </div>
    </div>
  );
}

function Spine({ tape }: { tape: Tape }) {
  return (
    <div className="ar-sp-in">
      <span className="ar-band" aria-hidden="true" />
      <Emblem id={tape.id} className="ar-sp-art" />
      <p className="ar-sp-title">{tape.cover.join(" ")}</p>
      <p className="ar-sp-by">Martinez</p>
      <span className="ar-vhs">VHS</span>
      <span className="ar-band" aria-hidden="true" />
    </div>
  );
}

export default function Archive() {
  const section = useRef<HTMLElement>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLButtonElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const caption = useRef<{
    title: HTMLDivElement | null;
    sub: HTMLDivElement | null;
    year: HTMLDivElement | null;
  }>({ title: null, sub: null, year: null });
  const sheet = useRef<HTMLDivElement>(null);
  const poster = useRef<SVGSVGElement>(null);
  const engine = useRef<{
    step: (d: number) => void;
    go: (i: number) => void;
    coverRect: () => DOMRect | null;
    snap: () => void;
  } | null>(null);
  const detailOpen = useRef(false);
  const [active, setActive] = useState(START_TAPE);
  const [detail, setDetail] = useState<number | null>(null);

  // --- Detail sheet -------------------------------------------------------------------------
  const openDetail = useCallback((i: number) => {
    if (detailOpen.current) return;
    engine.current?.snap();
    detailOpen.current = true;
    setDetail(i);
  }, []);

  const closeDetail = useCallback(() => {
    const el = sheet.current;
    if (!el || !detailOpen.current) return;
    const r = engine.current?.coverRect();
    const done = () => {
      el.getAnimations().forEach((a) => a.cancel());
      detailOpen.current = false;
      setDetail(null);
      document.documentElement.style.overflow = "";
      section.current
        ?.querySelector<HTMLElement>(".ar-shelf")
        ?.focus({ preventScroll: true });
    };
    if (!r || reducedMotion()) return done();
    el.animate(
      [
        { clipPath: "inset(0 round 0)" },
        {
          clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)`,
        },
      ],
      { duration: 850, easing: "cubic-bezier(.76,0,.18,1)", fill: "forwards" },
    ).onfinish = done;
  }, []);

  // Grow the sheet out of the cover (before the first paint), then rise the text and bleed the poster in.
  useLayoutEffect(() => {
    if (detail === null) return;
    const el = sheet.current;
    if (!el) return;
    const quick = reducedMotion();
    const r = engine.current?.coverRect();
    document.documentElement.style.overflow = "hidden";
    if (r) {
      el.animate(
        [
          {
            clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)`,
          },
          { clipPath: "inset(0 round 0)" },
        ],
        {
          duration: quick ? 1 : 1050,
          easing: "cubic-bezier(.76,0,.18,1)",
          fill: "both",
        },
      );
    }
    el.querySelectorAll<HTMLElement>(".ar-rise > *").forEach((line, i) =>
      line.animate([{ transform: "translateY(110%)" }, { transform: "none" }], {
        duration: quick ? 1 : 900,
        delay: quick ? 0 : 620 + i * 75,
        easing: EASE,
        fill: "both",
      }),
    );
    el.querySelector<HTMLElement>(".ar-close")?.focus({ preventScroll: true });
  }, [detail]);

  // Poster: seven ink blots grow, warped by turbulence, revealing the cover art.
  useEffect(() => {
    if (detail === null) return;
    const circles = [
      ...(poster.current?.querySelectorAll("mask circle") ?? []),
    ];
    const quick = reducedMotion();
    const start = performance.now() + (quick ? -5000 : 520);
    let raf = 0;
    const tick = () => {
      const now = performance.now();
      let running = false;
      circles.forEach((c, i) => {
        const p = Math.min(1, Math.max(0, (now - start - INK[i][2]) / 1250));
        if (p < 1) running = true;
        c.setAttribute("r", String(720 * (1 - Math.pow(1 - p, 3))));
      });
      if (running) raf = requestAnimationFrame(tick);
    };
    circles.forEach((c) => c.setAttribute("r", "0"));
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [detail]);

  useEffect(() => {
    if (detail === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail, closeDetail]);

  // --- Shelf engine ----------------------------------------------------------------------------
  useEffect(() => {
    const root = section.current;
    const shelfEl = shelf.current;
    const probeEl = probe.current;
    if (!root || !shelfEl || !probeEl) return;
    const quick = reducedMotion();
    const tapes = [...shelfEl.querySelectorAll<HTMLElement>(".ar-tape")];
    const faces = tapes.map((t) => ({
      sp: t.querySelector<HTMLElement>(".ar-sp")!,
      cv: t.querySelector<HTMLElement>(".ar-cv")!,
    }));
    const lift = new Float32Array(TOTAL);

    let W = 0;
    let H = 0;
    let ws = 0;
    let d = 0;
    let gap = 0;
    let U = 0;
    let XS = new Float32Array(1);
    let shelfCy = 0;

    const measure = () => {
      W = root.clientWidth;
      H = probeEl.offsetHeight;
      ws = (H * 142) / 840;
      d = (H * 474) / 900;
      gap = H * 0.035;
      U = W < 768 ? H * 1.05 : H * 1.3;
      shelfEl.style.setProperty("--ws", `${ws}px`);
      shelfEl.style.setProperty("--d", `${d}px`);
      shelfEl.style.setProperty("--h", `${H}px`);
      const steps = Math.ceil((3 * U) / 2) + 2;
      XS = new Float32Array(steps);
      for (let i = 1; i < steps; i++) {
        const u = (i - 1) * 2;
        XS[i] = XS[i - 1] + 2 / (1 + Math.pow(u / U, 1.6));
      }
      shelfCy = shelfEl.offsetTop + shelfEl.offsetHeight / 2;
      if (ring.current) {
        ring.current.style.left = `${W / 2 - d / 2 - 6}px`;
        ring.current.style.top = `${shelfCy + 0.36 * H}px`;
      }
    };
    const xsc = (u: number) =>
      Math.sign(u) * XS[Math.min(XS.length - 1, Math.round(Math.abs(u) / 2))];
    const scl = (u: number) => 1 / (1 + Math.pow(Math.abs(u) / U, 1.6));
    const B = (r: number) =>
      Math.abs(r) < 1
        ? (r + Math.sin(Math.PI * r) / Math.PI) / 2
        : Math.sign(r) * 0.5;
    const F = (r: number) => r * (ws + gap) + (d - ws + 1.4 * gap) * B(r);
    const rel = (v: number, s: number) => {
      let r = mod(v - s, TOTAL);
      if (r >= TOTAL / 2) r -= TOTAL;
      return r;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);

    let T = START_TAPE + N * 3;
    let s = T;
    let shown = START_TAPE;
    let tiltX = 0;
    let tiltY = 0;
    let year = TAPES[START_TAPE].day;
    let hover = -1;

    // Which tape is under a screen point. Measured from the faces' rectangles rather than the
    // browser's 3D hit testing, which is unreliable across preserve-3d layers; nearer the
    // middle of the shelf means nearer the viewer, so that tape wins an overlap.
    const pick = (x: number, y: number) => {
      let best = -1;
      let bestR = Infinity;
      for (let v = 0; v < TOTAL; v++) {
        const r = Math.abs(rel(v, s));
        if (r >= bestR) continue;
        const b = (r < 0.5 ? faces[v].cv : faces[v].sp).getBoundingClientRect();
        if (
          b.width &&
          x >= b.left &&
          x <= b.right &&
          y >= b.top &&
          y <= b.bottom
        ) {
          best = v;
          bestR = r;
        }
      }
      return best;
    };
    let dragging = false;
    let dragged = false;
    let drag0 = { x: 0, T: 0 };
    let wheelTimer = 0;
    const mouse = { x: -999, y: -999, cx: -999, cy: -999, inside: false };
    let cursorState = "";
    let last = performance.now();
    let visible = true;

    const swapCaption = (i: number, dir: number) => {
      const t = TAPES[i];
      const parts: [HTMLDivElement | null, string][] = [
        [caption.current.title, t.project.name],
        [caption.current.sub, t.sub],
        [caption.current.year, `${t.month} — ${t.genre}`],
      ];
      for (const [mask, text] of parts) {
        if (!mask) continue;
        const next = document.createElement("span");
        next.textContent = text;
        const old = [...mask.children] as HTMLElement[];
        mask.appendChild(next);
        if (quick) {
          old.forEach((o) => o.remove());
          continue;
        }
        next.animate(
          [{ transform: `translateY(${dir * 105}%)` }, { transform: "none" }],
          { duration: 650, easing: EASE, fill: "both" },
        );
        old.forEach((o) => {
          const from = getComputedStyle(o).transform;
          o.animate(
            [
              { transform: from === "none" ? "none" : from },
              { transform: `translateY(${-dir * 105}%)` },
            ],
            {
              duration: 650,
              easing: EASE,
              fill: "both",
            },
          ).onfinish = () => o.remove();
        });
      }
    };
    swapCaption(START_TAPE, 1);

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Spring towards the target, keeping s inside the middle copies.
      s = quick ? T : s + (T - s) * (1 - Math.exp(-(dragging ? 18 : 5.2) * dt));
      if (s > N * 5) {
        s -= N;
        T -= N;
      } else if (s < N * 2) {
        s += N;
        T += N;
      }

      const current = mod(Math.round(s), N);
      if (current !== shown) {
        swapCaption(current, Math.sign(T - s) || 1);
        shown = current;
        setActive(current);
      }

      // Timeline: between the tapes either side of s; jumps at the halfway point on the wrap.
      const f = Math.floor(s);
      const a = TAPES[mod(f, N)].day;
      const b = TAPES[mod(f + 1, N)].day;
      const frac = s - f;
      const wantYear = b < a ? (frac < 0.5 ? a : b) : a + (b - a) * frac;
      year =
        Math.abs(wantYear - year) > 40 || quick
          ? wantYear
          : year + (wantYear - year) * (1 - Math.exp(-14 * dt));
      if (dot.current)
        dot.current.style.left = `${((year - TIMELINE.from) / (TIMELINE.to - TIMELINE.from)) * 100}%`;

      // Cover tilt follows the pointer.
      const settled = Math.abs(T - s) < 0.3;
      const rootRect = root.getBoundingClientRect();
      const mx = mouse.x - rootRect.left;
      const my = mouse.y - rootRect.top;
      const onCover =
        mouse.inside &&
        settled &&
        !detailOpen.current &&
        Math.abs(mx - W / 2) < 0.55 * d &&
        Math.abs(my - shelfCy) < 0.55 * H;
      const wantTY = onCover
        ? ((mx - W / 2) / (0.55 * d)) * 8
        : mouse.inside
          ? ((mx - W / 2) / W) * 4
          : 0;
      const wantTX = onCover ? (-(my - shelfCy) / (H / 2)) * 5 : 0;
      const kt = quick ? 1 : 1 - Math.exp(-7 * dt);
      tiltY += (wantTY - tiltY) * kt;
      tiltX += (wantTX - tiltX) * kt;

      if (visible) {
        const kl = quick ? 1 : 1 - Math.exp(-12 * dt);
        for (let v = 0; v < TOTAL; v++) {
          const r = rel(v, s);
          const el = tapes[v];
          const u = F(r);
          if (Math.abs(u) > U * 1.95) {
            if (el.style.visibility !== "hidden")
              el.style.visibility = "hidden";
            continue;
          }
          if (el.style.visibility) el.style.visibility = "";
          const o = smoothstep(Math.max(0, 1 - Math.abs(r)));
          lift[v] +=
            ((v === hover && Math.abs(r) > 0.5 ? 1 : 0) - lift[v]) * kl;
          const sc = scl(u);
          const k = 1 / sc;
          const z = P * (1 - k) + o * H * 0.1;
          const x = xsc(u) * k;
          const y =
            (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - lift[v] * H * 0.05) *
            k;
          const ry =
            Math.sign(u) * Math.min(1, Math.abs(u) / U) * 26 * (1 - o) -
            90 * o +
            tiltY * o;
          el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${(tiltX * o).toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
          el.style.zIndex = String(Math.round(3000 + z));
          faces[v].sp.style.setProperty(
            "--shade",
            Math.min(0.6, o * 0.55 + (1 - sc) * 0.32).toFixed(3),
          );
          faces[v].cv.style.setProperty("--shade", ((1 - o) * 0.82).toFixed(3));
        }
      }

      if (ring.current) {
        const p = detailOpen.current
          ? 0
          : smoothstep(Math.max(0, 1 - Math.abs(T - s) * 3));
        ring.current.style.transform = `translate(-50%,-50%) scale(${p.toFixed(3)})`;
      }

      // Custom cursor (fine pointers, inside the archive only).
      if (cursor.current) {
        const kc = 1 - Math.exp(-16 * dt);
        mouse.cx += (mouse.x - mouse.cx) * kc;
        mouse.cy += (mouse.y - mouse.cy) * kc;
        cursor.current.style.transform = `translate(${mouse.cx}px,${mouse.cy}px)`;
        const target = document.elementFromPoint(mouse.x, mouse.y);
        const state =
          !mouse.inside || detailOpen.current
            ? "off"
            : onCover
              ? "open"
              : target?.closest("button, a, .ar-timeline")
                ? "btn"
                : hover >= 0
                  ? "spine"
                  : "";
        if (state !== cursorState) {
          cursor.current.dataset.state = state;
          cursorState = state;
        }
      }

      raf = requestAnimationFrame(frame);
    };
    let raf = requestAnimationFrame(frame);

    // Only animate the shelf while the section is on screen.
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), {
      rootMargin: "100px",
    });
    io.observe(root);

    const go = (i: number) => {
      // Shortest way round to tape i.
      const cur = mod(Math.round(T), N);
      let diff = i - cur;
      if (diff > N / 2) diff -= N;
      if (diff < -N / 2) diff += N;
      T = Math.round(T) + diff;
    };
    engine.current = {
      step: (dlt) => (T = Math.round(T) + dlt),
      go,
      snap: () => {
        T = Math.round(T);
        s = T;
      },
      coverRect: () => {
        const v = tapes.findIndex((_, i) => Math.abs(rel(i, s)) < 0.5);
        return v >= 0 ? faces[v].cv.getBoundingClientRect() : null;
      },
    };

    // Pointer: drag to scrub, click a tape to bring it forward or open it.
    const onDown = (e: PointerEvent) => {
      if (detailOpen.current || (e.target as Element).closest("button, a"))
        return;
      dragging = true;
      dragged = false;
      drag0 = { x: e.clientX, T };
    };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (mouse.cx < -900) {
        mouse.cx = e.clientX;
        mouse.cy = e.clientY;
      }
      hover =
        mouse.inside && !detailOpen.current ? pick(e.clientX, e.clientY) : -1;
      if (!dragging) return;
      const dx = e.clientX - drag0.x;
      if (Math.abs(dx) > 5) {
        dragged = true;
        shelfEl.setPointerCapture?.(e.pointerId);
      }
      if (dragged) T = drag0.T - dx / (ws + gap);
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (dragged) {
        T = Math.round(T);
        return;
      }
      const v = pick(e.clientX, e.clientY);
      if (v < 0) return;
      const r = rel(v, s);
      if (Math.abs(r) < 0.5) openDetail(mod(v, N));
      else T = Math.round(T + r);
    };
    // Sideways wheel or trackpad swipes move the shelf; vertical scrolling stays with the page.
    const onWheel = (e: WheelEvent) => {
      if (detailOpen.current || Math.abs(e.deltaX) <= Math.abs(e.deltaY))
        return;
      e.preventDefault();
      T += (e.deltaX / (ws + gap)) * 0.5;
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => (T = Math.round(T)), 160);
    };
    const onEnter = () => (mouse.inside = true);
    const onLeave = () => {
      mouse.inside = false;
      hover = -1;
    };

    shelfEl.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    shelfEl.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.clearTimeout(wheelTimer);
      shelfEl.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      shelfEl.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      engine.current = null;
    };
  }, [openDetail]);

  const onShelfKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") engine.current?.step(-1);
    else if (e.key === "ArrowRight") engine.current?.step(1);
    else if (e.key === "Enter" || e.key === " ") openDetail(active);
    else return;
    e.preventDefault();
  };

  const onTimeline = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const day =
      TIMELINE.from +
      ((e.clientX - r.left) / r.width) * (TIMELINE.to - TIMELINE.from);
    let best = 0;
    TAPES.forEach((t, i) => {
      if (Math.abs(t.day - day) < Math.abs(TAPES[best].day - day)) best = i;
    });
    engine.current?.go(best);
  };

  const open = detail === null ? null : TAPES[detail];
  const ticks = [];
  for (let day = TIMELINE.from; day <= TIMELINE.to; day += 7) ticks.push(day);

  return (
    <section ref={section} aria-labelledby="projects" className="ar">
      <h2
        id="projects"
        className="sr-only"
        style={{ scrollMarginTop: "-5rem" }}
      >
        Projects
      </h2>
      <div ref={probe} className="ar-probe" aria-hidden="true" />
      <div className="ar-grain" aria-hidden="true" />

      <div className="ar-top">
        <p className="ar-lbl ar-brand">
          Lucas Martinez <span className="ar-line" /> Project archive
        </p>
        <p className="ar-lbl ar-count">{String(N).padStart(2, "0")} tapes</p>
      </div>

      <p className="ar-kanji ar-kanji-l" aria-hidden="true">
        作品
      </p>
      <p className="ar-kanji ar-kanji-r" aria-hidden="true">
        の記録
      </p>
      <div className="ar-floor" aria-hidden="true" />
      {/* Byte, the 3D terrier, sits here and watches the tapes while the archive is on screen. */}
      <span
        className="ar-spot"
        data-byte-spot="floor"
        data-byte-face="right"
        aria-hidden="true"
      />

      <div
        ref={shelf}
        className="ar-shelf"
        role="group"
        aria-roledescription="carousel"
        aria-label="Project tapes. Use the left and right arrow keys to browse, Enter to open."
        tabIndex={0}
        onKeyDown={onShelfKey}
      >
        <div className="ar-stage" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, v) => {
            const tape = TAPES[v % N];
            return (
              <div
                key={v}
                className="ar-tape"
                data-v={v}
                style={tapeVars(tape)}
              >
                <div className="ar-face ar-sp">
                  <Spine tape={tape} />
                </div>
                <div className="ar-face ar-cv">
                  <Cover tape={tape} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        ref={ring}
        type="button"
        className="ar-ring"
        onClick={() => openDetail(active)}
        aria-label={`Open ${TAPES[active].project.name}`}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
        </svg>
      </button>

      <div className="ar-cap" aria-live="polite">
        <div
          className="ar-mask ar-cap-title"
          ref={(el) => (caption.current.title = el)}
        />
        <div
          className="ar-mask ar-cap-sub ar-lbl"
          ref={(el) => (caption.current.sub = el)}
        />
        <span className="ar-rule" aria-hidden="true" />
        <div
          className="ar-mask ar-cap-year"
          ref={(el) => (caption.current.year = el)}
        />
      </div>
      <button
        type="button"
        className="ar-arrow ar-arrow-l"
        onClick={() => engine.current?.step(-1)}
        aria-label="Previous project"
      >
        <svg viewBox="0 0 25 12" aria-hidden="true">
          <path d="M6 1L1 6l5 5M1 6h23" />
        </svg>
      </button>
      <button
        type="button"
        className="ar-arrow ar-arrow-r"
        onClick={() => engine.current?.step(1)}
        aria-label="Next project"
      >
        <svg viewBox="0 0 25 12" aria-hidden="true">
          <path d="M19 1l5 5-5 5M24 6H1" />
        </svg>
      </button>

      <div className="ar-timeline" onClick={onTimeline} aria-hidden="true">
        <span className="ar-tl-line" />
        {ticks.map((day) => {
          const major =
            TIMELINE.starts.includes(day) ||
            TIMELINE.starts.some((m) => day - m >= 0 && day - m < 7);
          return (
            <span
              key={day}
              className={`ar-tick ${major ? "ar-major" : ""}`}
              style={{
                left: `${((day - TIMELINE.from) / (TIMELINE.to - TIMELINE.from)) * 100}%`,
              }}
            />
          );
        })}
        {TIMELINE.months.map((m, i) => (
          <span
            key={m}
            className="ar-tl-label"
            style={{
              left: `${((TIMELINE.starts[i] - TIMELINE.from) / (TIMELINE.to - TIMELINE.from)) * 100}%`,
              transform: i === 0 ? "none" : undefined,
            }}
          >
            {m} 26
          </span>
        ))}
        <span ref={dot} className="ar-tl-dot" />
      </div>

      <div className="ar-foot">
        <p className="ar-lbl">© {new Date().getFullYear()} Lucas Martinez</p>
        <p className="ar-lbl">
          {CONTACTS.filter((c) => c.href.startsWith("http")).map((c, i) => (
            <span key={c.label}>
              {i > 0 && " / "}
              <a href={c.href} target="_blank" rel="noopener noreferrer">
                {c.label}
              </a>
            </span>
          ))}
        </p>
      </div>

      {/* Screen readers and keyboard users get every project as a plain list too. */}
      <ul className="sr-only">
        {TAPES.map((t, i) => (
          <li key={t.id}>
            <button type="button" onClick={() => openDetail(i)}>
              Open {t.project.name}: {t.genre.toLowerCase()}, {t.month}
            </button>
          </li>
        ))}
      </ul>

      <div
        ref={cursor}
        className="ar-cursor"
        data-state="off"
        aria-hidden="true"
      >
        <span className="ar-cursor-ring" />
        <span className="ar-cursor-dot" />
        <span className="ar-cursor-label">
          Open
          <br />
          開く
        </span>
      </div>

      {open &&
        createPortal(
          <div
            ref={sheet}
            className="ar-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ar-detail-title"
            style={tapeVars(open)}
          >
            <button
              type="button"
              className="ar-close ar-lbl"
              onClick={closeDetail}
            >
              Close / 閉じる
            </button>
            <p className="ar-lbl ar-detail-brand">
              Lucas Martinez <span className="ar-line" /> Project archive
            </p>
            <div className="ar-detail-grid">
              <div className="ar-detail-text">
                <div className="ar-rise">
                  <p className="ar-lbl ar-detail-sub">{open.sub}</p>
                </div>
                <div className="ar-rise">
                  <h3 id="ar-detail-title" className="ar-detail-title">
                    {open.project.name}
                  </h3>
                </div>
                <div className="ar-rise">
                  <p className="ar-detail-meta">
                    {open.month} / {open.genre} / {open.project.stat}
                  </p>
                </div>
                <div className="ar-rise">
                  <p className="ar-detail-syn">{open.project.tagline}</p>
                </div>
                <div className="ar-rise">
                  <ul
                    className="ar-detail-stack"
                    aria-label={`${open.project.name} tech stack`}
                  >
                    {open.project.stack.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="ar-rise">
                  <p className="ar-detail-credit">
                    Designed, built and shipped by Lucas Martinez.
                  </p>
                </div>
                <div className="ar-rise">
                  <div className="ar-detail-actions">
                    {open.project.live && (
                      <a
                        className="ar-btn"
                        href={open.project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {open.project.liveLabel ?? "Play it"}
                      </a>
                    )}
                    {open.project.code ? (
                      <a
                        className="ar-btn ar-btn-ghost"
                        href={open.project.code}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Code
                      </a>
                    ) : (
                      <span className="ar-lbl ar-muted">Private repo</span>
                    )}
                  </div>
                </div>
              </div>
              <figure className="ar-detail-art">
                <svg
                  ref={poster}
                  className="ar-poster"
                  viewBox="0 0 474 900"
                  role="img"
                  aria-label={`${open.project.name} cover art`}
                >
                  <defs>
                    <filter
                      id="ar-ink"
                      x="-20%"
                      y="-20%"
                      width="140%"
                      height="140%"
                    >
                      <feTurbulence
                        type="fractalNoise"
                        baseFrequency="0.011"
                        numOctaves={3}
                        seed={7}
                      />
                      <feDisplacementMap
                        in="SourceGraphic"
                        scale={120}
                        xChannelSelector="R"
                        yChannelSelector="G"
                      />
                    </filter>
                    <mask id="ar-ink-mask">
                      <g filter="url(#ar-ink)">
                        {INK.map(([cx, cy], i) => (
                          <circle key={i} cx={cx} cy={cy} r={0} fill="#fff" />
                        ))}
                      </g>
                    </mask>
                    <clipPath id="ar-poster-clip">
                      <rect width="474" height="900" rx="4" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#ar-poster-clip)" mask="url(#ar-ink-mask)">
                    <rect className="ar-c" width="474" height="900" />
                    <rect
                      className="ar-l ar-thin"
                      x="22"
                      y="22"
                      width="430"
                      height="856"
                    />
                    <rect
                      className="ar-l ar-thin"
                      x="32"
                      y="32"
                      width="410"
                      height="836"
                    />
                    <text className="ar-p-top" x="237" y="90">
                      A LUCAS MARTINEZ {open.kind}
                    </text>
                    {open.cover.map((line, i) => (
                      <text
                        key={line}
                        className="ar-p-title"
                        x="237"
                        y={206 + i * 100}
                      >
                        {line}
                      </text>
                    ))}
                    <path className="ar-l ar-thin" d="M167 352h55M252 352h55" />
                    <path className="ar-f" d="M237 344l8 8-8 8-8-8z" />
                    <g transform="translate(57 382) scale(1.8)">
                      <EmblemArt id={open.id} />
                    </g>
                    <text className="ar-p-blurb" x="237" y="790">
                      {open.blurb}
                    </text>
                    <text className="ar-p-foot" x="62" y="842">
                      MARTINEZ
                    </text>
                    <rect
                      className="ar-l ar-thin"
                      x="364"
                      y="824"
                      width="48"
                      height="24"
                    />
                    <text
                      className="ar-p-foot"
                      x="388"
                      y="842"
                      textAnchor="middle"
                    >
                      VHS
                    </text>
                  </g>
                </svg>
              </figure>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
