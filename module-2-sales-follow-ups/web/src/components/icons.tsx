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
export const ShirtIcon = drawing('m9 4-6 3 2 5 2-1v9h10v-9l2 1 2-5-6-3a3 3 0 0 1-6 0Z');
export const PhoneIcon = drawing(
  'M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z',
);
export const PeopleIcon = drawing(
  'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 0 0 0-6m2 9a5.5 5.5 0 0 1 3 5',
);
export const PersonIcon = drawing(
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5a7.5 7.5 0 0 1 15 0',
);
export const ChartIcon = drawing('M4 20h16M7 16v-5m5 5V6m5 10V9');
export const BookIcon = drawing(
  'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 5h6m-6 4h6m-6 4h3',
);
export const PlusIcon = drawing('M12 5v14M5 12h14');
export const CheckIcon = drawing('m5 13 4 4L19 7');
export const CrossIcon = drawing('m6 6 12 12M18 6 6 18');
export const ClockIcon = drawing('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2');
export const PencilIcon = drawing('m4 20 1-4L16 5l3 3L8 19l-4 1Zm10-13 3 3');
export const BackIcon = drawing('M19 12H5m6-6-6 6 6 6');
export const SwapIcon = drawing('M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4');
export const LeaveIcon = drawing('M10 4H5v16h5m5-12 4 4-4 4m4-4H9');
