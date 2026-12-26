/** Drag to look around, scroll or pinch to zoom. */
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";

const clampZoom = (zoom: number) => Math.min(2.55, Math.max(0.82, zoom));

export function useCamera() {
  const [size, resize] = useState([innerWidth, innerHeight]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(false);
  const pinch = useRef(0);
  const pointer = useRef({ x: 0, y: 0, left: 0, top: 0, moved: false });
  const viewport = useRef<HTMLDivElement>(null);
  const [w, h] = size;

  useEffect(() => {
    const update = () => resize([innerWidth, innerHeight]);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  useEffect(() => {
    const element = viewport.current!;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? element.clientHeight
            : 1;
      const change = Math.max(-1, Math.min(1, -event.deltaY * unit * 0.0015));
      setZoom((value) => clampZoom(value * Math.exp(change)));
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);

  const spread = ([a, b]: React.Touch[]) =>
    Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const handlers = {
    onTouchStart(e: TouchEvent) {
      if (e.touches.length !== 2) return;
      pinch.current = spread(Array.from(e.touches));
      pointer.current.moved = true;
    },
    onTouchMove(e: TouchEvent) {
      if (e.touches.length !== 2 || !pinch.current) return;
      const next = spread(Array.from(e.touches));
      const ratio = next / pinch.current;
      setZoom((z) => clampZoom(z * ratio));
      pinch.current = next;
    },
    onTouchEnd(e: TouchEvent) {
      if (!e.touches.length) pinch.current = 0;
    },
    onTouchCancel() {
      pinch.current = 0;
    },
    onPointerDown(e: PointerEvent) {
      if (!e.isPrimary) return;
      pointer.current = {
        x: e.clientX,
        y: e.clientY,
        left: pan.x,
        top: pan.y,
        moved: false,
      };
    },
    onPointerMove(e: PointerEvent) {
      if (!e.buttons || !e.isPrimary || pinch.current) return;
      const p = pointer.current,
        x = e.clientX - p.x,
        y = e.clientY - p.y;
      if (!p.moved && Math.hypot(x, y) < 5) return;
      p.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag(true);
      setPan({
        x: p.left + x,
        y: Math.min(0.69 * h, Math.max(-0.097 * h, p.top + y)),
      });
    },
    onPointerUp: () => setDrag(false),
    onPointerCancel: () => setDrag(false),
    // A drag that ends on a building must not also click it.
    onClickCapture(e: MouseEvent) {
      if (pointer.current.moved && e.detail) e.stopPropagation();
    },
  };
  return {
    viewport,
    handlers,
    zoom,
    drag,
    yaw: (-pan.x * 5.7) / w,
    pitch: Math.min(1.21, Math.max(0.179, 0.305 + (pan.y * 1.3) / h)),
    mobile: w <= 940 || w / h <= 13 / 11,
    exploring: zoom !== 1 || pan.x !== 0 || pan.y !== 0,
    reset() {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    },
  };
}
