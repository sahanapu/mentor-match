import { Activity } from "./ui/Activity";
/** Picks the screen for the address. Each one loads only the code and styles it needs. */
import { lazy, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { SpacetimeDBProvider } from "spacetimedb/react";
import { connectionBuilder } from "./lib/conn";
import { LiveProvider, useLive } from "./lib/live";
import { Crash } from "./ui/Crash";
import { checkSubmission } from "./lib/moderation";
import { Offline } from "./ui/Offline";
import { Toast } from "./ui/Toast";

type Load = () => Promise<{ default: ComponentType }>;

const campus: Load = () =>
  import("./Dashboard").then(({ App }) => ({ default: App }));
const screens: [RegExp, Load][] = [
  [/^\/meeting\/?$/, () => import("./centers/Meeting")],
  [/^\/(dashboard|campus|invite|reset)?\/?$/, campus],
  [
    /^\/centers\/[a-z]+\/?$/,
    () => import("./centers/Center").then((m) => ({ default: m.Center })),
  ],
  [
    /^\/admin\/?$/,
    () => import("./admin/Admin").then((m) => ({ default: m.Admin })),
  ],
  [
    /^\/auth\/callback\/?$/,
    () => import("./pages/Callback").then((m) => ({ default: m.Callback })),
  ],
  [
    /^\/about\/?$/,
    () => import("./pages/Info").then((m) => ({ default: m.About })),
  ],
  [
    /^\/privacy\/?$/,
    () => import("./pages/Privacy").then((m) => ({ default: m.Privacy })),
  ],
  [
    /^\/works-cited\/?$/,
    () => import("./pages/Info").then((m) => ({ default: m.WorksCited })),
  ],
];
const missing: Load = () =>
  import("./pages/Info").then((m) => ({ default: m.NotFound }));

const load = screens.find(([path]) => path.test(location.pathname))?.[1];
const Screen = lazy(load ?? missing);

const MentorHome = lazy(() => import("./account/MentorHome"));
function Router() {
  const { me, profile } = useLive();
  // The new password form lives on the campus screen, so a mentor with a reset link goes there.
  const resetting = location.pathname.startsWith("/reset") && !!location.hash;
  if (
    me?.role.tag === "Mentor" &&
    profile?.onboarded &&
    !resetting &&
    /^\/(dashboard|campus|invite|reset|centers\/.*)?\/?$/.test(
      location.pathname,
    )
  )
    return (
      <>
        <MentorHome />
        <Activity />
      </>
    );
  return (
    <>
      <Screen />
      <Activity />
    </>
  );
}
document.addEventListener("submit", checkSubmission, true);
createRoot(document.getElementById("root")!).render(
  <SpacetimeDBProvider connectionBuilder={connectionBuilder}>
    <LiveProvider>
      <Crash>
        <Suspense>
          <Router />
        </Suspense>
      </Crash>
      <Offline />
      <Toast />
    </LiveProvider>
  </SpacetimeDBProvider>,
);
