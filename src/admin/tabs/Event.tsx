import { useStore } from '../../store/store';
import { useEdit } from '../edit';
import { Card, Field, MiniPreview, PageHead, Select, TextArea, TextInput } from '../ui';

const ZONES: { value: string; label: string }[] = [
  { value: 'America/Chicago', label: 'Chicago — Central Time (US)' },
  { value: 'America/New_York', label: 'New York — Eastern Time (US)' },
  { value: 'America/Denver', label: 'Denver — Mountain Time (US)' },
  { value: 'America/Phoenix', label: 'Phoenix — Arizona (no DST)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles — Pacific Time (US)' },
  { value: 'America/Anchorage', label: 'Anchorage — Alaska' },
  { value: 'Pacific/Honolulu', label: 'Honolulu — Hawaii' },
  { value: 'America/Toronto', label: 'Toronto — Eastern Time (CA)' },
  { value: 'America/Mexico_City', label: 'Mexico City' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris / Berlin / Madrid' },
  { value: 'Asia/Ho_Chi_Minh', label: 'Ho Chi Minh City / Hanoi' },
  { value: 'Asia/Singapore', label: 'Singapore' },
  { value: 'Asia/Tokyo', label: 'Tokyo / Seoul' },
  { value: 'Australia/Sydney', label: 'Sydney' },
  { value: 'UTC', label: 'UTC' },
];

export function EventTab() {
  const { draft } = useStore();
  const e = draft.event;
  const edit = useEdit();
  const zones = ZONES.some((z) => z.value === e.timezone) || !e.timezone ? ZONES : [{ value: e.timezone, label: e.timezone }, ...ZONES];

  return (
    <div className="adm-page">
      <PageHead kicker="01 · Home page" title="The Event">
        Title, welcome message and the when &amp; where shown on the opening poster (portrait 9:16 and landscape 16:9: use the P / L switch under the
        preview). The countdown uses the date, time and time zone below. Leave a field empty to show an elegant “TBA” placeholder.
      </PageHead>

      <div className="adm-split">
        <div className="adm-stack">
          <Card title="Headline">
            <div className="adm-form">
              <Field label="Event title" wide>
                <TextInput value={e.title} onChange={(v) => edit.event({ title: v })} placeholder="BALLON D'OR 2026" />
              </Field>
              <Field label="Tagline" wide>
                <TextInput value={e.tagline} onChange={(v) => edit.event({ tagline: v })} placeholder="The Golden Ball, The Broken Contracts, The Untold Stories" />
              </Field>
              <Field label="Welcome message" wide hint="Shown on the home poster for all players and guests. Recommended ≤ 200 characters; a long venue, location or dress code leaves less room.">
                <TextArea value={e.welcome} onChange={(v) => edit.event({ welcome: v })} rows={4} recommended={200} />
              </Field>
            </div>
          </Card>

          <Card title="When" sub="Leave date or time empty until it is confirmed.">
            <div className="adm-form">
              <Field label="Date" aside={e.date ? <ClearBtn onClick={() => edit.event({ date: '' })} /> : undefined}>
                <input type="date" className="adm-input" value={e.date} onChange={(ev) => edit.event({ date: ev.target.value })} />
              </Field>
              <Field label="Time" aside={e.time ? <ClearBtn onClick={() => edit.event({ time: '' })} /> : undefined}>
                <input type="time" className="adm-input" value={e.time} onChange={(ev) => edit.event({ time: ev.target.value })} />
              </Field>
              <Field label="Time zone" wide hint="Used for the countdown, so guests anywhere count down to the same moment.">
                <Select value={e.timezone || 'America/Chicago'} onChange={(v) => edit.event({ timezone: v })} options={zones} />
              </Field>
            </div>
          </Card>

          <Card title="Where">
            <div className="adm-form">
              <Field label="Location">
                <TextInput value={e.location} onChange={(v) => edit.event({ location: v })} placeholder="Chicago, IL" />
              </Field>
              <Field label="Venue" hint="Optional. Hidden when empty.">
                <TextInput value={e.venue} onChange={(v) => edit.event({ venue: v })} placeholder="e.g. The Grand Ballroom" />
              </Field>
              <Field label="Dress code" wide hint="Optional. Hidden when empty. Keep it short (about 30 characters) or the poster shortens it.">
                <TextInput value={e.dressCode} onChange={(v) => edit.event({ dressCode: v })} placeholder="e.g. Black tie & golden boots" />
              </Field>
            </div>
          </Card>
        </div>
        <aside className="adm-aside">
          <MiniPreview storyId="home" />
        </aside>
      </div>
    </div>
  );
}

function ClearBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="adm-link"
      onClick={(ev) => {
        ev.preventDefault();
        onClick();
      }}
    >
      Clear
    </button>
  );
}
