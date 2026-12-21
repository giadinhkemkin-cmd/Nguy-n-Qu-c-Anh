import { useEffect, useRef, useState } from 'react';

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

  useEffect(() => {
    push = (r) => setStack((s) => [...s, r]);
    if (queued.length) setStack((s) => [...s, ...queued.splice(0)]);
    return () => {
      push = null;
    };
  }, []);

  const top = stack[0];
  useEffect(() => {
    if (top) okRef.current?.focus();
  }, [top?.id]);

  const close = (v: boolean) => {
    if (!top) return;
    top.resolve(v);
    setStack((s) => s.slice(1));
  };

  useEffect(() => {
    if (!top) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(false);
      }
    };
    window.addEventListener('keydown', on, true);
    return () => window.removeEventListener('keydown', on, true);
  });

  if (!top) return null;
  const [first, ...rest] = top.message.split('\n\n');
  return (
    <div className="dlg" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div className="dlg__box" role={top.kind === 'confirm' ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={`dlg-${top.id}`}>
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
