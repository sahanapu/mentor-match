import { CenterWorkspace } from "./CenterWorkspace";
import "@fontsource-variable/inter/index.css";
import "./campus.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  House,
  ChartNoAxesCombined,
  MessageCircleMore,
  Bell,
  Settings,
  LogOut,
  CalendarDays,
  ArrowRight,
  X,
  Check,
  Plus,
  Minus,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
} from "./campus-icons";
import { Glass } from "./Glass";
import { mentors } from "./fixtures/preview";
import {
  places,
  centerSlugs,
  centerDescriptions,
  centerActions,
} from "./places";

const nav = [
  "Campus",
  "My Progress",
  "Messages",
  "Notifications",
  "Settings",
  "Log Out",
];
const navIcons = [
  House,
  ChartNoAxesCombined,
  MessageCircleMore,
  Bell,
  Settings,
  LogOut,
];
const titles = [...places, ...nav, "My Profile"];
const locations = [
  [413, 190, 74],
  [221, 230, 62],
  [604, 230, 68],
  [421, 314, 69],
];
const lists = [
  mentors.map((m) => [
    m.name,
    m.field,
    m.reason,
    "Request mentorship",
    "Requested",
  ]),
  [
    [
      "Design for everyone",
      "Design • 7 days left",
      "Prototype a more accessible experience for students.",
      "Enter challenge",
      "Entered",
    ],
    [
      "Smart cities hackathon",
      "Engineering • 15 days left",
      "Build a solution for your neighborhood.",
      "Join hackathon",
      "Joined",
    ],
  ],
  [
    [
      "AI & Tech Mentorship Summit",
      "Today · 4:00 PM",
      "Workshop with Maya Patel",
      "Reserve a seat",
      "Reserved",
    ],
    [
      "Résumé review",
      "Tomorrow · 10:30 AM",
      "One-on-one with Jordan Lee",
      "Book session",
      "Booked",
    ],
    [
      "Portfolio feedback",
      "Friday · 2:00 PM",
      "One-on-one with Alex Morgan",
      "Book session",
      "Booked",
    ],
  ],
  [
    [
      "Looking for a design partner",
      "Technology · Noah Brooks",
      "Anyone want to team up for the accessibility challenge?",
      "Follow discussion",
      "Following",
    ],
    [
      "Breaking into finance",
      "Business · Sam Rivera",
      "What questions do you have about internships?",
      "Follow discussion",
      "Following",
    ],
  ],
];
function Face({ i = 0 }: { i?: number }) {
  return (
    <span
      className="face"
      style={{
        backgroundPosition:
          (i % 2) * 100 + "% " + Math.floor(i / 2) * 100 + "%",
      }}
    />
  );
}
function Buildings({
  levels,
  yaw,
  pitch,
  zoom,
  focus,
  interacting,
  still,
}: {
  levels: string;
  yaw: number;
  pitch: number;
  zoom: number;
  focus: number;
  interacting: boolean;
  still: boolean;
}) {
  const lens = useRef({ yaw, pitch, zoom, focus, interacting, still, levels });
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    lens.current = { yaw, pitch, zoom, focus, interacting, still, levels };
    canvas.current?.dispatchEvent(new Event("viewchange"));
  }, [yaw, pitch, zoom, focus, interacting, still, levels]);
  useEffect(() => {
    let cleanup: (() => void) | undefined,
      active = true;
    const photo = new Image();
    const trees = new Image();
    trees.src = "/trees.webp";
    const sky = new Image();
    sky.src = "/sky.jpg";
    photo.src = "/campus.jpg";
    Promise.all([
      import("./Scene"),
      photo.decode(),
      sky.decode(),
      trees.decode(),
    ])
      .then(([{ mount }]) => {
        if (active)
          cleanup = mount(
            canvas.current!,
            sky,
            photo,
            trees,
            () => lens.current,
          );
      })
      .catch((err) => {
        console.error(err);
        if (active) canvas.current!.dataset.ready = "fallback";
      });
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);
  return <canvas ref={canvas} />;
}
export function App() {
  const [page, setPage] = useState(4),
    [menu, setMenu] = useState(false),
    [collapsed, setCollapsed] = useState(true),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [drag, setDrag] = useState(false),
    [messages, setMessages] = useState<string[]>([]),
    [name, setName] = useState("Alexandra Chen"),
    [motion, setMotion] = useState(false),
    [levels, setLevels] = useState("2222");
  const pinch = useRef(0);
  const pointer = useRef({ x: 0, y: 0, left: 0, top: 0, moved: false });

  const focused = page < 4,
    open = page !== 4;
  const [size, resize] = useState([innerWidth, innerHeight]);
  useEffect(() => {
    const update = () => resize([innerWidth, innerHeight]);
    window.addEventListener("resize", update);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setPage(4);
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const [w, h] = size,
    mobile = w <= 940 || w / h <= 13 / 11;
  const yaw = (-pan.x * 5.7) / w,
    pitch = Math.min(1.21, Math.max(0.179, 0.305 + (pan.y * 1.3) / h));
  function go(i: number) {
    setPage(i);
    setMenu(false);
    if (i === 4) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }
  const viewport = useRef<HTMLDivElement>(null);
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
      setZoom((value) =>
        Math.min(2.55, Math.max(0.82, value * Math.exp(change))),
      );
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);
  const exploring = zoom !== 1 || pan.x !== 0 || pan.y !== 0;
  function controls(i: number) {
    const n = +levels[i];
    const change = (delta: number) =>
      setLevels(
        (current) =>
          current.slice(0, i) +
          Math.min(3, Math.max(1, +current[i] + delta)) +
          current.slice(i + 1),
      );
    return (
      <div className="tiers" role="group" aria-label={places[i] + " level"}>
        <button
          disabled={n === 1}
          aria-label={"Downgrade " + places[i]}
          title="Downgrade"
          onClick={() => change(-1)}
        >
          <Minus size={14} />
        </button>
        <span aria-live="polite">Level {n}</span>
        <button
          disabled={n === 3}
          aria-label={"Upgrade " + places[i]}
          title="Upgrade"
          onClick={() => change(1)}
        >
          <Plus size={14} />
        </button>
      </div>
    );
  }
  const navButton = (i: number) => {
    const Icon = navIcons[i];
    return (
      <button
        key={i}
        aria-label={nav[i]}
        title={nav[i]}
        className={page === i + 4 ? "active" : ""}
        onClick={() => go(i + 4)}
      >
        <Icon size={20} />
        <span>{nav[i]}</span>
      </button>
    );
  };
  return (
    <main
      className={motion ? "still" : ""}
      data-exploring={exploring}
      data-sidebar-collapsed={collapsed && !mobile}
    >
      <div
        className={"view " + (drag ? "drag" : "")}
        ref={viewport}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const [a, b] = Array.from(e.touches);
            pinch.current = Math.hypot(
              a.clientX - b.clientX,
              a.clientY - b.clientY,
            );
            pointer.current.moved = true;
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length !== 2 || !pinch.current) return;
          const [a, b] = Array.from(e.touches);
          const next = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          const ratio = next / pinch.current;
          setZoom((z) => Math.min(2.55, Math.max(0.82, z * ratio)));
          pinch.current = next;
        }}
        onTouchEnd={(e) => {
          if (!e.touches.length) pinch.current = 0;
        }}
        onTouchCancel={() => {
          pinch.current = 0;
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;

          pointer.current = {
            x: e.clientX,
            y: e.clientY,
            left: pan.x,
            top: pan.y,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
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
        }}
        onPointerUp={() => setDrag(false)}
        onPointerCancel={() => setDrag(false)}
        onClickCapture={(e) => {
          if (pointer.current.moved && e.detail) e.stopPropagation();
        }}
      >
        <div className="world">
          <Buildings
            levels={levels}
            yaw={yaw}
            pitch={pitch}
            zoom={zoom}
            focus={page}
            interacting={drag}
            still={
              motion || matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
          {locations.map(([x, y], i) => {
            return (
              <div
                className={"plot p" + i}
                key={i}
                style={
                  {
                    "--x": x / 7.5 + "%",
                    "--y": y / 4.22 + "%",
                  } as CSSProperties
                }
              >
                {!open ? (
                  <Glass className="landmark">
                    <button onClick={() => go(i)}>{places[i]}</button>
                  </Glass>
                ) : (
                  <button
                    className="hit"
                    aria-label={places[i]}
                    onClick={() => go(i)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
      {!open && (
        <>
          <header className="campus-greeting">
            <h1>Welcome Back, {name.split(" ")[0]}</h1>
          </header>
          <Glass className="event">
            <button onClick={() => go(2)}>
              <span>
                <strong>
                  <CalendarDays size={20} /> Upcoming Events
                </strong>
                <em>AI & Tech Mentorship Summit</em>
                <small>Today · 4:00 PM</small>
              </span>
              <i />
            </button>
          </Glass>
          <Glass className="mobile">
            <button aria-label="Navigation" onClick={() => setMenu(!menu)}>
              <Menu />
            </button>
          </Glass>
        </>
      )}
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={"rail " + (menu ? "show" : "")} aria-label="Sidebar">
        <button
          className="rail-toggle"
          aria-label={
            mobile || !collapsed ? "Collapse sidebar" : "Expand sidebar"
          }
          aria-expanded={mobile ? menu : !collapsed}
          aria-controls="campus-menu"
          onClick={() =>
            mobile ? setMenu(false) : setCollapsed((value) => !value)
          }
        >
          {collapsed && !mobile ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>
        <button
          className="brand"
          aria-label="Atria campus"
          onClick={() => go(4)}
        >
          <svg width="31" height="31" viewBox="0 0 34 34">
            <defs>
              <linearGradient id="brand" x2="1" y2="1">
                <stop stopColor="#101010" />
                <stop offset="1" stopColor="#555555" />
              </linearGradient>
            </defs>
            <path
              d="M5 24V11Q5 4 11 9L23 23Q29 29 29 21V11Q29 4 23 9L11 23Q5 29 5 21"
              fill="none"
              stroke="url(#brand)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
          <span>Atria</span>
        </button>
        <nav id="campus-menu" aria-label="Campus menu">
          {[0, 1, 2].map(navButton)}
        </nav>
        {mobile &&
          places.map((v, i) => (
            <button key={i} onClick={() => go(i)}>
              {v}
            </button>
          ))}
        <footer>
          {[4, 5].map(navButton)}
          <button
            className="rail-profile"
            aria-label="My Profile"
            title="My Profile"
            onClick={() => go(10)}
          >
            <Face />
            <span>{name}</span>
          </button>
        </footer>
      </aside>
      {open && (
        <>
          <button
            className={focused ? "scrim clear-scrim" : "scrim"}
            aria-label="Back to campus"
            onClick={() => go(4)}
          />
          <Glass
            className={focused ? "panel center-preview" : "panel"}
            key={page}
          >
            <div className="row">
              <h2>{titles[page]}</h2>
              <button aria-label="Close" onClick={() => go(4)}>
                <X />
              </button>
            </div>
            {focused && (
              <>
                <p className="center-description">{centerDescriptions[page]}</p>
                <div className="center-quick">
                  {centerActions[page].map((action, index) => (
                    <a key={action} href={centerHref(page, index)}>
                      {action}
                      <ArrowRight size={15} />
                    </a>
                  ))}
                </div>
                <h3>
                  {
                    [
                      "Featured mentors",
                      "Open challenges",
                      "Upcoming sessions",
                      "Active discussions",
                    ][page]
                  }
                </h3>
                <div className="center-featured">
                  {lists[page].slice(0, 3).map(([title, detail], index) => (
                    <a key={title} href={centerHref(page) + "#item-" + index}>
                      {page === 0 && <Face i={index + 1} />}
                      <strong>{title}</strong>
                      <small>{detail}</small>
                    </a>
                  ))}
                </div>
                <div className="center-preview-footer">
                  {controls(page)}
                  <a className="center-continue" href={centerHref(page)}>
                    Continue to {places[page]} <ArrowRight size={18} />
                  </a>
                </div>
              </>
            )}
            {page === 5 && (
              <>
                <p>78% complete · 3-week streak</p>
                <progress max={100} value={78} />
                <p>Preview each building’s three levels.</p>
                {places.map((title, i) => (
                  <article key={title}>
                    <strong>{title}</strong>
                    <p>
                      {
                        [
                          "Build mentor relationships",
                          "Submit projects",
                          "Attend sessions",
                          "Help other students",
                        ][i]
                      }
                    </p>
                    <div className="row">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          className={+levels[i] === n ? "primary" : ""}
                          onClick={() =>
                            setLevels(
                              levels.slice(0, i) + n + levels.slice(i + 1),
                            )
                          }
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </>
            )}
            {page === 6 && (
              <>
                <article>
                  <div className="row">
                    <Face i={1} /> Maya Patel
                  </div>
                  <p>
                    Welcome, {name.split(" ")[0]}! What would you like to work
                    on together?
                  </p>
                </article>
                {messages.map((v, i) => (
                  <article key={i}>{v}</article>
                ))}
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setMessages([
                      ...messages,
                      String(new FormData(e.currentTarget).get("text")),
                    ]);
                    e.currentTarget.reset();
                  }}
                >
                  <input required name="text" placeholder="Write a message" />
                  <button aria-label="Send">
                    <Send />
                  </button>
                </form>
              </>
            )}
            {page === 8 && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={motion}
                    onChange={() => setMotion(!motion)}
                  />{" "}
                  Reduce motion
                </label>
                <button onClick={() => go(10)}>Edit profile</button>
              </>
            )}
            {page === 9 && (
              <>
                <p>This is a campus preview. No account is connected.</p>
                <button className="primary" onClick={() => location.reload()}>
                  Restart preview
                </button>
              </>
            )}
            {page === 10 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setName(
                    String(new FormData(e.currentTarget).get("name")).trim() ||
                      name,
                  );
                  go(4);
                }}
              >
                <Face />
                <label>
                  Display name
                  <input
                    name="name"
                    defaultValue={name}
                    required
                    maxLength={32}
                  />
                </label>
                <button className="primary">Save changes</button>
              </form>
            )}
          </Glass>
        </>
      )}
      <div className="campus-loading" role="status" aria-label="Loading campus">
        <span className="campus-spinner" aria-hidden="true" />
      </div>
    </main>
  );
}

function centerHref(index: number, action?: number) {
  const base = "/centers/" + centerSlugs[index];
  return action === undefined ? base : base + "?action=" + action;
}

export function CenterPage({ center }: { center: number }) {
  return <CenterWorkspace center={center} featured={lists[center]} />;
}
