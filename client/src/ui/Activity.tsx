import { useEffect, useLayoutEffect, useState } from "react";
import { asMember, useLive, useNow, type Member } from "../lib/live";
import { notices, type Notice } from "../lib/notices";
import { record } from "../lib/objectives";
import "./activity.css";

function celebrate() {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    localStorage.getItem("atria.still") === "yes"
  )
    return;
  const layer = document.createElement("div");
  layer.className = "atria-rain";
  layer.ariaHidden = "true";
  document.body.append(layer);
  const colors = [
    "#7964ed",
    "#ff866e",
    "#ef69ac",
    "#27bfab",
    "#4d99f4",
    "#ffcc46",
  ];
  for (let i = 0; i < Math.min(160, innerWidth / 6); i++) {
    const piece = document.createElement("i"),
      r = Math.random;
    piece.style.left = ((i + r()) * 100) / Math.min(160, innerWidth / 6) + "%";
    piece.style.background = colors[i % colors.length];
    piece.style.borderRadius = i % 5 === 0 ? "50%" : "2px";
    layer.append(piece);
    const dx = r() * 140 - 70,
      spin = (r() > 0.5 ? -1 : 1) * (320 + r() * 500);
    piece.animate(
      Array.from({ length: 13 }, (_, k) => {
        const t = k / 12;
        return {
          transform:
            "translate(" +
            (dx * t + Math.sin(t * 10 + i) * 28) +
            "px," +
            115 * t +
            "vh) rotate(" +
            spin * t +
            "deg) rotateX(" +
            t * 930 +
            "deg)",
          opacity: t > 0.9 ? 0 : 1,
        };
      }),
      { duration: 2300 + r() * 1350, delay: r() * 850, fill: "both" },
    );
  }
  setTimeout(() => layer.remove(), 4700);
}
export function Activity() {
  const live = useLive(),
    member = asMember(live);
  return member && live.ready && member.profile.onboarded ? (
    <Alerts key={String(member.me.id)} live={member} />
  ) : null;
}
function Alerts({ live }: { live: Member }) {
  const now = useNow(),
    id = live.me.id;
  const [queue, enqueue] = useState<Notice[]>([]);
  const current = queue[0];
  useLayoutEffect(() => {
    function award(e: Event) {
      const { label, building, upgraded } = (e as CustomEvent).detail;
      celebrate();
      enqueue((q) => [
        {
          id: "award" + label,
          title: "🎉 " + label,
          detail:
            building +
            " · Objective complete" +
            (upgraded ? " · Building upgraded!" : ""),
          href: "/dashboard?panel=progress",
          at: Date.now(),
          todo: false,
        },
        ...q.filter((n) => !n.id.startsWith("award")),
      ]);
    }
    window.addEventListener("atria-award", award);
    return () => window.removeEventListener("atria-award", award);
  }, []);
  useEffect(() => {
    const key = "atria-welcome-" + id;
    const first = !localStorage.getItem(key);
    if (first) localStorage.setItem(key, String(Date.now()));
    const shown = JSON.parse(localStorage.getItem("atria-shown-" + id) || "{}");
    const rows = notices(live, now);
    const fresh = rows.filter(
      (n) =>
        !shown[n.id] &&
        (first
          ? ["welcome", "mentors", "challenges"].includes(n.id)
          : n.at >= Number(localStorage.getItem(key)) ||
            n.id.startsWith("confirmed") ||
            n.id.startsWith("answer")),
    );
    record(
      id,
      "shown",
      rows.map((n) => n.id),
    );
    if (fresh.length) enqueue((q) => [...fresh.slice(0, 5), ...q]);
  }, [live, now, id]);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(
      () => enqueue((q) => q.slice(1)),
      current.id.startsWith("award") ? 3000 : 4200,
    );
    return () => clearTimeout(timer);
  }, [current]);
  if (!current) return null;
  return (
    <div className="atria-alerts" role="status">
      <div key={current.id}>
        <a href={current.href} onClick={() => record(id, "read", [current.id])}>
          <strong>{current.title}</strong>
          <span>{current.detail}</span>
        </a>
        <button
          aria-label="Dismiss notification"
          onClick={() => enqueue((q) => q.slice(1))}
        >
          ×
        </button>
      </div>
    </div>
  );
}
