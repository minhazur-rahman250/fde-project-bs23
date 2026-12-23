import type { ReactNode } from 'react';
import styles from './Facts.module.css';

/** Labels with their values. */
export const Facts = ({ children }: { children: ReactNode }) => (
  <dl className={styles.facts}>{children}</dl>
);

export const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd className="saved-text">{children}</dd>
  </div>
);
