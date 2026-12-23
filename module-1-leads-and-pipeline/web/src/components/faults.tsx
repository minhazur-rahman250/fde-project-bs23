import { Component, type ReactNode } from 'react';

/** Shows a way back instead of a blank page when a page has a fault. */
export class Faults extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="message error" role="alert">
        <p>Something went wrong on this page.</p>
        <a href="/">Go to the leads</a>
      </div>
    );
  }
}
