/**
 * A one-on-one video call. The picture and sound go straight from one browser to the other
 * (WebRTC). The two find each other by swapping short messages through our server; see
 * server/src/calls.rs.
 *
 *   1. Each side says Join with a random session id.
 *   2. The mentor answers a Join with an Offer. The student answers the Offer.
 *   3. Both send Ice messages: addresses where they can be reached.
 *
 * Every message names both session ids, so leftovers from an earlier try are ignored.
 */
import type { CallSignal, SignalKind } from "../module_bindings/types";

type Payload = {
  from: string;
  to?: string;
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
};
export type Devices = { camera: boolean; mic: boolean };
type Kind = "video" | "audio";
/** The other person's picture and sound, each in a stream of its own. */
export type Remote = Partial<Record<Kind, MediaStream>>;

export type CallEvents = {
  send: (kind: SignalKind["tag"], payload: string) => Promise<void>;
  /** True once the two browsers are connected, false when the other person leaves. */
  onLive: (live: boolean) => void;
  onRemote: (remote: Remote) => void;
  /** Which devices the other person has on. */
  onDevices: (devices: Devices) => void;
  onProblem: (message: string) => void;
};

/** Tells each browser its public address. It never sees the call itself. */
const iceServers = [{ urls: "stun:stun.l.google.com:19302" }];

export class Call {
  private session = crypto.randomUUID();
  private peer = "";
  private connection?: RTCPeerConnection;
  private channel?: RTCDataChannel;
  private tracks: Partial<Record<Kind, MediaStreamTrack>> = {};
  private handled = new Set<bigint>();
  private queue: Promise<unknown> = Promise.resolve();
  private closed = false;

  constructor(
    /** The mentor makes the offer, so the two sides never offer at once. */
    private offers: boolean,
    private events: CallEvents,
  ) {}

  join() {
    return this.post("Join", {});
  }

  /** Handle new messages one at a time and in order. */
  receive(signals: readonly CallSignal[]) {
    const fresh = signals
      .filter((signal) => !this.handled.has(signal.id))
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const signal of fresh) {
      this.handled.add(signal.id);
      this.queue = this.queue
        .then(() => this.handle(signal.kind.tag, JSON.parse(signal.payload)))
        .catch((error) => {
          if (!this.closed) console.error("Call message failed", error);
        });
    }
  }

  /** Turn the camera or microphone on or off. Returns the track to preview. */
  async setDevice(kind: Kind, on: boolean, screen = false) {
    this.tracks[kind]?.stop();
    delete this.tracks[kind];
    if (on) {
      const stream = screen
        ? await navigator.mediaDevices.getDisplayMedia({ video: true })
        : await navigator.mediaDevices.getUserMedia({
            [kind]: true,
          });
      const track = stream.getTracks()[0];
      // The person may have closed the call while the browser asked for permission.
      if (this.closed) {
        track.stop();
        return undefined;
      }
      this.tracks[kind] = track;
    }
    await this.sender(kind)?.replaceTrack(this.tracks[kind] ?? null);
    this.shareDevices();
    return this.tracks[kind];
  }

  close() {
    this.closed = true;
    this.connection?.close();
    Object.values(this.tracks).forEach((track) => track.stop());
  }

  private async post(kind: SignalKind["tag"], rest: Partial<Payload>) {
    if (this.closed) return;
    const payload: Payload = { from: this.session, ...rest };
    await this.events.send(kind, JSON.stringify(payload));
  }

  private async handle(kind: SignalKind["tag"], data: Payload) {
    if (this.closed) return;
    if (kind === "Join" && this.offers) {
      const { connection, flush } = this.connect(data.from);
      connection.addTransceiver(this.tracks.audio ?? "audio");
      connection.addTransceiver(this.tracks.video ?? "video");
      await connection.setLocalDescription();
      await this.describe("Offer", connection);
      flush();
      return;
    }
    if (data.to !== this.session) return;
    if (kind === "Offer" && !this.offers) {
      const { connection, flush } = this.connect(data.from);
      await connection.setRemoteDescription(data.description!);
      for (const line of connection.getTransceivers()) {
        line.direction = "sendrecv";
        const track = this.tracks[line.receiver.track.kind as Kind];
        await line.sender.replaceTrack(track ?? null);
      }
      await connection.setLocalDescription();
      await this.describe("Answer", connection);
      flush();
      return;
    }
    if (data.from !== this.peer) return;
    if (kind === "Answer")
      await this.connection?.setRemoteDescription(data.description!);
    if (kind === "Ice") await this.connection?.addIceCandidate(data.candidate);
  }

  private describe(kind: "Offer" | "Answer", connection: RTCPeerConnection) {
    return this.post(kind, {
      to: this.peer,
      description: connection.localDescription!.toJSON(),
    });
  }

  /** Start a fresh connection to `peer`, replacing any earlier one. */
  private connect(peer: string) {
    this.connection?.close();
    this.peer = peer;
    const connection = new RTCPeerConnection({ iceServers });
    this.connection = connection;

    // Addresses must arrive after the offer or answer, so hold them until that is sent.
    let held: RTCIceCandidateInit[] | undefined = [];
    const share = (candidate: RTCIceCandidateInit) =>
      void this.post("Ice", { to: peer, candidate }).catch(() =>
        this.events.onProblem(
          "The connection was interrupted. Rejoin the call.",
        ),
      );
    connection.onicecandidate = ({ candidate }) => {
      if (!candidate) return;
      if (held) held.push(candidate.toJSON());
      else share(candidate.toJSON());
    };

    let remote: Remote = {};
    this.events.onRemote(remote);
    connection.ontrack = ({ track }) => {
      remote = { ...remote, [track.kind]: new MediaStream([track]) };
      this.events.onRemote(remote);
    };
    connection.onconnectionstatechange = () => {
      if (this.connection !== connection || this.closed) return;
      this.events.onLive(connection.connectionState === "connected");
    };

    const channel = connection.createDataChannel("devices", {
      negotiated: true,
      id: 0,
    });
    this.channel = channel;
    channel.onopen = () => this.shareDevices();
    channel.onmessage = ({ data }) => this.events.onDevices(JSON.parse(data));
    return {
      connection,
      flush() {
        held?.forEach(share);
        held = undefined;
      },
    };
  }

  private sender(kind: Kind) {
    return this.connection
      ?.getTransceivers()
      .find((line) => line.receiver.track.kind === kind)?.sender;
  }

  private shareDevices() {
    if (this.channel?.readyState !== "open") return;
    const devices: Devices = {
      camera: !!this.tracks.video,
      mic: !!this.tracks.audio,
    };
    this.channel.send(JSON.stringify(devices));
  }
}
