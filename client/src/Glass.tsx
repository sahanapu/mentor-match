import { useLayoutEffect, useRef, type HTMLAttributes } from "react";
import { portfolio } from "./portfolio";
import "./portfolio.css";
let serial = 0;
export function Glass({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!,
      source = document.getElementById("nav-refraction")!;
    const filter = source.cloneNode(true) as SVGFilterElement;
    filter.id = "lens" + serial++;
    source.after(filter);
    const image = filter.querySelector("feImage")!;
    // Each pane gets its own copy of the portfolio nav and its displacement map.
    const { mobileGlass, updateGlassRefraction } = portfolio({
      createElement: document.createElement.bind(document),
      querySelector: (s: string) => (s.startsWith(".") ? el : image),
    });
    function refresh() {
      updateGlassRefraction();
      // One additional backdrop blur before the unmodified portfolio filter.
      el.style.backdropFilter = "";
      el.style.removeProperty("-webkit-backdrop-filter");
      el.style.backdropFilter = mobileGlass.matches
        ? "blur(3px) saturate(115%)"
        : "";
      if (
        !mobileGlass.matches &&
        CSS.supports("backdrop-filter", "url(#nav-refraction)")
      ) {
        const original = getComputedStyle(el).backdropFilter;
        el.style.backdropFilter = original.replace(
          "#nav-refraction",
          "#" + filter.id,
        );
      }
      const layers =
        el.style.backdropFilter || getComputedStyle(el).backdropFilter;
      const blur = el.classList.contains("landmark")
        ? "blur(30px) "
        : "blur(8px) ";
      const result = blur + (layers === "none" ? "" : layers);
      el.style.setProperty("-webkit-backdrop-filter", result);
      el.style.backdropFilter = result;
    }
    const observer = new ResizeObserver(refresh);
    observer.observe(el);
    mobileGlass.addEventListener("change", refresh);
    refresh();
    return () => {
      observer.disconnect();
      mobileGlass.removeEventListener("change", refresh);
      filter.remove();
    };
  }, []);
  return <div {...props} className={"glass site-nav " + className} ref={ref} />;
}
