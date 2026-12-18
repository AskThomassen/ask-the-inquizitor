// Decorative marks drawn as SVG, so they are never read out or measured as text.
// Give them meaning with visible or screen-reader text beside them.

const PATHS = {
  tick: "M4 13.5l5 5L20 5.5",
  cross: "M5.5 5.5l13 13M18.5 5.5l-13 13",
  back: "M19 12H5m6-6l-6 6 6 6",
  enter: "M19 5v7a3 3 0 01-3 3H6m4-4l-4 4 4 4",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({
  name,
  className = "",
  strokeWidth = 2.5,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
