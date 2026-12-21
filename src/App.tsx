import { StoreProvider } from './store/store';
import { ExporterProvider } from './viewer/Exporter';
import { useRoute } from './viewer/route';
import { Viewer } from './viewer/Viewer';
import { Presentation } from './viewer/Presentation';
import { Admin } from './admin/Admin';
import { RenderOne } from './viewer/RenderOne';

function Routes() {
  const r = useRoute();
  switch (r.name) {
    case 'admin':
      return <Admin tab={r.tab} />;
    case 'preview':
      return <Viewer audience="admin" storyId={r.storyId} />;
    case 'present':
      return <Presentation audience="public" storyId={r.storyId} />;
    case 'render':
      return <RenderOne storyId={r.storyId} source={r.source} still={r.still} step={r.step} />;
    case 'ceremony':
      return <Presentation audience="admin" storyId={r.storyId} />;
    default:
      return <Viewer audience="public" storyId={r.storyId} />;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <ExporterProvider>
        <Routes />
      </ExporterProvider>
    </StoreProvider>
  );
}
