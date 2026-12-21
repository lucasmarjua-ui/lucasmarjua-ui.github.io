import type { CSSProperties } from 'react';

// Tiny pixel-art renderer: each string is a row, each character a palette key ('.' is empty).
type Palette = Record<string, string>;

export function PixelArt({
  rows,
  palette,
  size = 4,
  className,
  style,
  title,
}: {
  rows: string[];
  palette: Palette;
  size?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  const width = Math.max(...rows.map((r) => r.length));
  const rects = [];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const fill = palette[rows[y][x]];
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${rows.length}`}
      width={width * size}
      height={rows.length * size}
      shapeRendering="crispEdges"
      className={className}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {rects}
    </svg>
  );
}

// Byte is a Jack Russell terrier: white coat, tan face and ears, a tan saddle and an upright tail.
export const DOG_PALETTE: Palette = {
  w: '#f1ede4', // coat
  s: '#cfc8ba', // shaded belly and paws
  t: '#c27a3a', // tan markings
  d: '#6e3f1c', // ear tips
  k: '#141412', // eye
  n: '#2a2420', // nose
};

const DOG_BODY = [
  '................',
  '...........d.d..',
  '..s........dtdt.',
  '..w........tkwtw',
  '..w........twwwn',
  '..w.......twwww.',
  '..wwwwwtttwwww..',
  '...wwwtttwwwww..',
  '...wwwwwwwwwww..',
  '...wwssssssww...',
];

export const DOG_FRAMES = [
  [...DOG_BODY, '...ww......ww...', '...ws......ws...'],
  [...DOG_BODY, '....ww....ww....', '....ws....ws....'],
];

export function Dog({ frame = 0, size = 4, className, style }: { frame?: number; size?: number; className?: string; style?: CSSProperties }) {
  return <PixelArt rows={DOG_FRAMES[frame % 2]} palette={DOG_PALETTE} size={size} className={className} style={style} />;
}

const ICONS: Record<string, string[]> = {
  arrowUpRight: ['..kkkkk', '....kkk', '...k.kk', '..k...k', '.k.....', 'k......'],
  arrowDown: ['..k..', '..k..', '..k..', 'k.k.k', '.kkk.', '..k..'],
  arrowRight: ['...k..', '....k.', 'kkkkkk', '....k.', '...k..'],
  arrowLeft: ['..k...', '.k....', 'kkkkkk', '.k....', '..k...'],
};

export function Icon({ name, size = 2, className }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  return <PixelArt rows={ICONS[name]} palette={{ k: 'currentColor' }} size={size} className={className} />;
}
