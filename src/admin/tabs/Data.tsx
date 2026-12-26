import { confirmDialog } from '../../components/Dialogs';
import { useRef, useState } from 'react';
import { useStore } from '../../store/store';
import { defaultContent } from '../../data/defaults';
import { toPublished } from '../../lib/content';
import { resultSets } from './Awards';
import { sanitizeContent } from '../../lib/sanitize';
import { Card, Chip, PageHead, downloadText, fmtDateTime, useToast } from '../ui';
import { formatBytes } from '../image';
import { useCanSave } from '../../viewer/Exporter';
import { ATTEMPTED_HINT } from '../../lib/platform';

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
};

export function DataTab() {
  const { draft, published, dirty, replaceDraft } = useStore();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importErr, setImportErr] = useState('');
  const [importing, setImporting] = useState(false);
  /* sealed result sets of the enabled awards: a main award's season podium or a
   * special award's winner (a switched-off award publishes no results at all) */
  const sealed = resultSets(draft).filter((s) => s.status === 'sealed').length;
  const backupSize = new Blob([JSON.stringify(draft)]).size;

  const canSave = useCanSave();
  const [saving, setSaving] = useState(false);
  /** Save a file and confirm it; inside a frame without platform downloads the browser may block it silently. */
  const exportFile = async (text: string, filename: string, done: string) => {
    if (saving) return;
    setSaving(true);
    try {
      const r = await downloadText(text, filename);
      if (r === 'saved') toast(done);
      else if (r === 'attempted') toast(ATTEMPTED_HINT, 'info');
    } finally {
      setSaving(false);
    }
  };

  const exportOff = saving || canSave === 'no';
  const noSaveNote = canSave === 'no' && <p className="adm-warn">Saving files isn&rsquo;t available in this view. Open the site directly to download.</p>;

  const exportBackup = () => exportFile(JSON.stringify(draft, null, 2), `ballon-dor-backup-${stamp()}.json`, 'Backup downloaded');

  const exportHosting = () => exportFile(JSON.stringify(toPublished(draft), null, 2), 'content.json', 'content.json downloaded');

  // What the public view on this device shows now (already stripped of sealed results when it was published).
  const exportPublished = () => exportFile(JSON.stringify(published, null, 2), 'content.json', 'content.json downloaded (published copy)');

  const onImport = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    setImportErr('');
    setImporting(true);
    try {
      let parsed: unknown;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error(`“${file.name}” is not a valid JSON file.`);
      }
      const o = parsed as Record<string, unknown> | null;
      if (!o || typeof o !== 'object' || Array.isArray(o) || !('players' in o || 'event' in o || 'awards' in o)) {
        throw new Error(`“${file.name}” does not look like a BALLON D’OR backup (no players, event or awards found).`);
      }
      // Coerce every field to the expected type so a hand-edited file cannot crash the dashboard.
      const next = sanitizeContent(parsed);
      const when = fmtDateTime(typeof o.updatedAt === 'string' ? o.updatedAt : '');
      if (!(await confirmDialog(`Replace the current draft with “${file.name}”${when ? ` (last edited ${when})` : ''}?\n\nYour current draft will be overwritten. The public view does not change until you publish.`, { okLabel: 'Replace draft', danger: true }))) return;
      replaceDraft(next);
      toast('Backup imported into the draft');
    } catch (e) {
      setImportErr((e as Error).message);
      toast('Import failed', 'err');
    } finally {
      setImporting(false);
    }
  };

  /* the live site's copy (e.g. a newer hosted content.json with the results) replaces this device's draft */
  const loadPublished = async () => {
    if (!(await confirmDialog('Replace the draft on this device with the published copy?\n\nDraft edits that were never published are lost. Export a backup first if you might need them.', { okLabel: 'Use the published copy', danger: true }))) return;
    replaceDraft(structuredClone(published));
    toast('Draft replaced with the published copy');
  };

  const reset = async () => {
    if (!(await confirmDialog('Reset EVERYTHING to the defaults?\n\nAll players, photos, stats, results and messages in the draft will be erased.', { okLabel: 'Continue', danger: true }))) return;
    if (!(await confirmDialog('Are you absolutely sure? This cannot be undone. Export a backup first if you might need it.', { okLabel: 'Erase everything', danger: true }))) return;
    replaceDraft(defaultContent());
    toast('Draft reset to defaults', 'info');
  };

  return (
    <div className="adm-page">
      <PageHead kicker="Data" title="Backup & hosting">
        Your draft lives in this browser only. Export backups regularly, move your work to another device with import, and download the hosting file to
        publish for everyone.
      </PageHead>

      <div className="adm-grid adm-grid--2 adm-grid--top">
        <Card title="Export backup" sub="The complete draft, including photos, sealed results and hidden pages. Keep it private.">
          <p className="adm-muted">About {formatBytes(backupSize)}. File name includes today&rsquo;s date.</p>
          <button type="button" className="btn" disabled={exportOff} onClick={exportBackup}>
            Download backup (.json)
          </button>
          {noSaveNote}
        </Card>

        <Card title="Import backup" sub="Load a backup file into the draft. Missing fields are filled with defaults.">
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} data-testid="import-input" />
          <button type="button" className="btn" disabled={importing} onClick={() => fileRef.current?.click()}>
            {importing ? 'Reading…' : 'Choose backup file…'}
          </button>
          {importErr && (
            <p className="adm-warn" role="alert">
              {importErr}
            </p>
          )}
        </Card>

        <Card tone="gold" title="Download content.json for hosting" sub="Publish for everyone, on every device." className="adm-grid__wide">
          <ol className="adm-steps">
            <li>
              Download <code>content.json</code> below. It is the public copy of your draft: unrevealed award results (and every result of a switched-off award) are stripped automatically
              {sealed ? ` (${sealed} sealed result${sealed > 1 ? 's' : ''}, season podiums or special-award winners, will be left empty)` : ''}, and hidden pages stay hidden.
            </li>
            <li>
              Put it in the site&rsquo;s <code>public/</code> folder (in a built site: next to <code>index.html</code>), replacing any older copy.
            </li>
            <li>Redeploy the site. Every visitor now sees this version.</li>
          </ol>
          <div className="adm-row">
            <button type="button" className="btn btn--gold" disabled={exportOff} onClick={exportHosting}>
              Download content.json for hosting
            </button>
            {dirty && published.publishedAt && (
              <button type="button" className="btn" disabled={exportOff} onClick={exportPublished} title="Leaves out draft edits you have not published on this device">
                Download only what is published on this device
              </button>
            )}
          </div>
          {noSaveNote}
          {dirty && published.publishedAt && (
            <p className="adm-muted">
              Your draft has unpublished edits. The gold button hosts the whole draft; the other one hosts exactly what this device&rsquo;s public view
              shows now (including pages you published or hid one by one).
            </p>
          )}
        </Card>

        {dirty && (
          <Card title="Use the published copy as the draft" sub="When the live site is newer than this device (e.g. results entered elsewhere)." className="adm-grid__wide">
            <p className="adm-muted">
              Ceremony mode and the admin show the draft stored on this device. If the public site already has newer content (the results, the
              letters), load it here so the ceremony on this device shows it too.
            </p>
            <div className="adm-row">
              <button type="button" className="btn btn--gold" onClick={loadPublished}>
                Load the published copy into the draft
              </button>
            </div>
          </Card>
        )}

        <Card tone="wine" title="Reset everything" sub="Start over from the default placeholders." className="adm-grid__wide">
          <div className="adm-row adm-row--between">
            <p className="adm-muted">
              Erases every player, photo, stat, result and message in the draft (two confirmations). The public view only changes if you publish afterwards.
            </p>
            <button type="button" className="btn adm-btn-danger" onClick={reset}>
              Reset to defaults
            </button>
          </div>
        </Card>
      </div>

      <div className="adm-note">
        <Chip tone="muted">No login</Chip>
        <p>
          There is no account or password: the dashboard edits the copy stored in this browser. Clearing site data or using a private window means
          starting from the published content again, so keep a backup.
        </p>
      </div>
    </div>
  );
}
