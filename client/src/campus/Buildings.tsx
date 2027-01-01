/** The 3D campus. The scene loads on its own, so the page shows up before it is ready. */
import { useEffect, useRef, useState } from "react";

export type View = {
  /** The level of each building, as four digits: "2131". */
  levels: string;
  yaw: number;
  pitch: number;
  zoom: number;
  focus: number;
  interacting: boolean;
  still: boolean;
};

async function photograph(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/**
 * A photo that is ready to become a texture. The browser unpacks it in the background and
 * turns it upside down, which is how WebGL wants it, so the page doesn't freeze.
 */
async function flipped(url: string) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`Couldn't load ${url}`);
  return createImageBitmap(await answer.blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
  });
}

/** Start the scene without the person's levels if the server takes longer than this. */
const PATIENCE = 2000;

/**
 * False when the browser would draw 3D on the processor. The campus then freezes the page for
 * minutes, so those computers keep the flat picture.
 */
function hasGraphicsChip() {
  const test = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  test?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!test;
}

export function Buildings({
  waiting,
  ...view
}: View & {
  /** True until we know how tall this person's buildings are. */
  waiting: boolean;
}) {
  const { levels, yaw, pitch, zoom, focus, interacting, still } = view;
  const lens = useRef(view);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    lens.current = { yaw, pitch, zoom, focus, interacting, still, levels };
    canvas.current?.dispatchEvent(new Event("viewchange"));
  }, [yaw, pitch, zoom, focus, interacting, still, levels]);
  // Building the scene once, after the page shows its words, beats building it twice.
  const [begun, begin] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const start = (delay: number) => {
      timer = setTimeout(() => begin(true), delay);
    };
    // A timer set inside a frame fires after that frame is on the screen.
    const frame = waiting ? 0 : requestAnimationFrame(() => start(0));
    if (waiting) start(PATIENCE);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [waiting]);
  useEffect(() => {
    if (!begun) return;
    if (!hasGraphicsChip()) {
      canvas.current!.dataset.ready = "fallback";
      return;
    }
    let cleanup: (() => void) | undefined,
      active = true;
    const sky = innerWidth < 760 ? "/sky-small.webp" : "/sky.webp";
    Promise.all([
      import("../Scene"),
      flipped(sky),
      flipped("/campus.webp"),
      photograph("/campus.webp"),
      flipped("/trees.webp"),
    ])
      .then(([{ mount }, ...images]) =>
        mount(
          canvas.current!,
          ...images,
          () => lens.current,
          () => active,
        ),
      )
      .then((stop) => {
        if (active) cleanup = stop;
        else stop();
      })
      .catch((err) => {
        console.error(err);
        if (active) canvas.current!.dataset.ready = "fallback";
      });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [begun]);
  return <canvas ref={canvas} />;
}
