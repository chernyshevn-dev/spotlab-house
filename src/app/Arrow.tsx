export function Arrow({ direction }: { direction: "left" | "right" | "upRight" }) {
  const paths = {
    left: "M14 8H2m5-5L2 8l5 5",
    right: "M2 8h12M9 3l5 5-5 5",
    upRight: "M3 13 13 3M4 3h9v9",
  };
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[direction]} />
    </svg>
  );
}
