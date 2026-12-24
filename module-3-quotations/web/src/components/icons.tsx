import type { ReactNode } from 'react';

/** Small line drawings beside words. They are hidden from screen readers, which read the words. */
const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const drawing = (path: string) => () => (
  <Icon>
    <path d={path} />
  </Icon>
);

/** The shop's mark. */
export const SofaIcon = drawing(
  'M5 10V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 1 1 4 0v5H3v-5Zm3 5v2m12-2v2',
);
export const PaperIcon = drawing('M6 3h8l4 4v14H6V3Zm8 0v4h4M9 12h6m-6 4h6');
export const TagIcon = drawing('M3 4h8l10 10-7 7L3 11V4Zm5 4v.01');
export const PersonIcon = drawing(
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5a7.5 7.5 0 0 1 15 0',
);
export const ChartIcon = drawing('M4 20h16M7 16v-5m5 5V6m5 10V9');
export const PlusIcon = drawing('M12 5v14M5 12h14');
export const CheckIcon = drawing('m5 13 4 4L19 7');
export const NextIcon = drawing('m9 6 6 6-6 6');
export const PreviousIcon = drawing('m15 6-6 6 6 6');
export const PencilIcon = drawing('m4 20 1-4L16 5l3 3L8 19l-4 1Zm10-13 3 3');
export const BackIcon = drawing('M19 12H5m6-6-6 6 6 6');
export const LeaveIcon = drawing('M10 4H5v16h5m5-12 4 4-4 4m4-4H9');
