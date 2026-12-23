import { Component, type ReactNode } from 'react';
import { language, wordsIn } from '../words/words.js';

/** Shows a way back instead of a blank page when a page has a fault. */
export class Faults extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    const { t } = wordsIn(language.get());
    return (
      <div className="message error" role="alert">
        <p>{t('fault')}</p>
        <a href="/">{t('toStart')}</a>
      </div>
    );
  }
}
