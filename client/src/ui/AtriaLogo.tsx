import { useId } from "react";

export function AtriaLogo() {
  const gradient = useId();
  return (
    <svg aria-hidden="true" width="31" height="31" viewBox="0 0 34 34">
      <defs>
        <linearGradient id={gradient} x2="1" y2="1">
          <stop stopColor="#101010" />
          <stop offset="1" stopColor="#555555" />
        </linearGradient>
      </defs>
      <path
        d="M5 24V11Q5 4 11 9L23 23Q29 29 29 21V11Q29 4 23 9L11 23Q5 29 5 21"
        fill="none"
        stroke={`url(#${gradient})`}
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
