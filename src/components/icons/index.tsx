import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;

/**
 * The icon set, drawn for Headway on a 20 unit grid: 1.8 strokes, round ends, and the angled corners of
 * wayfinding pictograms. Where an icon can carry a station dot, it does. Every icon is decorative by
 * default (aria-hidden); a button that holds only an icon must give itself a name.
 */
function icon(draw: ReactNode, filled?: ReactNode) {
  return function Icon({ className = "size-5", ...props }: IconProps) {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...props}
      >
        {draw}
        {filled && (
          <g fill="currentColor" stroke="none">
            {filled}
          </g>
        )}
      </svg>
    );
  };
}

export const BoardIcon = icon(
  <path d="M3.5 4.5h3v11h-3zM8.5 4.5h3v6.5h-3zM13.5 4.5h3v9h-3z" />,
);
export const ListIcon = icon(
  <path d="M8 5.5h8.5M8 10h8.5M8 14.5h8.5" />,
  <>
    <circle cx="4.5" cy="5.5" r="1.2" />
    <circle cx="4.5" cy="10" r="1.2" />
    <circle cx="4.5" cy="14.5" r="1.2" />
  </>,
);
/** Railway track seen from above and ahead: two rails running to a point, with sleepers across them. The route view. */
export const TrackIcon = icon(
  <path d="M3.5 17.5 8.5 2.5M16.5 17.5 11.5 2.5M3.2 15h13.6M4.8 10.5h10.4M6.4 6h7.2" />,
);
/** Staggered panes, tall beside short, like a board of departures. The overview. */
export const OverviewIcon = icon(
  <path d="M3.5 3.5h6.5v7H3.5zM3.5 12.5H10v4H3.5zM12 3.5h4.5V8H12zM12 10h4.5v6.5H12z" />,
);
export const InboxIcon = icon(
  <path d="M3 11.5 5 5h10l2 6.5v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 11.5h4l1 2h4l1-2h4" />,
);
export const SearchIcon = icon(
  <path d="M16.5 16.5 12.3 12.3M13.8 8.5a5.3 5.3 0 1 1-10.6 0 5.3 5.3 0 0 1 10.6 0Z" />,
);
export const PlusIcon = icon(<path d="M10 4v12M4 10h12" />);
export const CloseIcon = icon(<path d="M5 5l10 10M15 5 5 15" />);
export const CheckIcon = icon(<path d="m4.5 10.5 3.7 3.7L15.5 6.5" />);
export const ChevronIcon = icon(<path d="m5.5 8 4.5 4.5L14.5 8" />);
export const ArrowRightIcon = icon(
  <path d="M3.5 10h12M11 5.5l4.5 4.5-4.5 4.5" />,
);
export const CalendarIcon = icon(
  <path d="M3.5 5h13v11.5h-13zM3.5 8.8h13M7 3.5v3M13 3.5v3" />,
);
export const UserIcon = icon(
  <path d="M13 7.2a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 16.5c.6-3 3-4.7 6-4.7s5.4 1.7 6 4.7" />,
);
export const TagIcon = icon(
  <path d="M3.5 4.5h6l7 7-5 5-7-7z" />,
  <circle cx="7.2" cy="8.2" r="1.1" />,
);
export const FlagIcon = icon(<path d="M5 17V3.5M5 4.5h9l-2 3 2 3H5" />);
export const CommentIcon = icon(<path d="M3.5 4.5h13v9h-6l-3.5 3v-3H3.5z" />);
export const LinkIcon = icon(
  <path d="m8.3 11.7 3.4-3.4M7 9.2l-1.4 1.4a2.6 2.6 0 0 0 3.7 3.7l1.4-1.4M13 10.8l1.4-1.4a2.6 2.6 0 0 0-3.7-3.7L9.3 7.1" />,
);
export const FilterIcon = icon(<path d="M3.5 5h13l-5 6v4.5l-3-1.5V11z" />);
export const SortIcon = icon(
  <path d="M7 16V4m0 0L4 7m3-3 3 3M13 4v12m0 0-3-3m3 3 3-3" />,
);
export const MoreIcon = icon(
  null,
  <>
    <circle cx="4.5" cy="10" r="1.4" />
    <circle cx="10" cy="10" r="1.4" />
    <circle cx="15.5" cy="10" r="1.4" />
  </>,
);
export const SlidersIcon = icon(
  <path d="M4 6h5M15 6h1M4 14h1M11 14h5M14.8 6a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM9.8 14a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0Z" />,
);
export const CommandIcon = icon(
  <path d="M7.5 7.5h5v5h-5zM7.5 7.5V6a1.7 1.7 0 1 0-1.7 1.7zM12.5 7.5V6a1.7 1.7 0 1 1 1.7 1.7zM7.5 12.5V14a1.7 1.7 0 1 1-1.7-1.7zM12.5 12.5V14a1.7 1.7 0 1 0 1.7-1.7z" />,
);
export const TrashIcon = icon(
  <path d="M4.5 6h11M8 6V4.2h4V6M5.8 6l.7 10h7l.7-10" />,
);
export const EditIcon = icon(
  <path d="m4 16 .8-3.6L13 4.2 15.8 7l-8.2 8.2zM11.6 5.6l2.8 2.8" />,
);
export const GripIcon = icon(
  null,
  <>
    <circle cx="7.5" cy="5" r="1.1" />
    <circle cx="12.5" cy="5" r="1.1" />
    <circle cx="7.5" cy="10" r="1.1" />
    <circle cx="12.5" cy="10" r="1.1" />
    <circle cx="7.5" cy="15" r="1.1" />
    <circle cx="12.5" cy="15" r="1.1" />
  </>,
);
export const BellIcon = icon(
  <path d="M5.5 14V9a4.5 4.5 0 0 1 9 0v5l1.2 1.5H4.3zM8.5 17.5h3" />,
);
export const DayIcon = icon(
  <path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M5 5l1.4 1.4M13.6 13.6 15 15M15 5l-1.4 1.4M6.4 13.6 5 15M13 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />,
);
export const NightIcon = icon(
  <path d="M16 11.6A6.5 6.5 0 1 1 8.4 4 5.2 5.2 0 0 0 16 11.6Z" />,
);
export const AlertIcon = icon(
  <path d="M10 3.5 17 16H3zM10 8.5v3.5" />,
  <circle cx="10" cy="14" r="1" />,
);
export const ClockIcon = icon(
  <path d="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM10 6v4.2l2.8 1.6" />,
);
export const EyeIcon = icon(
  <path d="M2.5 10S5.4 4.8 10 4.8 17.5 10 17.5 10 14.6 15.2 10 15.2 2.5 10 2.5 10ZM12.2 10a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0Z" />,
);
export const EyeOffIcon = icon(
  <path d="M3.5 3.5l13 13M8.2 5.1A7.2 7.2 0 0 1 10 4.8c4.6 0 7.5 5.2 7.5 5.2a12.6 12.6 0 0 1-2.6 3.1M12.5 14.9a7.2 7.2 0 0 1-2.5.3C5.4 15.2 2.5 10 2.5 10a12.6 12.6 0 0 1 3-3.4M8.3 8.3a2.2 2.2 0 0 0 3.1 3.1" />,
);
export const CopyIcon = icon(<path d="M7.5 7.5h8v8h-8zM12.5 7.5v-3h-8v8h3" />);
export const SpinnerIcon = ({ className = "size-5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
    className={`${className} motion-safe:animate-spin`}
    {...props}
  >
    <path d="M10 3a7 7 0 1 0 7 7" />
  </svg>
);
