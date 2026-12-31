import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { orNothing } from '../lib/orNothing';

// Drawings and bands the page can live without. If one cannot be fetched or cannot run, only that part stays empty:
// without this, React would clear the whole page, conversation included.
class Quiet extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? null : this.props.children; }
}

export function optional<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Part = lazy(() => orNothing(load)) as unknown as ComponentType<P>;
  return (props: P) => <Quiet><Suspense fallback={null}><Part {...props} /></Suspense></Quiet>;
}
