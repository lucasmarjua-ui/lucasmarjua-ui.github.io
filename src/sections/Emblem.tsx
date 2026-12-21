import { DOG_FRAMES } from "../components/Pixel";

// Engraved emblems for the archive's book covers, one per project, all drawn the same way: a
// double-ringed medallion, line work in the tape's foil, solid shapes in its accent ink. They are
// SVG groups in a 200 × 200 box so the same drawing serves the spine, the cover and the poster.
// Colours come from the classes in archive.css (ar-l line, ar-f foil, ar-a accent, ar-c cloth).

const INVADER = [
  "..x.....x..",
  "...x...x...",
  "..xxxxxxx..",
  ".xx.xxx.xx.",
  "xxxxxxxxxxx",
  "x.xxxxxxx.x",
  "x.x.....x.x",
  "...xx.xx...",
];

function cells(
  rows: string[],
  size: number,
  x0: number,
  y0: number,
  pick: (ch: string) => string | null,
) {
  return rows.flatMap((row, y) =>
    [...row].map((ch, x) => {
      const cls = pick(ch);
      return cls ? (
        <rect
          key={`${x}-${y}`}
          className={cls}
          x={x0 + x * size}
          y={y0 + y * size}
          width={size + 0.4}
          height={size + 0.4}
        />
      ) : null;
    }),
  );
}

function Star({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <path
      className="ar-f"
      d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`}
    />
  );
}

const ART: Record<string, () => JSX.Element> = {
  // A clapperboard snapping shut in front of a film reel.
  mastercinema: () => (
    <>
      <circle className="ar-l" cx="78" cy="112" r="40" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          className="ar-l"
          cx={78 + 22 * Math.cos((a * Math.PI) / 180)}
          cy={112 + 22 * Math.sin((a * Math.PI) / 180)}
          r="8"
        />
      ))}
      <circle className="ar-f" cx="78" cy="112" r="5" />
      <rect className="ar-a" x="96" y="100" width="72" height="50" />
      <rect className="ar-l" x="96" y="100" width="72" height="50" />
      <path
        className="ar-l"
        d="M104 116h56M104 128h40M104 140h48"
        opacity=".75"
      />
      <g transform="rotate(-16 96 98)">
        <rect className="ar-f" x="96" y="86" width="72" height="12" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            className="ar-c"
            d={`M${102 + i * 18} 86h8l-6 12h-8z`}
          />
        ))}
      </g>
      <Star x={150} y={60} r={7} />
      <Star x={46} y={60} r={4} />
      <Star x={166} y={160} r={4} />
    </>
  ),
  // A paw pressed inside a heart: dogs matched for a walk.
  pawmatch: () => (
    <>
      <path
        className="ar-a"
        d="M100 162C42 124 38 64 74 58c15-2 26 10 26 22 0-12 11-24 26-22 36 6 32 66-26 104z"
      />
      <path
        className="ar-l"
        d="M100 162C42 124 38 64 74 58c15-2 26 10 26 22 0-12 11-24 26-22 36 6 32 66-26 104z"
      />
      <ellipse className="ar-f" cx="100" cy="122" rx="17" ry="14" />
      <ellipse
        className="ar-f"
        cx="79"
        cy="102"
        rx="6.5"
        ry="8"
        transform="rotate(-24 79 102)"
      />
      <ellipse className="ar-f" cx="92" cy="90" rx="6.5" ry="8.5" />
      <ellipse className="ar-f" cx="108" cy="90" rx="6.5" ry="8.5" />
      <ellipse
        className="ar-f"
        cx="121"
        cy="102"
        rx="6.5"
        ry="8"
        transform="rotate(24 121 102)"
      />
      <path
        className="ar-l"
        d="M150 52c-8 0-13 6-13 12 0 9 13 22 13 22s13-13 13-22c0-6-5-12-13-12z"
      />
      <circle className="ar-f" cx="150" cy="64" r="3.5" />
      <Star x={46} y={150} r={5} />
    </>
  ),
  // A pixel invader hovering over an arcade joystick.
  retrogames: () => (
    <>
      {cells(INVADER, 7, 61.5, 44, (ch) => (ch === "x" ? "ar-f" : null))}
      <rect className="ar-a" x="66" y="146" width="68" height="16" rx="3" />
      <rect className="ar-l" x="66" y="146" width="68" height="16" rx="3" />
      <path className="ar-l" d="M100 146v-20" />
      <circle className="ar-a" cx="100" cy="122" r="9" />
      <circle className="ar-l" cx="100" cy="122" r="9" />
      <circle className="ar-f" cx="146" cy="154" r="4" />
      <circle className="ar-f" cx="56" cy="154" r="4" />
      <Star x={150} y={56} r={5} />
      <Star x={48} y={64} r={4} />
    </>
  ),
  // The sun rising over a temple: one day in history.
  oneday: () => (
    <>
      <circle className="ar-a" cx="100" cy="88" r="26" />
      <circle className="ar-l" cx="100" cy="88" r="26" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <path
            key={i}
            className="ar-l"
            d={`M${100 + 33 * Math.cos(a)} ${88 + 33 * Math.sin(a)}L${100 + 43 * Math.cos(a)} ${88 + 43 * Math.sin(a)}`}
          />
        );
      })}
      <path className="ar-c" d="M48 124L100 104l52 20z" />
      <path className="ar-l" d="M48 124L100 104l52 20z" />
      <rect className="ar-f" x="54" y="128" width="92" height="6" />
      {[60, 78, 96, 114, 132].map((x) => (
        <rect key={x} className="ar-f" x={x} y="138" width="8" height="24" />
      ))}
      <rect className="ar-f" x="48" y="164" width="104" height="6" />
      <path className="ar-l" d="M30 170h12M158 170h12" />
    </>
  ),
  // The terrier who lives on this site, in a browser window.
  portfolio: () => (
    <>
      <rect className="ar-l" x="38" y="50" width="124" height="108" rx="4" />
      <path className="ar-l" d="M38 64h124" />
      <circle className="ar-a" cx="48" cy="57" r="2.6" />
      <circle className="ar-f" cx="57" cy="57" r="2.6" />
      <circle className="ar-f" cx="66" cy="57" r="2.6" />
      {cells(DOG_FRAMES[0], 6, 52, 76, (ch) =>
        ch === "w" || ch === "s"
          ? "ar-f"
          : ch === "t" || ch === "d"
            ? "ar-a"
            : ch === "k" || ch === "n"
              ? "ar-c"
              : null,
      )}
      <path className="ar-l" d="M48 150h104" opacity=".6" />
    </>
  ),
};

/** The emblem for a project, as an SVG group in a 200 × 200 box. */
export function EmblemArt({ id }: { id: string }) {
  const Art = ART[id];
  return (
    <g>
      <circle className="ar-a" cx="100" cy="100" r="86" opacity=".14" />
      <circle className="ar-l" cx="100" cy="100" r="94" />
      <circle className="ar-l ar-thin" cx="100" cy="100" r="86" />
      {Art && <Art />}
    </g>
  );
}

/** The emblem as its own picture. */
export default function Emblem({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <EmblemArt id={id} />
    </svg>
  );
}
