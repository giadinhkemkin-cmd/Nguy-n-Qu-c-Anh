import { useState } from 'react';
import { useStore } from '../store/store';
import { useToast } from './ui';

export function PublishButton({ big }: { big?: boolean }) {
  const { publish, dirty, published } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={`btn btn--gold adm-publish ${big ? '' : 'btn--sm'} ${!dirty && published.publishedAt ? 'is-done' : ''}`}
      disabled={!dirty || busy}
      title={dirty ? 'Copy the draft to the public view on this device' : 'Nothing new to publish'}
      onClick={async () => {
        setBusy(true);
        try {
          await publish();
          toast('Published');
        } catch (e) {
          console.error(e);
          toast('Publishing failed: this browser could not save the data.', 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? 'Publishing…' : dirty || !published.publishedAt ? 'Publish' : 'Published'}
    </button>
  );
}
