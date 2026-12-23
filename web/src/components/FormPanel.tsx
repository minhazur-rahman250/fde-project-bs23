import { useEffect, useRef, type ReactNode } from 'react';
import { Panel } from './Page';

/** A form that opens on a page; its heading gets the focus, so the keyboard continues there. */
export function FormPanel({ title, children }: { title: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    heading.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  return (
    <Panel narrow>
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </Panel>
  );
}
