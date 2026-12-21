import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BuildFrame, TypeText, useInView, useSequence, type Phase } from '../build';
import { Icon } from '../components/Pixel';
import SectionTitle from '../components/SectionTitle';
import { CONTACTS, EMAIL, LINKS, PROJECTS, SKILLS } from '../data';
import { SECRETS, useSecrets, type SecretId } from '../secrets';

type Line = { kind: 'in' | 'out' | 'ok' | 'err'; text: ReactNode };

const HELP = [
  'help        list commands',
  'whoami      who is lucas',
  'projects    what I built',
  'open <name> open a project',
  'skills      what I use',
  'contact     how to reach me',
  'email       write me an email',
  'clear       clear the screen',
];

const WELCOME = ["Hi. This is Lucas's terminal.", 'Type a command and press enter, or use the buttons below.'];

type StepProps = { phase: Phase; onDone: () => void };

function run(raw: string, unlock: (id: SecretId) => void): Line[] | 'clear' {
  const input = raw.trim();
  const [cmd, ...args] = input.split(/\s+/);
  const arg = args.join(' ').toLowerCase();

  switch (cmd.toLowerCase()) {
    case '':
      return [];
    case 'help':
      return HELP.map((text) => ({ kind: 'out', text }));
    case 'whoami':
      return [
        { kind: 'out', text: 'Lucas Martinez. Junior software developer, Manchester, UK.' },
        { kind: 'out', text: 'DAM graduate (RQF Level 5). English / Spanish. Available now.' },
      ];
    case 'projects':
    case 'ls':
      if (arg === '-a' || arg === '-la' || arg === '-al') {
        unlock('hidden');
        return [{ kind: 'out', text: '.  ..  .byte-treats  ' + PROJECTS.map((p) => p.id).join('  ') }];
      }
      return PROJECTS.map((p) => ({ kind: 'out', text: `${p.id.padEnd(13)}${p.stat}` }));
    case 'cat':
      if (arg === '.byte-treats') return [{ kind: 'ok', text: '3 treats left. Byte says thanks for looking around.' }];
      return [{ kind: 'err', text: `cat: ${arg || '?'}: no such file` }];
    case 'open': {
      const project = PROJECTS.find((p) => p.id === arg || p.name.toLowerCase() === arg);
      if (!project) return [{ kind: 'err', text: `open: try one of ${PROJECTS.map((p) => p.id).join(', ')}` }];
      window.open(project.live ?? project.code ?? LINKS.github, '_blank', 'noopener');
      return [{ kind: 'ok', text: `opening ${project.name}…` }];
    }
    case 'skills':
      return SKILLS.map((s) => ({ kind: 'out', text: `${s.name}: ${s.stack.join(', ')}` }));
    case 'contact':
      return CONTACTS.map((c) => ({ kind: 'out', text: `${c.label.padEnd(10)}${c.handle}` }));
    case 'email':
    case 'mail':
      window.location.href = LINKS.email;
      return [{ kind: 'ok', text: `opening your mail app for ${EMAIL}…` }];
    case 'sudo':
      unlock('sudo');
      if (arg.includes('hire')) return [{ kind: 'ok', text: `Permission granted. Send the offer to ${EMAIL} :)` }];
      return [{ kind: 'err', text: 'lucas is not in the sudoers file. Try: sudo hire lucas' }];
    case 'woof':
    case 'bark':
      unlock('woof');
      return [{ kind: 'ok', text: 'Byte: woof woof! (that means "hire him")' }];
    case 'secrets':
      return [{ kind: 'out', text: `There are ${Object.keys(SECRETS).length} secrets on this page. No spoilers.` }];
    case 'date':
      return [{ kind: 'out', text: new Date().toString() }];
    case 'echo':
      return [{ kind: 'out', text: args.join(' ') }];
    case 'clear':
      return 'clear';
    case 'exit':
      return [{ kind: 'out', text: "You can't leave that easily. Try 'email' instead." }];
    default:
      return [{ kind: 'err', text: `command not found: ${cmd}. Type 'help'.` }];
  }
}

const LINE_COLORS: Record<Line['kind'], string> = {
  in: 'text-cream',
  out: 'text-cream/80',
  ok: 'text-leaf',
  err: 'text-ember',
};

function Terminal({ frame, welcome }: { frame: StepProps; welcome: StepProps[] }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [showWelcome, setShowWelcome] = useState(true);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const { unlock } = useSecrets();

  useEffect(() => {
    const el = screenRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const execute = (command: string) => {
    const result = run(command, unlock);
    if (command.trim()) setHistory((h) => [command, ...h].slice(0, 30));
    setCursor(-1);
    if (result === 'clear') {
      setLines([]);
      setShowWelcome(false);
      return;
    }
    setLines((prev) => [...prev, { kind: 'in', text: <Prompt>{command}</Prompt> }, ...result]);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    execute(value);
    setValue('');
  };

  return (
    <BuildFrame {...frame} className="panel flex h-full min-h-[380px] flex-col">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 bg-ember" />
          <span className="h-2 w-2 bg-line" />
          <span className="h-2 w-2 bg-line" />
        </span>
        <span className="label">guest@lucasmarjua-ui.github.io</span>
      </div>

      <div
        ref={screenRef}
        className="max-h-[320px] flex-1 overflow-y-auto px-4 py-4 text-[0.7rem] uppercase leading-loose tracking-[0.05em]"
        onClick={() => inputRef.current?.focus()}
        aria-live="polite"
      >
        {showWelcome &&
          WELCOME.map((text, i) => (
            <p key={text} className="text-cream/80">
              <TypeText text={text} cps={60} {...welcome[i]} />
            </p>
          ))}
        {lines.map((line, i) => (
          <p key={i} className={`whitespace-pre-wrap break-words ${LINE_COLORS[line.kind]}`}>
            {line.text}
          </p>
        ))}
        <form onSubmit={onSubmit} className="flex items-center">
          <Prompt />
          <label htmlFor="terminal-input" className="sr-only">
            Terminal command
          </label>
          <input
            id="terminal-input"
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && history.length) {
                e.preventDefault();
                const next = Math.min(cursor + 1, history.length - 1);
                setCursor(next);
                setValue(history[next]);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = cursor - 1;
                setCursor(Math.max(next, -1));
                setValue(next >= 0 ? history[next] : '');
              }
            }}
            placeholder="type a command"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="ml-2 min-w-0 flex-1 bg-transparent uppercase text-cream caret-leaf placeholder:text-muted focus:outline-none"
          />
        </form>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line p-3">
        <a href={LINKS.email} className="btn btn-primary !px-3 !py-1.5 !text-[0.65rem]">
          Email me
        </a>
        <button type="button" onClick={() => execute('projects')} className="btn btn-ghost !px-3 !py-1.5 !text-[0.65rem]">
          Projects
        </button>
        <button type="button" onClick={() => execute('help')} className="btn btn-ghost !px-3 !py-1.5 !text-[0.65rem]">
          Help
        </button>
      </div>
    </BuildFrame>
  );
}

function Prompt({ children }: { children?: ReactNode }) {
  return (
    <span>
      <span className="text-ember">guest</span> <span className="text-leaf">~ $</span>
      {children !== undefined && <span className="ml-2 text-cream">{children}</span>}
    </span>
  );
}

function ContactRow({ c, phase, onDone }: { c: (typeof CONTACTS)[number] } & StepProps) {
  return (
    <li>
      <a
        href={c.href}
        {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className="group flex items-center justify-between gap-4 border-b-2 border-line py-5 transition-colors hover:border-cream"
        style={{ visibility: phase === 'idle' ? 'hidden' : undefined }}
      >
        <span className="text-xl uppercase tracking-[0.08em] sm:text-2xl">
          <TypeText text={c.label} cps={20} phase={phase} onDone={onDone} />
        </span>
        <span className="flex min-w-0 items-center gap-3 text-[0.6rem] uppercase tracking-[0.06em] text-muted group-hover:text-leaf sm:text-[0.65rem]">
          <span className="truncate">{c.handle}</span>
          <Icon name="arrowUpRight" />
        </span>
      </a>
    </li>
  );
}

export default function Contact() {
  const ref = useRef<HTMLDivElement>(null);
  const n = CONTACTS.length;
  const seq = useSequence(n + 1 + WELCOME.length, useInView(ref));

  return (
    <section aria-labelledby="contact" className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
      <SectionTitle id="contact" sub="Available immediately for full-time Junior Developer roles. I'd love to hear from you.">
        Contact
      </SectionTitle>
      <div ref={ref} className="grid gap-12 md:grid-cols-2">
        <div className="flex flex-col">
          <ul>
            {CONTACTS.map((c, i) => (
              <ContactRow key={c.label} c={c} {...seq.props(i)} />
            ))}
          </ul>
          {/* Byte, the 3D voxel dog that builds itself while you scroll, lands here. */}
          <div id="byte-dock" aria-hidden="true" className="relative mt-6 min-h-56 flex-1 sm:min-h-72">
            <p className="label absolute inset-x-0 bottom-0 text-center">Byte, built as you scrolled</p>
          </div>
        </div>
        <Terminal frame={seq.props(n)} welcome={WELCOME.map((_, i) => seq.props(n + 1 + i))} />
      </div>
    </section>
  );
}
