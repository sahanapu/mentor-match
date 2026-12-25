import { centerSlugs } from "./places";
import { createRoot } from "react-dom/client";

const center = location.pathname.match(/^\/centers\/outreach\/?$/)
  ? 3
  : centerSlugs.indexOf(
      location.pathname.match(/^\/centers\/([^/]+)\/?$/)?.[1] ?? "",
    );

if (center >= 0) {
  import("./CenterWorkspace").then(({ CenterWorkspace }) => {
    createRoot(document.getElementById("root")!).render(
      <CenterWorkspace center={center} />,
    );
  });
} else if (/^\/(dashboard\/?|campus\/?)?$/.test(location.pathname)) {
  import("./Dashboard").then(({ App }) => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
} else {
  void import("./legacy");
}
