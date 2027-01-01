import { useEffect, useState } from "react";
import { useTable } from "spacetimedb/react";
import { tables } from "../module_bindings";
import { useLive } from "../lib/live";
import { useQuery } from "../lib/query";
import { Room } from "./Room";
import { ReviewForm } from "./ReviewForm";
import "../centers.css";
import "../ui/shared.css";
import "./meeting.css";

export default function Meeting() {
  const live = useLive();
  const [rows, ready] = useTable(tables.myBookings);
  const id = useQuery().id("item");
  const booking = rows.find((row) => row.id === id);
  const [left, leave] = useState(false);
  useEffect(() => {
    document.title = (booking?.topic ?? "Meeting") + " · MentorshipMatch";
  }, [booking?.topic]);
  const back = <a href="/centers/conferences?tab=meetings">Back to meetings</a>;
  if (!live.ready || !ready) return <p role="status">Opening meeting…</p>;
  if (!live.me || !live.profile)
    return (
      <a
        href={
          "/dashboard?next=" +
          encodeURIComponent(location.pathname + location.search)
        }
      >
        Sign in to join
      </a>
    );
  if (
    !booking ||
    booking.mode.tag !== "Video" ||
    booking.status.tag === "Cancelled" ||
    booking.status.tag === "Proposed"
  )
    return (
      <div className="meeting-message">This call is unavailable. {back}</div>
    );
  if (booking.status.tag === "Completed" || left)
    return (
      <div className="atria meeting-message">
        {booking.status.tag === "Completed" ? (
          <ReviewForm
            booking={booking}
            done={() => location.assign("/centers/conferences?tab=meetings")}
          />
        ) : (
          <>
            <h2>You left the call</h2>
            <button onClick={() => leave(false)}>Rejoin</button>
          </>
        )}
        {back}
      </div>
    );
  return (
    <div className="atria meeting-page">
      <Room
        booking={booking}
        leave={() => leave(true)}
        finished={() => leave(true)}
      />
    </div>
  );
}
