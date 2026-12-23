import { useEffect, useRef, type ReactNode } from 'react';
import styles from './Page.module.css';

/** A page with its heading, which gets the focus when the page opens (UX-4). */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className={styles.page}>
      <title>{`${title} - Acme Leave`}</title>
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {children}
    </div>
  );
}

/** A white block on a page. */
export const Panel = ({ children, narrow }: { children: ReactNode; narrow?: boolean }) => (
  <div className={`${styles.panel} ${narrow ? styles.narrow : ''}`}>{children}</div>
);
