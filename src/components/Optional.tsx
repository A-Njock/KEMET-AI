import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { orNothing } from '../lib/orNothing';

// A part that cannot be drawn leaves its place empty, or gives it to the words in `instead`:
// without this, React would clear the whole page, conversation included.
export class Quiet extends Component<{ children: ReactNode; instead?: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? this.props.instead ?? null : this.props.children; }
}

/** Drawings and bands the page can live without, also when one cannot be fetched. */
export function optional<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Part = lazy(() => orNothing(load)) as unknown as ComponentType<P>;
  return (props: P) => <Quiet><Suspense fallback={null}><Part {...props} /></Suspense></Quiet>;
}
