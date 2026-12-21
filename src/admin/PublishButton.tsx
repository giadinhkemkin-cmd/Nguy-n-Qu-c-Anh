import { useState } from 'react';
import { useStore } from '../store/store';
import { useToast } from './ui';

/** Publishes the whole draft to the public view of THIS browser only. The label
 *  says so, because visitors on other devices only see a change once the hosted
 *  content.json is replaced (Data tab). */
export function PublishButton({ big }: { big?: boolean }) {
  const { publish, dirty, published } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const done = !dirty && !!published.publishedAt;
  const verb = busy ? 'Publishing…' : done ? 'Published' : 'Publish';
  return (
    <button
      type="button"
      className={`btn btn--gold adm-publish ${big ? '' : 'btn--sm'} ${done ? 'is-done' : ''}`}
      disabled={!dirty || busy}
      title={
        dirty
          ? 'Copy the whole draft to the public view in this browser only. To publish for everyone, download content.json (Data tab) and redeploy.'
          : 'Nothing new to publish on this device'
      }
      onClick={async () => {
        setBusy(true);
        try {
          await publish();
          toast('Published on this device. For everyone: Data → Download content.json, then redeploy.');
        } catch (e) {
          console.error(e);
          toast('Publishing failed: this browser could not save the data.', 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      {verb}
      <span className="adm-publish__scope"> on this device</span>
      <span className="adm-publish__scope-xs"> on device</span>
    </button>
  );
}
