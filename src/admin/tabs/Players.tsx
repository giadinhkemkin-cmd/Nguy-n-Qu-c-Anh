import { confirmDialog } from '../../components/Dialogs';
import { useRef, useState, type DragEvent, type PointerEvent as RPointerEvent } from 'react';
import { useStore } from '../../store/store';
import type { Player } from '../../types';
import { PlayerPhoto } from '../../components/story';
import { useEdit } from '../edit';
import { compressImage, dataUrlBytes, formatBytes } from '../image';
import { Card, Chip, Field, MiniPreview, PageHead, PlayerPills, StringListEditor, TextArea, TextInput, useToast } from '../ui';

const completeness = (p: Player) => {
  const parts = [p.name, p.nickname, p.number, p.position, p.photo, p.bio, p.achievements.length ? 'x' : '', p.nominations.length ? 'x' : ''];
  return parts.filter((x) => String(x).trim()).length / parts.length;
};

export function PlayersTab() {
  const { draft } = useStore();
  const [sel, setSel] = useState(draft.players[0]?.id ?? '');
  const player = draft.players.find((p) => p.id === sel) ?? draft.players[0];
  if (!player) return null;
  return (
    <div className="adm-page">
      <PageHead kicker="03 · Nominees" title="The Players">
        Seven profiles for the player cards. Everything here is entered by you: leave a field empty and the card shows a tasteful placeholder.
      </PageHead>
      <PlayerPills
        players={draft.players}
        value={player.id}
        onChange={setSel}
        badge={(p) => {
          const c = completeness(p);
          return <span className={`adm-pill__dot ${c >= 1 ? 'is-full' : c > 0.3 ? 'is-part' : ''}`} title={`${Math.round(c * 100)}% complete`} />;
        }}
      />
      <PlayerEditor key={player.id} player={player} />
    </div>
  );
}

function PlayerEditor({ player }: { player: Player }) {
  const { draft } = useStore();
  const edit = useEdit();
  const set = (patch: Partial<Player>) => edit.player(player.id, patch);
  const main = draft.awards.filter((a) => a.group === 'main');
  const special = draft.awards.filter((a) => a.group === 'special');
  const toggleNom = (id: string, on: boolean) => {
    const order = draft.awards.map((a) => a.id);
    const next = on ? [...new Set([...player.nominations, id])] : player.nominations.filter((x) => x !== id);
    set({ nominations: next.sort((a, b) => order.indexOf(a) - order.indexOf(b)) });
  };

  return (
    <div className="adm-split">
      <div className="adm-stack">
        <Card title="Identity">
          <div className="adm-form adm-form--4">
            <Field label="Full name" wide>
              <TextInput value={player.name} onChange={(v) => set({ name: v })} placeholder="Full name" maxLength={40} />
            </Field>
            <Field label="Nickname" wide>
              <TextInput value={player.nickname} onChange={(v) => set({ nickname: v })} placeholder="e.g. The Maestro" maxLength={32} />
            </Field>
            <Field label="Number">
              <TextInput value={player.number} onChange={(v) => set({ number: v.replace(/[^0-9]/g, '').slice(0, 2) })} placeholder="10" inputMode="numeric" />
            </Field>
            <Field label="Position" wide>
              <TextInput value={player.position} onChange={(v) => set({ position: v })} placeholder="e.g. Striker, Playmaker" maxLength={24} />
            </Field>
          </div>
        </Card>

        <PhotoEditor player={player} />

        <Card title="Biography" sub="A short, punchy bio for the player card.">
          <TextArea value={player.bio} onChange={(v) => set({ bio: v })} rows={4} recommended={260} placeholder="Write the scouting report…" />
        </Card>

        <Card title="Personal achievements" sub="One per line. Three or four fit best on the card.">
          <StringListEditor items={player.achievements} onChange={(achievements) => set({ achievements })} placeholder="e.g. Survived three situationships in one season" addLabel="Add achievement" empty="No achievements yet." max={8} />
        </Card>

        <Card
          title="Award nominations"
          sub="Record the official nominations for this player. This is the organiser's list, not a vote."
          actions={<Chip tone={player.nominations.length ? 'gold' : 'muted'}>{player.nominations.length} selected</Chip>}
        >
          {[
            ['Main awards', main],
            ['Special awards', special],
          ].map(([label, list]) => (
            <fieldset key={label as string} className="adm-noms">
              <legend>{label as string}</legend>
              <div className="adm-noms__grid">
                {(list as typeof main).map((a) => {
                  const on = player.nominations.includes(a.id);
                  return (
                    <label key={a.id} className={`adm-check ${on ? 'is-on' : ''}`}>
                      <input type="checkbox" checked={on} onChange={(e) => toggleNom(a.id, e.target.checked)} />
                      <span className="adm-check__box" aria-hidden />
                      <span className="adm-check__text">
                        {a.name}
                        <small>{a.subtitle}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </Card>
      </div>
      <aside className="adm-aside">
        <MiniPreview storyId={`nominee-${player.id}`} label="Player card" />
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ photo */

function PhotoEditor({ player }: { player: Player }) {
  const edit = useEdit();
  const toast = useToast();
  const set = (patch: Partial<Player>) => edit.player(player.id, patch);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragging = useRef(false);

  const handle = async (file: File | undefined | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await compressImage(file);
      set({ photo: url, photoX: 50, photoY: 30, photoZoom: 1 });
      toast(`Photo saved · ${formatBytes(dataUrlBytes(url))}`);
    } catch (e) {
      toast((e as Error).message || 'Could not read that image.', 'err');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/')) ?? e.dataTransfer.files[0];
    handle(f);
  };
  const dnd = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop,
  };

  const focal = (e: RPointerEvent) => {
    const r = imgRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    set({ photoX: x, photoY: y });
  };

  const fileInput = <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handle(e.target.files?.[0])} />;

  if (!player.photo)
    return (
      <Card title="Photo" sub="Portrait photos work best. Images are resized to 1400px and stored in this browser.">
        <div className={`adm-drop ${over ? 'is-over' : ''}`} {...dnd} onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}>
          <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden>
            <rect x="6" y="10" width="36" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="18" cy="21" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M8 35l11-10 8 7 5-4 10 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <b>{busy ? 'Compressing…' : 'Drop a photo here'}</b>
          <span>or click to choose a file · JPG, PNG, WebP</span>
          {fileInput}
        </div>
      </Card>
    );

  return (
    <Card
      title="Photo"
      sub="Click or drag on the photo to set the focal point. Drop a new image anywhere here to replace it."
      actions={
        <div className="adm-row">
          <button type="button" className="btn btn--sm" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Compressing…' : 'Replace'}
          </button>
          <button
            type="button"
            className="btn btn--sm adm-btn-danger"
            onClick={async () => (await confirmDialog(`Remove ${player.name || 'this player'}'s photo?`, { okLabel: 'Remove photo', danger: true })) && set({ photo: '', photoX: 50, photoY: 30, photoZoom: 1 })}
          >
            Remove
          </button>
        </div>
      }
    >
      {fileInput}
      <div className={`adm-photo ${over ? 'is-over' : ''}`} {...dnd}>
        <div className="adm-photo__focal">
          <div
            className="adm-focal"
            onPointerDown={(e) => {
              dragging.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              focal(e);
            }}
            onPointerMove={(e) => dragging.current && focal(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <img ref={imgRef} src={player.photo} alt={`${player.name} — full photo`} draggable={false} />
            <i className="adm-focal__dot" style={{ left: `${player.photoX}%`, top: `${player.photoY}%` }} />
            <i className="adm-focal__h" style={{ top: `${player.photoY}%` }} />
            <i className="adm-focal__v" style={{ left: `${player.photoX}%` }} />
          </div>
          <span className="adm-muted adm-small">
            Focal point {player.photoX}% · {player.photoY}% · {formatBytes(dataUrlBytes(player.photo))}
          </span>
        </div>
        <div className="adm-photo__side">
          <div className="adm-photo__crops">
            <figure>
              <PlayerPhoto player={player} className="adm-crop adm-crop--card" initialsSize={40} />
              <figcaption>Card</figcaption>
            </figure>
            <figure>
              <PlayerPhoto player={player} className="adm-crop adm-crop--round" initialsSize={24} />
              <figcaption>Badge</figcaption>
            </figure>
          </div>
          <Slider label="Horizontal" value={player.photoX} min={0} max={100} step={1} unit="%" onChange={(v) => set({ photoX: v })} />
          <Slider label="Vertical" value={player.photoY} min={0} max={100} step={1} unit="%" onChange={(v) => set({ photoY: v })} />
          <Slider label="Zoom" value={player.photoZoom} min={1} max={2.5} step={0.05} unit="×" onChange={(v) => set({ photoZoom: v })} fmt={(v) => v.toFixed(2)} />
          <button type="button" className="adm-link" onClick={() => set({ photoX: 50, photoY: 30, photoZoom: 1 })}>
            Reset framing
          </button>
        </div>
      </div>
    </Card>
  );
}

function Slider({ label, value, min, max, step, unit, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="adm-slider">
      <span>
        {label}
        <b>
          {fmt ? fmt(value) : value}
          {unit}
        </b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
