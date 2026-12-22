import { useStore } from '../../store/store';
import { awardCounts } from '../../lib/content';
import { resultSetHasEntries, resultSets } from './Awards';
import { Card, Chip, PageHead, Progress, fmtDateTime, relTime, hasText, useDraftStories } from '../ui';
import { countStatsEntered } from '../edit';
import { PublishButton } from '../PublishButton';

export function OverviewTab() {
  const { draft, published, dirty } = useStore();
  const c = draft;
  const nPlayers = c.players.length;
  const withPhoto = c.players.filter((p) => p.photo).length;
  /* career statistics: one value per player × statistic (no seasons) */
  const statCells = c.players.length * c.statDefs.length;
  const statsEntered = countStatsEntered(c);
  /* result sets of the ENABLED awards: one podium per season for each main award + one winner per special award */
  const sets = resultSets(c);
  const nSets = sets.length;
  const counts = awardCounts(c);
  const nOff = c.awards.length - counts.total;
  const setsNote = `${counts.main} main × ${c.seasons.length} seasons + ${counts.special} special${nOff ? ` · ${nOff} award${nOff > 1 ? 's' : ''} switched off` : ''}`;
  const withResults = sets.filter((s) => resultSetHasEntries(s.award, s.result)).length;
  const revealed = sets.filter((s) => s.status === 'revealed').length;
  const sealed = sets.filter((s) => s.status === 'sealed').length;
  const messages = c.players.filter((p) => hasText(c.messages[p.id]?.body)).length;
  const totyFilled = Object.values(c.toty).filter(Boolean).length;
  // count only pages that exist: flags left behind by removed pages are ignored
  const stories = useDraftStories();
  const hiddenPages = stories.filter((s) => c.pages[s.id]?.hidden).length;
  const lastPub = published.publishedAt || c.publishedAt;

  const stats: { label: string; value: number; max: number; href: string; note?: string }[] = [
    { label: 'Players with photo', value: withPhoto, max: nPlayers, href: '#/admin/players' },
    { label: 'Stats entered', value: statsEntered, max: statCells, href: '#/admin/stats', note: `${c.statDefs.length} stats × ${nPlayers} players (career totals)` },
    { label: 'Results entered', value: withResults, max: nSets, href: '#/admin/awards', note: sealed ? `${sealed} sealed, waiting for the ceremony · ${setsNote}` : setsNote },
    { label: 'Revealed results', value: revealed, max: nSets, href: '#/admin/awards', note: 'Only revealed results are ever published' },
    { label: 'Awards in the ceremony', value: counts.total, max: c.awards.length, href: '#/admin/awards', note: `${counts.main} main (every season) + ${counts.special} special${nOff ? ` · ${nOff} switched off` : ''}` },
    { label: 'Messages written', value: messages, max: nPlayers, href: '#/admin/messages' },
    { label: 'Team of the Year', value: totyFilled, max: 7, href: '#/admin/toty', note: 'Positions filled' },
  ];

  return (
    <div className="adm-page">
      <PageHead kicker="Overview" title="The Control Room">
        Everything on the site is edited here and autosaved in this browser. Nothing reaches the public view until you press <b>Publish on this
        device</b>, and visitors on other devices only see it once you host the new <code>content.json</code>.
      </PageHead>

      <div className="adm-grid adm-grid--status">
        <Card tone={dirty ? 'wine' : 'gold'} className="adm-status">
          <div className="adm-status__label">Publishing</div>
          <div className="adm-status__big">{dirty ? 'Unpublished changes' : lastPub ? 'Up to date' : 'Nothing to publish yet'}</div>
          <p className="adm-muted">
            {dirty
              ? 'The draft differs from what visitors see on this device.'
              : lastPub
                ? 'The public view on this device matches your draft.'
                : 'The draft still matches the default placeholders. Start editing and the Publish button lights up.'}
          </p>
          <div className="adm-status__cta">
            <PublishButton big />
          </div>
          <p className="adm-muted adm-status__foot">
            Only this browser. For everyone: <a href="#/admin/data">Data → content.json</a>, then redeploy.
          </p>
        </Card>
        <Card className="adm-status">
          <div className="adm-status__label">Last published</div>
          <div className="adm-status__big">{lastPub ? relTime(lastPub) : 'Never'}</div>
          <p className="adm-muted">{lastPub ? fmtDateTime(lastPub) : 'Visitors currently see the default placeholders (or the hosted content.json).'}</p>
          <div className="adm-status__cta adm-row">
            <a className="btn btn--sm" href="#/view">
              View site
            </a>
            <a className="btn btn--sm" href="#/preview">
              Preview draft
            </a>
          </div>
        </Card>
        <Card className="adm-status">
          <div className="adm-status__label">The event</div>
          <div className="adm-status__big">{c.event.date ? fmtEventDate(c.event.date) : 'Date TBA'}</div>
          <p className="adm-muted">
            {c.event.time || 'Time TBA'} · {c.event.location || 'Location TBA'}
            {hiddenPages ? ` · ${hiddenPages} hidden page${hiddenPages > 1 ? 's' : ''}` : ''}
          </p>
          <div className="adm-status__cta">
            <a className="btn btn--sm" href="#/admin/event">
              Edit event
            </a>
          </div>
        </Card>
      </div>

      <div className="adm-grid adm-grid--counts">
        {stats.map((s) => (
          <a key={s.label} className="adm-count" href={s.href}>
            <span className="adm-count__label">{s.label}</span>
            <span className="adm-count__num">
              {s.value}
              <small> / {s.max}</small>
            </span>
            <Progress value={s.value} max={s.max} />
            {s.note && <span className="adm-count__note">{s.note}</span>}
          </a>
        ))}
      </div>

      <div className="adm-grid adm-grid--2">
        <Card tone="wine" className="adm-ceremony" title="Ceremony mode" sub="For the live night, on the big screen.">
          <p>
            Ceremony mode is a full-screen presentation that shows the <b>draft results stored on this device</b>, including sealed awards that
            are not public yet. It runs season by season: Season 1 crowns its {counts.main} main awards (Sócrates Award → Johan Cruyff Trophy →
            Golden Boot → Men&rsquo;s Ballon d&rsquo;Or → Women&rsquo;s Ballon d&rsquo;Or), then Season 2, 3 and 4, then the {counts.special} special
            awards. Every award page opens on a <b>sealed envelope</b>; each step (or a tap on the seal) reveals the next place: <b>third</b>, then{' '}
            <b>second</b>, then the <b>winner</b>. A special award (all four seasons combined) reveals the <b>winner</b> only.
          </p>
          <ul className="adm-keys">
            <li>
              <kbd>→</kbd> / <kbd>Space</kbd> / click / tap the seal: next reveal
            </li>
            <li>
              <kbd>←</kbd>: back
            </li>
            <li>
              <kbd>Esc</kbd>: exit
            </li>
          </ul>
          <a className="btn btn--gold" href="#/ceremony/awards-overview">
            Start ceremony mode
          </a>
        </Card>

        <Card title="How publishing works" sub="Two steps: this device, then everyone.">
          <ol className="adm-steps">
            <li>
              <b>Publish on this device</b> copies the whole draft to the public view <i>in this browser</i>. Use it to check the real site before the
              night. To publish or hide a single page without publishing your other edits, use <a href="#/admin/pages">Pages</a>.
            </li>
            <li>
              <b>To publish for everyone</b>, open <a href="#/admin/data">Data</a> → <b>Download content.json for hosting</b>. Put that file in the
              site&rsquo;s <code>public/</code> folder (next to <code>index.html</code> in the build) and redeploy the site.
            </li>
            <li>
              <b>Unrevealed award results are stripped automatically</b> from the published copy and the hosted file, so sealed winners can never leak.
            </li>
          </ol>
        </Card>
      </div>

      <Card title="Quick links">
        <div className="adm-quick">
          {[
            ['#/admin/players', 'Player profiles', 'Photos, numbers, positions'],
            ['#/admin/stats', 'Statistics', 'Career numbers per player'],
            ['#/admin/awards', 'Award results', 'Season podiums, special winners, on/off'],
            ['#/admin/messages', 'Messages', 'Letters to the fans'],
            ['#/admin/pages', 'Pages', 'Show or hide stories'],
            ['#/admin/data', 'Backup & hosting', 'Export, import, content.json'],
            ['#/preview', 'Preview the draft', 'Every page, as it will look'],
            ['#/view', 'Public site', 'What visitors see now'],
          ].map(([href, title, sub]) => (
            <a key={href} href={href} className="adm-quick__item">
              <b>{title}</b>
              <span>{sub}</span>
            </a>
          ))}
        </div>
      </Card>

      <div className="adm-note">
        <Chip tone="muted">No login</Chip>
        <p>
          This dashboard has no password. It edits the copy stored <b>in this browser</b>, so anyone using this device could open it; other people on
          other devices cannot change your data. Visitors only ever see what you publish or host as <code>content.json</code>. Keep a backup from the
          Data tab: clearing the browser&rsquo;s site data erases the draft.
        </p>
      </div>
    </div>
  );
}

const fmtEventDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' });
};
