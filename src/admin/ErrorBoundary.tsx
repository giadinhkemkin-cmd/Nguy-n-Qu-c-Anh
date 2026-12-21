import { Component, type ReactNode } from 'react';

/* Catches a crash inside one dashboard tab (almost always a malformed draft,
 * e.g. a hand-edited backup) so the header, Data tab and recovery tools stay
 * reachable instead of a blank screen. Keyed by tab, so switching tabs retries. */

interface Props {
  children: ReactNode;
  /** Coerce the stored draft to valid types, then retry */
  onRepair: () => void;
}

export class TabErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[admin] tab crashed', error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="adm-page">
        <div className="adm-card adm-card--wine adm-crash" role="alert">
          <div className="adm-kicker">Something in the draft looks malformed</div>
          <h2 className="adm-crash__title">This tab could not be displayed</h2>
          <p className="adm-muted">
            The draft stored in this browser contains a value this page cannot read, usually because a backup file was edited by hand. Your published
            site is not affected.
          </p>
          <ol className="adm-steps">
            <li>
              <b>Repair the draft</b> converts every field to the expected type (wrong-typed values become empty) and tries again.
            </li>
            <li>
              Or open <a href="#/admin/data">Data</a> to import a good backup or reset to the defaults.
            </li>
          </ol>
          <div className="adm-row">
            <button
              type="button"
              className="btn btn--gold"
              onClick={() => {
                this.props.onRepair();
                this.setState({ error: null });
              }}
            >
              Repair the draft
            </button>
            <a className="btn" href="#/admin/data">
              Open Data
            </a>
          </div>
          <details className="adm-crash__details">
            <summary>Technical details</summary>
            <code>{String(error.message || error)}</code>
          </details>
        </div>
      </div>
    );
  }
}
