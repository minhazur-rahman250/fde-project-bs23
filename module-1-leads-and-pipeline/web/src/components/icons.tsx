import type { ReactNode } from 'react';

/** Small line drawings beside words. They are hidden from screen readers, which read the words. */
const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const BackIcon = () => (
  <Icon>
    <path d="M19 12H5m6-6-6 6 6 6" />
  </Icon>
);

export const PencilIcon = () => (
  <Icon>
    <path d="m4 20 1-4L16 5l3 3L8 19l-4 1Zm10-13 3 3" />
  </Icon>
);

export const PhoneIcon = () => (
  <Icon>
    <path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="m5 13 4 4L19 7" />
  </Icon>
);

/** The shop's mark: a five-petal flower. */
export const FlowerIcon = () => (
  <svg className="flower" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="6.5" r="4" />
    <circle cx="17.2" cy="10.3" r="4" />
    <circle cx="15.2" cy="16.5" r="4" />
    <circle cx="8.8" cy="16.5" r="4" />
    <circle cx="6.8" cy="10.3" r="4" />
    <circle className="middle" cx="12" cy="12" r="2.8" />
  </svg>
);
