import { saveFile } from '../lib/platform';
import { alertDialog } from '../components/Dialogs';
import React, { createContext, useCallback, useContext, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../store/store';
import { buildStories } from '../stories/registry';
import type { Orientation, StoryDef } from '../stories/types';
import { ScaledStory } from '../viewer/ScaledStory';
import type { Content, Player } from '../types';

/* ============================================================================
 * Small UI kit for the admin dashboard (all classes prefixed `adm-`).
 * ========================================================================== */

/* ------------------------------------------------------------------ toast */

type ToastKind = 'ok' | 'err' | 'info';
interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}
const ToastCtx = createContext<(text: string, kind?: ToastKind) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const push = useCallback((text: string, kind: ToastKind = 'ok') => {
    const id = ++seq.current;
    setItems((xs) => [...xs.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), kind === 'err' ? 6000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="adm-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`adm-toast adm-toast--${t.kind}`}>
            <i aria-hidden>{t.kind === 'err' ? '!' : t.kind === 'info' ? 'i' : '✓'}</i>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ------------------------------------------------------------------ layout */

export function PageHead({ kicker, title, children, actions }: { kicker?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="adm-head">
      <div className="adm-head__text">
        {kicker && <div className="adm-kicker">{kicker}</div>}
        <h1 className="adm-h1">{title}</h1>
        {children && <p className="adm-lead">{children}</p>}
      </div>
      {actions && <div className="adm-head__actions">{actions}</div>}
    </header>
  );
}

export function Card({
  title,
  sub,
  actions,
  children,
  className,
  tone,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  tone?: 'gold' | 'wine';
}) {
  return (
    <section className={`adm-card ${tone ? `adm-card--${tone}` : ''} ${className ?? ''}`}>
      {(title || actions) && (
        <div className="adm-card__head">
          <div>
            {title && <h2 className="adm-card__title">{title}</h2>}
            {sub && <p className="adm-card__sub">{sub}</p>}
          </div>
          {actions && <div className="adm-card__actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ fields */

export function Field({ label, hint, children, wide, aside }: { label: ReactNode; hint?: ReactNode; children: ReactNode; wide?: boolean; aside?: ReactNode }) {
  return (
    <div className={`adm-field ${wide ? 'adm-field--wide' : ''}`}>
      {aside && <span className="adm-field__aside">{aside}</span>}
      <label className="adm-field__main">
        <span className="adm-field__label">{label}</span>
        {children}
      </label>
      {hint && <span className="adm-field__hint">{hint}</span>}
    </div>
  );
}

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { value: string; onChange: (v: string) => void };
export function TextInput({ value, onChange, className, ...rest }: InputProps) {
  return <input type="text" {...rest} className={`adm-input ${className ?? ''}`} value={value} onChange={(e) => onChange(e.target.value)} />;
}

/** Character counter. `recommended` turns it amber/red when exceeded. */
export function Counter({ n, recommended }: { n: number; recommended?: number }) {
  const state = !recommended ? '' : n > recommended * 1.25 ? 'adm-counter--over' : n > recommended ? 'adm-counter--warn' : '';
  return (
    <span className={`adm-counter ${state}`}>
      {n}
      {recommended ? ` / ${recommended}` : ''}
      {recommended && n > recommended ? ' · may be shortened on the page' : ''}
    </span>
  );
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  recommended,
  placeholder,
  counter = true,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  recommended?: number;
  placeholder?: string;
  counter?: boolean;
}) {
  return (
    <div className="adm-ta">
      <textarea className="adm-input adm-textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {counter && (
        <div className="adm-ta__foot">
          <Counter n={value.length} recommended={recommended} />
        </div>
      )}
    </div>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={`adm-select ${className ?? ''}`}>
      <select className="adm-input" value={value} aria-label={ariaLabel} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Player <select> with an empty option. */
export function PlayerSelect({
  value,
  onChange,
  players,
  empty = '— Not selected —',
  ariaLabel,
  className,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  players: Player[];
  empty?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <Select
      className={className}
      ariaLabel={ariaLabel}
      value={value ?? ''}
      onChange={(v) => onChange(v || null)}
      options={[{ value: '', label: empty }, ...players.map((p) => ({ value: p.id, label: playerLabel(p) }))]}
    />
  );
}

export const playerLabel = (p: Player) => `${p.number ? `#${p.number} ` : ''}${p.name || 'Unnamed player'}${p.nickname ? ` “${p.nickname}”` : ''}`;

export function Toggle({ checked, onChange, on = 'On', off = 'Off', label }: { checked: boolean; onChange: (v: boolean) => void; on?: string; off?: string; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`adm-toggle ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="adm-toggle__track">
        <span className="adm-toggle__knob" />
      </span>
      <span className="adm-toggle__text">{checked ? on : off}</span>
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, ariaLabel }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; ariaLabel?: string }) {
  return (
    <div className="adm-seg" role="tablist" aria-label={ariaLabel}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} className={o.value === value ? 'is-on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ list editor */

export function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = arr.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function RowTools({ index, count, onMove, onRemove, removeLabel = 'Remove', reserve }: { index: number; count: number; onMove: (dir: -1 | 1) => void; onRemove?: () => void; removeLabel?: string; reserve?: boolean }) {
  return (
    <div className="adm-rowtools">
      <button type="button" className="adm-iconbtn" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
        <Arrow dir="up" />
      </button>
      <button type="button" className="adm-iconbtn" title="Move down" aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(1)}>
        <Arrow dir="down" />
      </button>
      {onRemove && (
        <button type="button" className="adm-iconbtn adm-iconbtn--danger" title={removeLabel} aria-label={removeLabel} onClick={onRemove}>
          <XIcon />
        </button>
      )}
      {!onRemove && reserve && <span className="adm-iconbtn adm-iconbtn--ghost" aria-hidden />}
    </div>
  );
}

/** Editable list of strings (achievements etc.) */
export function StringListEditor({
  items,
  onChange,
  placeholder,
  addLabel = 'Add item',
  empty,
  max,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  empty?: string;
  max?: number;
}) {
  return (
    <div className="adm-list">
      {items.length === 0 && empty && <div className="adm-empty">{empty}</div>}
      {items.map((it, i) => (
        <div className="adm-list__row" key={i}>
          <span className="adm-list__num">{String(i + 1).padStart(2, '0')}</span>
          <TextInput value={it} placeholder={placeholder} onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))} />
          <RowTools index={i} count={items.length} onMove={(dir) => onChange(move(items, i, dir))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
        </div>
      ))}
      <div className="adm-list__foot">
        <button type="button" className="btn btn--sm" disabled={max !== undefined && items.length >= max} onClick={() => onChange([...items, ''])}>
          + {addLabel}
        </button>
        {max !== undefined && items.length >= max && <span className="adm-muted">Up to {max} fit nicely on the card.</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ previews */

class PreviewBoundary extends React.Component<{ children: ReactNode; resetKey: string }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: false });
  }
  render() {
    return this.state.err ? <div className="adm-mini__err">Preview unavailable</div> : this.props.children;
  }
}

/** All stories built from the draft (memoised per draft). */
export function useDraftStories(): StoryDef[] {
  const { draft } = useStore();
  return useMemo(() => {
    try {
      return buildStories(draft);
    } catch (e) {
      console.error(e);
      return [];
    }
  }, [draft]);
}

export function StoryThumb({ story, content, fit, lazy, orientation = 'portrait' }: { story: StoryDef; content: Content; fit: number; lazy?: boolean; orientation?: Orientation }) {
  return (
    <PreviewBoundary resetKey={content.updatedAt}>
      <ScaledStory story={story} fit={fit} lazy={lazy} className="adm-thumb" ctx={{ content, still: true, audience: 'admin', orientation, index: 1, total: 1 }} />
    </PreviewBoundary>
  );
}

/** Live mini preview of one story of the draft. `fit` is the width; the
 *  small P / L switch shows the portrait 9:16 or landscape 16:9 page. */
export function MiniPreview({ storyId, fit = 240, label = 'Live preview', orientation: initial = 'portrait' }: { storyId: string; fit?: number; label?: string; orientation?: Orientation }) {
  const { draft } = useStore();
  const stories = useDraftStories();
  const story = stories.find((s) => s.id === storyId);
  const hidden = !!draft.pages[storyId]?.hidden;
  const [orientation, setOrientation] = useState<Orientation>(initial);
  const land = orientation === 'landscape';
  return (
    <figure className="adm-mini" style={{ width: fit }}>
      <figcaption className="adm-mini__cap">
        <span>{label}</span>
        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <span role="radiogroup" aria-label="Preview orientation" style={{ display: 'inline-flex', border: '1px solid var(--line)', borderRadius: 999, padding: 1 }}>
            {(['portrait', 'landscape'] as const).map((o) => (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={orientation === o}
                title={o === 'portrait' ? 'Portrait 9:16' : 'Landscape 16:9'}
                onClick={() => setOrientation(o)}
                style={{
                  border: 0,
                  borderRadius: 999,
                  padding: '1px 7px',
                  cursor: 'pointer',
                  font: 'inherit',
                  fontSize: 10.5,
                  letterSpacing: '.1em',
                  background: orientation === o ? 'var(--gold-2)' : 'transparent',
                  color: orientation === o ? '#1d1206' : 'var(--muted)',
                }}
              >
                {o === 'portrait' ? 'P' : 'L'}
              </button>
            ))}
          </span>
          <a href={`#/preview/${encodeURIComponent(storyId)}`}>Open ↗</a>
        </span>
      </figcaption>
      <div className="adm-mini__frame" style={{ width: fit, height: land ? (fit * 9) / 16 : (fit * 16) / 9 }}>
        {story ? <StoryThumb key={orientation} story={story} content={draft} fit={fit} orientation={orientation} /> : <div className="adm-mini__err">Page not found</div>}
        {hidden && <span className="adm-mini__hidden">Hidden page</span>}
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ misc */

/** true when a (possibly malformed) text field has visible content */
export const hasText = (v: unknown) => typeof v === 'string' && v.trim() !== '';

export function Avatar({ player, size = 40 }: { player?: Player; size?: number }) {
  const initials = String(player?.name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className="adm-avatar" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {player?.photo ? (
        <img
          src={player.photo}
          alt=""
          style={{
            objectPosition: `${player.photoX}% ${player.photoY}%`,
            transform: player.photoZoom !== 1 ? `scale(${player.photoZoom})` : undefined,
            transformOrigin: `${player.photoX}% ${player.photoY}%`,
          }}
        />
      ) : (
        initials
      )}
    </span>
  );
}

export function Chip({ tone = 'muted', children }: { tone?: 'muted' | 'gold' | 'wine' | 'green'; children: ReactNode }) {
  return <span className={`adm-chip adm-chip--${tone}`}>{children}</span>;
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="adm-progress" aria-label={`${pct}%`}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Pill bar to pick one player. */
export function PlayerPills({ players, value, onChange, badge }: { players: Player[]; value: string; onChange: (id: string) => void; badge?: (p: Player) => ReactNode }) {
  return (
    <div className="adm-pills" role="tablist" aria-label="Players">
      {players.map((p) => (
        <button key={p.id} type="button" role="tab" aria-selected={p.id === value} className={`adm-pill ${p.id === value ? 'is-on' : ''}`} onClick={() => onChange(p.id)}>
          <Avatar player={p} size={28} />
          <span className="adm-pill__name">{p.name || 'Unnamed'}</span>
          {badge?.(p)}
        </button>
      ))}
    </div>
  );
}

export const useUid = () => useId().replace(/:/g, '');

export function Arrow({ dir }: { dir: 'up' | 'down' }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden style={{ transform: dir === 'down' ? 'rotate(180deg)' : undefined }}>
      <path d="M12 19V5m0 0l-6 6m6-6l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Format an ISO timestamp for humans. */
export const fmtDateTime = (iso: string) => {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime()) || dt.getTime() === 0) return '';
  return dt.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

export const relTime = (iso: string) => {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (!t) return '';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
};

/** Save text content as a file (platform downloads inside a sandboxed frame).
 *  Resolves 'saved', 'attempted' (started inside a frame that may block it
 *  silently: say so instead of confirming) or null (declined / failed; a dialog
 *  already explained a failure). */
export async function downloadText(text: string, filename: string, type = 'application/json'): Promise<'saved' | 'attempted' | null> {
  try {
    const r = await saveFile(new Blob([text], { type }), filename);
    return r === 'declined' ? null : r;
  } catch (e) {
    await alertDialog((e as Error).message || 'The file could not be saved.');
    return null;
  }
}
