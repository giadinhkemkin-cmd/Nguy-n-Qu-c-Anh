import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/* ============================================================================
 * In-page dialogs replacing window.confirm / window.alert, which sandboxed
 * frames (such as the claude.ai artifact viewer) refuse silently.
 *   if (!(await confirmDialog('Reset everything?', { danger: true }))) return;
 *   await alertDialog('Done');
 * Mount <DialogHost/> once near the root.
 * ========================================================================== */

interface DialogReq {
  id: number;
  kind: 'confirm' | 'alert';
  message: string;
  title?: string;
  okLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  resolve: (v: boolean) => void;
}

interface Opts {
  title?: string;
  okLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

/* The element focused last outside a dialog. Focus can drop to <body> before a
 * dialog opens (e.g. the button that started an export gets disabled while busy);
 * this is where focus returns when the dialog closes. */
let lastFocus: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && !t.closest('.dlg')) lastFocus = t;
  });
}

let seq = 0;
let push: ((r: DialogReq) => void) | null = null;
const queued: DialogReq[] = [];

function open(kind: DialogReq['kind'], message: string, opts: Opts = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const req: DialogReq = { id: ++seq, kind, message, resolve, ...opts };
    if (push) push(req);
    else queued.push(req);
  });
}

export const confirmDialog = (message: string, opts?: Opts) => open('confirm', message, opts);
export const alertDialog = (message: string, opts?: Opts) => open('alert', message, opts).then(() => undefined);

export function DialogHost() {
  const [stack, setStack] = useState<DialogReq[]>([]);
  const okRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  /** Focus before the first dialog opened, restored when the last one closes. */
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    push = (r) => setStack((s) => [...s, r]);
    if (queued.length) setStack((s) => [...s, ...queued.splice(0)]);
    return () => {
      push = null;
    };
  }, []);

  const top = stack[0];
  useLayoutEffect(() => {
    if (top) {
      if (!returnFocus.current) {
        const a = document.activeElement;
        returnFocus.current = a instanceof HTMLElement && a !== document.body ? a : (lastFocus ?? document.body);
      }
      okRef.current?.focus();
    } else if (returnFocus.current) {
      const el = returnFocus.current;
      returnFocus.current = null;
      // Next frame: the element may be re-enabled by the same update that closed the dialog.
      requestAnimationFrame(() => {
        if (el !== document.body && el.isConnected && !document.querySelector('.dlg')) el.focus({ preventScroll: true });
      });
    }
  }, [top?.id]);

  const close = (v: boolean) => {
    if (!top) return;
    top.resolve(v);
    setStack((s) => s.slice(1));
  };

  /* While a dialog is open it owns the keyboard, as the native alert/confirm did:
   * page shortcuts (slide navigation, downloads, …) never see a key. The default
   * action still runs, so Enter/Space activate the focused dialog button. */
  useEffect(() => {
    if (!top) return;
    const inBox = (t: EventTarget | null) => t instanceof Node && !!boxRef.current?.contains(t);
    const onDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
        return;
      }
      if (e.key === 'Tab') {
        // Keep focus inside the dialog.
        const btns = Array.from(boxRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []);
        if (!btns.length) return;
        e.preventDefault();
        const i = btns.indexOf(document.activeElement as HTMLElement);
        const n = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length;
        btns[n].focus();
        return;
      }
      if (!inBox(e.target)) {
        // Focus escaped (e.g. a click on the backdrop): do not act on the page behind.
        e.preventDefault();
        okRef.current?.focus();
      }
    };
    const onOther = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (!inBox(e.target)) e.preventDefault();
    };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onOther, true);
    window.addEventListener('keypress', onOther, true);
    return () => {
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onOther, true);
      window.removeEventListener('keypress', onOther, true);
    };
  });

  if (!top) return null;
  const [first, ...rest] = top.message.split('\n\n');
  return (
    <div className="dlg" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div ref={boxRef} className="dlg__box" role={top.kind === 'confirm' ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={`dlg-${top.id}`}>
        {top.title && <div className="dlg__title">{top.title}</div>}
        <p className="dlg__msg" id={`dlg-${top.id}`}>
          {first}
        </p>
        {rest.map((p, i) => (
          <p className="dlg__sub" key={i}>
            {p}
          </p>
        ))}
        <div className="dlg__actions">
          {top.kind === 'confirm' && (
            <button type="button" className="btn btn--ghost" onClick={() => close(false)}>
              {top.cancelLabel ?? 'Cancel'}
            </button>
          )}
          <button type="button" ref={okRef} className={`btn ${top.danger ? 'btn--danger' : 'btn--gold'}`} onClick={() => close(true)}>
            {top.okLabel ?? (top.kind === 'confirm' ? 'Confirm' : 'OK')}
          </button>
        </div>
      </div>
    </div>
  );
}
