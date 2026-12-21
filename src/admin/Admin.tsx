import { useEffect, useRef } from 'react';
import './admin.css';
import { useStore } from '../store/store';
import { BrandMark } from '../components/story';
import { ToastProvider } from './ui';
import { PublishButton } from './PublishButton';
import { OverviewTab } from './tabs/Overview';
import { EventTab } from './tabs/Event';
import { AboutTab } from './tabs/About';
import { PlayersTab } from './tabs/Players';
import { StatsTab } from './tabs/Stats';
import { TotyTab } from './tabs/Toty';
import { AwardsTab } from './tabs/Awards';
import { MessagesTab } from './tabs/Messages';
import { ClosingTab } from './tabs/Closing';
import { PagesTab } from './tabs/Pages';
import { DataTab } from './tabs/Data';
import { TabErrorBoundary } from './ErrorBoundary';
import { sanitizeContent } from '../lib/sanitize';

/* ============================================================================
 * Admin dashboard — the organiser's control room (#/admin/<tab>).
 * Edits the draft (autosaved in this browser); Publish copies it to the
 * public view. There is deliberately no login: see the Overview tab.
 * ========================================================================== */

export const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', num: '00' },
  { id: 'event', label: 'Event', num: '01' },
  { id: 'about', label: 'About', num: '02' },
  { id: 'players', label: 'Players', num: '03' },
  { id: 'stats', label: 'Statistics', num: '04' },
  { id: 'toty', label: 'Team of the Year', num: '05' },
  { id: 'awards', label: 'Awards', num: '06' },
  { id: 'messages', label: 'Messages', num: '07' },
  { id: 'closing', label: 'Full Time', num: '08' },
  { id: 'pages', label: 'Pages', num: '—' },
  { id: 'data', label: 'Data', num: '—' },
] as const;
export type AdminTabId = (typeof ADMIN_TABS)[number]['id'];

export function Admin({ tab }: { tab?: string }) {
  return (
    <ToastProvider>
      <AdminInner tab={tab} />
    </ToastProvider>
  );
}

function AdminInner({ tab }: { tab?: string }) {
  const { ready, draft, replaceDraft } = useStore();
  const active: AdminTabId = (ADMIN_TABS.find((t) => t.id === tab)?.id ?? 'overview') as AdminTabId;

  useEffect(() => {
    const prev = document.title;
    document.title = "Control Room · BALLON D'LOVE 2026";
    document.documentElement.classList.add('adm-root');
    return () => {
      document.title = prev;
      document.documentElement.classList.remove('adm-root');
    };
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [active]);

  if (!ready)
    return (
      <div className="loading">
        <BrandMark size={64} />
        <span>Opening the control room…</span>
      </div>
    );

  return (
    <div className="adm">
      <AdminHeader active={active} />
      <main className="adm-main" key={active}>
        <TabErrorBoundary onRepair={() => replaceDraft(sanitizeContent(draft))}>
          {active === 'overview' && <OverviewTab />}
          {active === 'event' && <EventTab />}
          {active === 'about' && <AboutTab />}
          {active === 'players' && <PlayersTab />}
          {active === 'stats' && <StatsTab />}
          {active === 'toty' && <TotyTab />}
          {active === 'awards' && <AwardsTab />}
          {active === 'messages' && <MessagesTab />}
          {active === 'closing' && <ClosingTab />}
          {active === 'pages' && <PagesTab />}
          {active === 'data' && <DataTab />}
        </TabErrorBoundary>
      </main>
      <footer className="adm-foot">
        <span>
          <b>No login:</b> this dashboard edits the copy stored in this browser on this device. Visitors only see what you publish.
        </span>
        <span>BALLON D'LOVE 2026 · Control Room</span>
      </footer>
    </div>
  );
}

function SaveState() {
  const { saveState } = useStore();
  const label = saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Could not save in this browser' : 'All changes saved';
  const short = saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'Saved';
  return (
    <span className={`adm-save adm-save--${saveState}`} role="status" aria-live="polite" title={label}>
      <i aria-hidden />
      <span className="adm-save__long">{label}</span>
      <span className="adm-save__short">{short}</span>
    </span>
  );
}

function AdminHeader({ active }: { active: AdminTabId }) {
  const { dirty } = useStore();
  const navRef = useRef<HTMLElement>(null);
  // Keep the active tab visible in the horizontally scrolling tab bar (phones)
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('.is-active');
    if (!nav || !el) return;
    const left = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left) });
  }, [active]);
  return (
    <header className="adm-top">
      <div className="adm-top__row">
        <a className="adm-brand" href="#/admin/overview">
          <BrandMark size={34} />
          <span>
            <span>
              BALLON D'LOVE <em>2026</em>
            </span>
            <small>Control Room</small>
          </span>
        </a>
        <div className="adm-top__status">
          <SaveState />
          {dirty && <span className="adm-dirty">Unpublished changes</span>}
        </div>
        <div className="adm-top__actions">
          <a className="btn btn--sm btn--ghost" href="#/preview">
            Preview
          </a>
          <a className="btn btn--sm btn--ghost" href="#/view" aria-label="View site">
            <span className="adm-hide-xs">View site</span>
            <span className="adm-show-xs" aria-hidden>
              Site
            </span>
          </a>
          <PublishButton />
        </div>
      </div>
      <nav ref={navRef} className="adm-tabs" aria-label="Dashboard sections">
        {ADMIN_TABS.map((t) => (
          <a key={t.id} href={`#/admin/${t.id}`} className={t.id === active ? 'is-active' : ''} aria-current={t.id === active ? 'page' : undefined}>
            {t.num !== '—' && t.num !== '00' && <small>{t.num}</small>}
            {t.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
