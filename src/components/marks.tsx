type MarkProps = { className?: string };

/**
 * Bespoke geometric marks for the interactive spaces and the hidden
 * desktop trigger. All drawn on a 24px grid with hairline strokes so
 * they sit quietly next to monospace addresses.
 */
export function TerminalMark({ className = "size-4" }: MarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="m7 9.5 3.5 3L7 15.5" />
      <path d="M12.5 15.5H16" />
    </svg>
  );
}

export function GraphMark({ className = "size-4" }: MarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6.5 18 5.5M6 6.5l4.5 10M18 5.5l-5 11.5M10.5 16.5H13" />
      <circle cx="6" cy="6.5" r="1.75" />
      <circle cx="18" cy="5.5" r="1.75" />
      <circle cx="10.5" cy="16.5" r="1.75" />
      <circle cx="13" cy="16.8" r="1.75" />
    </svg>
  );
}

export function DocumentMark({ className = "size-4" }: MarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3.5h8L19 8.5V20.5H6z" />
      <path d="M14 3.5v5h5" />
      <path d="M9 12h6M9 15h6" />
    </svg>
  );
}

/** SM monogram in a hairline square; doubles as the hidden desktop trigger. */
export function MonogramMark({ className = "size-8" }: MarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="30" height="30" rx="7" />
      <text
        x="16"
        y="20"
        textAnchor="middle"
        fontSize="12"
        fontFamily="var(--font-geist-mono), monospace"
        fontWeight="500"
        fill="currentColor"
        stroke="none"
      >
        SM
      </text>
    </svg>
  );
}
