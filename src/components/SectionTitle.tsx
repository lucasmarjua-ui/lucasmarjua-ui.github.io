import { useRef, type ReactNode } from 'react';
import { TypeText, useInView, useSequence } from '../build';

export default function SectionTitle({ id, children, sub }: { id: string; children: string; sub?: string }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const seq = useSequence(sub ? 2 : 1, inView);

  return (
    <div ref={ref} className="mb-12">
      <div className="flex items-end gap-8">
        <h2 id={id} className="section-title">
          <TypeText text={children} cps={22} {...seq.props(0)} />
        </h2>
        {/* Byte, the 3D dog, jumps up and stands here while the title is on screen. */}
        <span data-byte-spot aria-hidden="true" className="hidden h-10 w-[150px] shrink-0 sm:block" />
      </div>
      {sub && (
        <p className="copy mt-5 max-w-2xl !text-muted">
          <TypeText text={sub} cps={70} {...seq.props(1)} />
        </p>
      )}
    </div>
  );
}
