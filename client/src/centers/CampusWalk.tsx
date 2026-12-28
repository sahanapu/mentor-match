import { createPortal } from "react-dom";

function Step({ far = false }: { far?: boolean }) {
  return (
    <g
      className={far ? "stride far" : "stride"}
      stroke={far ? "#626573" : "#22232a"}
      strokeWidth="9"
      strokeLinecap="round"
    >
      <path d="M60 69v19" />
      <g className="shin">
        <path d="M60 88v18" />
        <path d="M56 104h8l7 4q2 4-1 4H55Z" fill="#292a31" stroke="none" />
        <path d="M56 111h15" stroke="#aaaeb9" strokeWidth="2" />
      </g>
    </g>
  );
}

export function CampusWalk({ destination }: { destination: string }) {
  return createPortal(
    <div className="hall-transport" role="status">
      <svg width="168" height="128" viewBox="0 0 168 128" aria-hidden="true">
        <path
          d="M9 112h150"
          stroke="#e6e6eb"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g className="walker">
          <ellipse cx="60" cy="112" rx="25" ry="2" fill="#dadbe1" />
          <g className="student">
            <Step far />
            <Step />
            <path
              d="M64 46l4 14 13 5"
              stroke="#878b9e"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stride far arm"
            />
            <path d="M61 29v14" stroke="#b57250" strokeWidth="10" />
            <path d="M54 18h19v6l3 4-3 1q0 8-10 6L53 30Z" fill="#dc996d" />
            <circle cx="70" cy="24" r="1.2" />
            <path
              fill="#24232b"
              d="M56 32Q44 26 50 16q1-7 9-6 5-6 12 0 9 1 4 9l-11 1-2 6q-6-5-5 2Z"
            />
            <path fill="#b9b4ed" d="M49 45q1-10 13-7 11 1 11 14l-1 19H47Z" />
            <rect
              x="36"
              y="40"
              width="18"
              height="29"
              rx="7"
              fill="#2f303b"
              transform="rotate(9 45 54)"
            />
            <path
              d="M49 44q16-12 16 14l-12 5"
              stroke="#373747"
              strokeWidth="4"
              fill="none"
            />
            <g className="stride arm">
              <circle cx="66" cy="74" r="4" fill="#dc996d" />
              <path
                d="M60 47l-2 14 7 10"
                stroke="#9893d7"
                strokeWidth="9"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>
      </svg>
      Walking to {destination}…
    </div>,
    document.body,
  );
}
