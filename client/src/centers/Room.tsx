import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
} from "lucide-react";
/** A session: the video call, shared notes and chat. */
import { useEffect, useRef, useState } from "react";
import { useProcedure, useReducer } from "spacetimedb/react";
import { procedures, reducers } from "../module_bindings";
import type { Booking } from "../module_bindings/types";
import { unwrap, useAction } from "../lib/action";
import { randomCode } from "../lib/randomCode";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { ms, showSoon } from "../lib/time";
import { useCall } from "../lib/useCall";
import { Avatar } from "../ui/Avatar";
import { Problem } from "../ui/Problem";
import { Thread } from "../ui/Thread";
import { Notes } from "./Notes";

export function Room({
  booking,
  finished,
  leave,
}: {
  booking: Booking;
  finished: () => void;
  leave: () => void;
}) {
  const now = useNow();
  const { me } = useMember();
  const recipientId =
    booking.requestId >= 1n << 63n ? otherPerson(booking, me.id) : undefined;
  const complete = useReducer(reducers.completeBooking);
  const { busy, error, run } = useAction();
  const started = ms(booking.startsAt) <= now;
  // The other person may end the session first. Then there is only the review left.
  const over = booking.status.tag !== "Scheduled";
  useEffect(() => {
    if (over) finished();
  }, [over]);
  if (over) return null;
  const end = (
    <button
      className="end-call"
      disabled={busy}
      onClick={() =>
        started
          ? void run(() => complete({ bookingId: booking.id }), finished)
          : leave()
      }
    >
      <PhoneOff />
      {started ? "End Session" : "Leave call"}
    </button>
  );
  return (
    <>
      <h2>{booking.topic}</h2>
      <div className="call-layout">
        <div>
          {booking.mode.tag === "Video" ? (
            <VideoCall booking={booking} end={end} />
          ) : (
            <>
              <Thread requestId={booking.requestId} recipientId={recipientId} />
              {end}
            </>
          )}
          <Problem text={error} />
          {!started && <small>Starts {showSoon(booking.startsAt, now)}</small>}
        </div>
        <section>
          <h2>Session Notes</h2>
          <Notes booking={booking} />
        </section>
      </div>
      {booking.mode.tag === "Video" && (
        <details>
          <summary>Session chat</summary>
          <Thread requestId={booking.requestId} recipientId={recipientId} />
        </details>
      )}
    </>
  );
}

function VideoCall({
  booking,
  end,
}: {
  booking: Booking;
  end: React.ReactNode;
}) {
  const live = useMember();
  const call = useCall(booking.id, booking.mentorId === live.me.id);
  const makeRoom = useProcedure(procedures.createVideoRoom);
  const { busy, error, run } = useAction();
  const other = otherPerson(booking, live.me.id);
  const name = live.nameOf(other);
  return (
    <>
      <div className="stage">
        {!call.theirs.camera && (
          <Avatar name={name} photo={live.profileOf(other)?.photoUrl} />
        )}
        <Picture
          stream={call.remote.video}
          hidden={!call.theirs.camera}
          label={name + "'s camera"}
        />
        <Picture
          stream={call.preview}
          hidden={!call.mine.camera}
          label="Your camera"
          mine
        />
        <p role="status">
          {call.live
            ? name + (call.theirs.mic ? "" : " · Muted")
            : `Waiting for ${name} to join`}
        </p>
        <div className="call-controls">
          <button
            aria-label="Microphone"
            aria-pressed={call.mine.mic}
            onClick={() => void call.toggle("mic")}
          >
            {call.mine.mic ? <Mic /> : <MicOff />}
          </button>
          <button
            aria-label="Camera"
            aria-pressed={call.mine.camera && !call.sharing}
            onClick={() => void call.toggle("camera")}
          >
            {call.mine.camera && !call.sharing ? <Video /> : <VideoOff />}
          </button>
          {typeof navigator.mediaDevices?.getDisplayMedia === "function" && (
            <button
              aria-label="Share screen"
              aria-pressed={call.sharing}
              onClick={() => void call.toggle("camera", true)}
            >
              <MonitorUp />
            </button>
          )}
          {end}
        </div>
        <Sound stream={call.remote.audio} />
      </div>
      <Problem text={call.problem || error} />
      {booking.videoUrl ? (
        <a
          className="textLink"
          href={booking.videoUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open the backup room ↗
        </a>
      ) : (
        <button
          className="quiet"
          disabled={busy}
          onClick={() =>
            void run(() =>
              unwrap(makeRoom({ bookingId: booking.id, secret: randomCode() })),
            )
          }
        >
          {busy
            ? "Making a room…"
            : "Can't connect? Make a backup room for both of you"}
        </button>
      )}
    </>
  );
}

function Picture({
  stream,
  hidden,
  label,
  mine = false,
}: {
  stream?: MediaStream;
  hidden: boolean;
  label: string;
  mine?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream ?? null;
  }, [stream]);
  return (
    <video
      ref={video}
      className={mine ? "self" : ""}
      aria-label={label}
      muted
      playsInline
      autoPlay
      hidden={hidden}
    />
  );
}

/**
 * Plays the other person's voice. It can't be left to the video element, because a browser
 * doesn't start one until a picture arrives, and most calls begin with the cameras off.
 */
function Sound({ stream }: { stream?: MediaStream }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [blocked, setBlocked] = useState(false);
  const play = () =>
    audio.current?.play().then(
      () => setBlocked(false),
      // AbortError only means a newer stream replaced this one.
      (error) => setBlocked(error.name === "NotAllowedError"),
    );
  useEffect(() => {
    if (!audio.current) return;
    audio.current.srcObject = stream ?? null;
    if (stream) void play();
  }, [stream]);
  return (
    <>
      <audio ref={audio} />
      {blocked && (
        <button className="dark" onClick={play}>
          Turn on sound
        </button>
      )}
    </>
  );
}
