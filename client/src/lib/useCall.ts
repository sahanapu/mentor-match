import { useEffect, useRef, useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { reducers, tables } from "../module_bindings";
import { messageOf } from "./action";
import { Call, type Devices, type Remote } from "./call";

const off: Devices = { camera: false, mic: false };

/** Join the call for a booking while the component is on screen. */
export function useCall(bookingId: bigint, isMentor: boolean) {
  const sendSignal = useReducer(reducers.sendSignal);
  const [signals] = useTable(tables.myCallSignals);
  const call = useRef<Call>(undefined);
  const [live, setLive] = useState(false);
  const [remote, setRemote] = useState<Remote>({});
  const [theirs, setTheirs] = useState(off);
  const [mine, setMine] = useState(off);
  const [preview, setPreview] = useState<MediaStream>();
  const [problem, setProblem] = useState("");

  useEffect(() => {
    const current = new Call(isMentor, {
      send: (tag, payload) => sendSignal({ bookingId, kind: { tag }, payload }),
      onLive(live) {
        setLive(live);
        if (!live) setTheirs(off);
      },
      onRemote: setRemote,
      onDevices: setTheirs,
      onProblem: setProblem,
    });
    call.current = current;
    current.join().catch((error) => setProblem(messageOf(error)));
    return () => current.close();
  }, [bookingId, isMentor]);

  // Runs after every change, and once more when the effect above makes a new call.
  useEffect(() => {
    call.current?.receive(signals.filter((s) => s.bookingId === bookingId));
  }, [signals, bookingId, isMentor]);

  const [sharing, setSharing] = useState(false);
  async function toggle(device: keyof Devices, screen = false) {
    const on = device === "camera" && screen !== sharing ? true : !mine[device];
    setProblem("");
    try {
      const kind = device === "camera" ? "video" : "audio";
      const track = await call.current?.setDevice(kind, on, screen);
      if (device === "camera") {
        setSharing(screen && on);
        if (screen && track)
          track.onended = () => {
            void call.current?.setDevice("video", false);
            setSharing(false);
            setPreview(undefined);
            setMine((old) => ({ ...old, camera: false }));
          };
      }
      setMine((old) => ({ ...old, [device]: on }));
      if (device === "camera")
        setPreview(track ? new MediaStream([track]) : undefined);
    } catch {
      if (device === "camera") {
        setSharing(false);
        setPreview(undefined);
        await call.current?.setDevice("video", false);
      }
      setMine((old) => ({ ...old, [device]: false }));
      setProblem(
        `Your ${device === "mic" ? "microphone" : "camera"} isn't available. Check the browser's permission. Chat still works.`,
      );
    }
  }
  return { live, remote, theirs, mine, preview, problem, toggle, sharing };
}
