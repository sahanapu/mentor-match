import {
  Users,
  MessageSquare,
  NotebookPen,
  Info,
  Maximize,
  X,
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
  if (booking.mode.tag === "Video")
    return (
      <VideoCall
        booking={booking}
        leave={leave}
        finish={
          started
            ? () =>
                void run(() => complete({ bookingId: booking.id }), finished)
            : undefined
        }
        ending={busy}
        failure={error}
      />
    );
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
          <Thread requestId={booking.requestId} recipientId={recipientId} />
          {end}
          <Problem text={error} />
          {!started && <small>Starts {showSoon(booking.startsAt, now)}</small>}
        </div>
        <section>
          <h2>Session Notes</h2>
          <Notes booking={booking} />
        </section>
      </div>
    </>
  );
}

function VideoCall({
  booking,
  leave,
  finish,
  ending,
  failure,
}: {
  booking: Booking;
  leave: () => void;
  finish?: () => void;
  ending: boolean;
  failure?: string;
}) {
  const [panel, show] = useState("");
  const [confirm, ask] = useState(false);
  const [clock, tick] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const live = useMember();
  const call = useCall(booking.id, booking.mentorId === live.me.id);
  const makeRoom = useProcedure(procedures.createVideoRoom);
  const { busy, error, run } = useAction();
  const other = otherPerson(booking, live.me.id);
  const name = live.nameOf(other);
  const togglePanel = (title: string) => show(panel === title ? "" : title);
  const tile = (mine: boolean) => {
    const id = mine ? live.me.id : other;
    const person = live.nameOf(id);
    const devices = mine ? call.mine : call.theirs;
    const stream = mine ? call.preview : call.remote.video;
    return (
      <div
        key={String(id)}
        className={"call-tile" + (mine && call.live ? " call-inset" : "")}
      >
        {(!devices.camera || !stream) && (
          <Avatar name={person} photo={live.profileOf(id)?.photoUrl} />
        )}
        <Picture
          stream={stream}
          hidden={!devices.camera}
          label={person + "'s video"}
          mine={mine && !call.sharing}
        />
        <span className="call-name">
          {!devices.mic && <MicOff size={15} />}
          {person}
          {mine ? " (you)" : ""}
        </span>
      </div>
    );
  };
  return (
    <div className="meeting-shell">
      <div className="call-top">
        <time>
          {clock.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </time>
        <strong>{booking.topic}</strong>
        <button
          title="Meeting details"
          aria-label="Meeting details"
          onClick={() => togglePanel("Meeting details")}
        >
          <Info />
        </button>
        <button
          title="Participants"
          aria-label="Participants"
          onClick={() => togglePanel("Participants")}
        >
          <Users />
          {call.live ? 2 : 1}
        </button>
      </div>
      <div className="call-body">
        <div className="call-canvas">
          {call.live && tile(false)}
          {tile(true)}
          {!call.live && (
            <span className="call-wait" role="status">
              Waiting for {name}
            </span>
          )}
          <Sound stream={call.remote.audio} />
          {(call.problem || error || failure) && (
            <div className="call-error" role="alert">
              {call.problem || error || failure}
            </div>
          )}
        </div>
        <aside hidden={!panel} className="call-panel">
          <div className="call-heading">
            <h2>{panel}</h2>
            <button aria-label="Close panel" onClick={() => show("")}>
              <X />
            </button>
          </div>
          <div hidden={panel !== "Chat"}>
            <Thread
              requestId={booking.requestId}
              recipientId={booking.requestId >= 1n << 63n ? other : undefined}
            />
          </div>
          <div hidden={panel !== "Notes"}>
            <Notes booking={booking} />
          </div>
          {panel === "Participants" &&
            [live.me.id, other].map((id) => (
              <p key={String(id)}>
                {live.nameOf(id)} ·{" "}
                {id === booking.mentorId ? "Mentor" : "Student"}{" "}
                {id === other && !call.live ? "(waiting)" : ""}
              </p>
            ))}
          {panel === "Meeting details" && (
            <>
              <h3>{booking.topic}</h3>
              <p>{booking.startsAt.toDate().toLocaleString()}</p>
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
                      unwrap(
                        makeRoom({
                          bookingId: booking.id,
                          secret: randomCode(),
                        }),
                      ),
                    )
                  }
                >
                  {busy
                    ? "Making a room…"
                    : "Can't connect? Make a backup room for both of you"}
                </button>
              )}
            </>
          )}
        </aside>
      </div>
      <div className="call-dock">
        <button
          title="Microphone"
          aria-label="Microphone"
          aria-pressed={call.mine.mic}
          onClick={() => void call.toggle("mic")}
        >
          {call.mine.mic ? <Mic /> : <MicOff />}
        </button>
        <button
          title="Camera"
          aria-label="Camera"
          aria-pressed={call.mine.camera && !call.sharing}
          onClick={() => void call.toggle("camera")}
        >
          {call.mine.camera && !call.sharing ? <Video /> : <VideoOff />}
        </button>
        {typeof navigator.mediaDevices?.getDisplayMedia === "function" && (
          <button
            title="Share screen"
            aria-label="Share screen"
            aria-pressed={call.sharing}
            onClick={() => void call.toggle("camera", true)}
          >
            <MonitorUp />
          </button>
        )}
        <button
          title="Chat"
          aria-label="Chat"
          aria-pressed={panel === "Chat"}
          onClick={() => togglePanel("Chat")}
        >
          <MessageSquare />
        </button>
        <button
          title="Notes"
          aria-label="Notes"
          aria-pressed={panel === "Notes"}
          onClick={() => togglePanel("Notes")}
        >
          <NotebookPen />
        </button>
        {document.fullscreenEnabled && (
          <button
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            onClick={() =>
              void (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen())
            }
          >
            <Maximize />
          </button>
        )}
        <button
          className="hang-up"
          title="Leave call"
          aria-label="Leave call"
          onClick={() => (finish ? ask(true) : leave())}
        >
          <PhoneOff />
        </button>
        {confirm && (
          <div className="exit-options">
            <button onClick={() => ask(false)}>Stay</button>
            <button onClick={leave}>Leave call</button>
            <button disabled={ending} onClick={finish}>
              End for both
            </button>
          </div>
        )}
      </div>
    </div>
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
  // A browser can hold sound back until someone clicks or types. Any click will do, so a person
  // who doesn't see the button still hears the other one.
  useEffect(() => {
    if (!blocked) return;
    document.addEventListener("click", play);
    document.addEventListener("keydown", play);
    return () => {
      document.removeEventListener("click", play);
      document.removeEventListener("keydown", play);
    };
  }, [blocked]);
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
