import { Component, type ReactNode } from 'react';
import { StoreProvider } from './store/store';
import { DialogHost } from './components/Dialogs';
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

/** Last-resort boundary: a crash anywhere shows a way back instead of a blank page. */
class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error('[app] crashed', error);
  }
  componentDidMount() {
    window.addEventListener('hashchange', this.reset);
  }
  componentWillUnmount() {
    window.removeEventListener('hashchange', this.reset);
  }
  reset = () => this.state.error && this.setState({ error: null });
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="loading" role="alert">
        <span>Sorry, this page could not be displayed.</span>
        <a className="btn btn--gold" href="#/view">Back to the home page</a>
      </div>
    );
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <ExporterProvider>
          <Routes />
        <DialogHost />
        </ExporterProvider>
      </StoreProvider>
    </AppErrorBoundary>
  );
}
