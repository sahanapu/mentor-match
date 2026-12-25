import { centerSlugs } from "./places";
import { createRoot } from "react-dom/client";

const center = centerSlugs.indexOf(
  location.pathname.match(/^\/centers\/([^/]+)\/?$/)?.[1] ?? "",
);

if (center >= 0) {
  import("./Dashboard").then(({ CenterPage }) => {
    createRoot(document.getElementById("root")!).render(
      <CenterPage center={center} />,
    );
  });
} else if (/^\/(dashboard\/?|campus\/?)?$/.test(location.pathname)) {
  import("./Dashboard").then(({ App }) => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
} else {
  void import("./legacy");
}
