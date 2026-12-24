/** Two dots joined by a line: the same line the home page draws between a student and a mentor. */
export function JoinedDots({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" className={`text-primary ${className}`}>
      <path d="M5 5C16 5 12 15 23 15" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="5" cy="5" r="4" fill="currentColor" />
      <circle cx="23" cy="15" r="4" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-heading text-xl font-semibold tracking-tight">
      <JoinedDots className="h-5 w-7" />
      MentorshipMatch
    </span>
  );
}
