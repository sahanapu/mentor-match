import { useEffect, useState } from "react";
import { places, centerDescriptions, centerSlugs } from "./places";

const extras = [
  [
    [
      "Nina Patel",
      "Data science",
      "Build a first analytics portfolio and practice explaining your findings.",
      "Request mentorship",
      "Requested",
    ],
    [
      "Morgan Ellis",
      "Product design",
      "Plan a user research study and turn interviews into a stronger case study.",
      "Request mentorship",
      "Requested",
    ],
    [
      "Taylor Brooks",
      "Software engineering",
      "Get guidance on open source contributions, internships, and technical interviews.",
      "Request mentorship",
      "Requested",
    ],
    [
      "Casey Nguyen",
      "Business & entrepreneurship",
      "Test a business idea and prepare a pitch for your first customers.",
      "Request mentorship",
      "Requested",
    ],
  ],
  [
    [
      "Campus accessibility audit",
      "Design · Individual",
      "Identify a real accessibility barrier and present an evidence-based improvement.",
      "Join challenge",
      "Joined",
    ],
    [
      "Data for local good",
      "Data science · Team",
      "Use an open dataset to propose a measurable improvement for your community.",
      "Join challenge",
      "Joined",
    ],
    [
      "Two-minute pitch",
      "Business · Individual",
      "Build a concise pitch that explains your customer, solution, and next experiment.",
      "Join challenge",
      "Joined",
    ],
    [
      "Build for better transit",
      "Engineering · Team hackathon",
      "Prototype a tool that makes local transit easier to use.",
      "Join challenge",
      "Joined",
    ],
  ],
  [
    [
      "Interview practice",
      "One-on-one · 30 minutes",
      "Practice behavioral questions with Alex Morgan and leave with written feedback.",
      "Book session",
      "Booked",
    ],
    [
      "Design critique",
      "Workshop · 45 minutes",
      "Bring one piece of work and get feedback on hierarchy, layout, and accessibility.",
      "Reserve a seat",
      "Reserved",
    ],
    [
      "LinkedIn profile clinic",
      "Workshop · 45 minutes",
      "Update your headline and write a summary that explains what you can contribute.",
      "Reserve a seat",
      "Reserved",
    ],
    [
      "Career path check-in",
      "One-on-one · 30 minutes",
      "Talk through your next semester and choose a concrete step toward your goals.",
      "Book session",
      "Booked",
    ],
  ],
  [
    [
      "Share your first portfolio",
      "Design · Avery Reed",
      "Post one project you are proud of and say what kind of feedback you want.",
      "Follow discussion",
      "Following",
    ],
    [
      "Find a weekend project partner",
      "Technology · Riley Shah",
      "Looking for a teammate interested in civic tech and early prototyping.",
      "Follow discussion",
      "Following",
    ],
    [
      "From class to internship",
      "Career planning · Maya Cole",
      "Share the small steps that helped you turn coursework into an interview.",
      "Follow discussion",
      "Following",
    ],
    [
      "Pitch feedback exchange",
      "Business · Ellis Turner",
      "Share a short pitch and trade feedback with another student.",
      "Follow discussion",
      "Following",
    ],
  ],
];

const tabs = [
  ["Discover", "My requests", "Saved"],
  ["Explore", "My entries", "Saved"],
  ["Schedule", "My bookings", "Saved"],
  ["Discussions", "Following", "Saved"],
];
const guides = [
  [
    "Start with a clear goal",
    "Decide what you want help with, then mention it in your request. A specific goal gives your mentor a good place to start.",
  ],
  [
    "Get ready to submit",
    "Read the brief, plan your deliverable, and check your submission link before sharing it.",
  ],
  [
    "Before your session",
    "Bring one question or a draft you can share. Add the booking to your calendar once you pick a time.",
  ],
  [
    "Start a useful conversation",
    "Share what you are working on, what you have tried, and the kind of help you are looking for.",
  ],
];

type Activity = {
  saved: string[];
  active: Record<string, string>;
  posts: string[][];
  replies: Record<string, string[]>;
};
const emptyActivity: Activity = {
  saved: [],
  active: {},
  posts: [],
  replies: {},
};

function readActivity(key: string): Activity {
  try {
    const saved = localStorage.getItem(key);
    return saved ? { ...emptyActivity, ...JSON.parse(saved) } : emptyActivity;
  } catch {
    return emptyActivity;
  }
}

export function CenterWorkspace({
  center,
  featured,
}: {
  center: number;
  featured: string[][];
}) {
  const storageKey = "atria-center-" + centerSlugs[center];
  const [activity, setActivity] = useState(() => readActivity(storageKey));
  const shortcut = new URLSearchParams(location.search).get("action");
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(
    center === 2 && shortcut === "0" ? "Workshop" : "",
  );
  const [expanded, setExpanded] = useState<number | null>(() => {
    const match = location.hash.match(/^#item-(\d+)$/);
    return match ? Number(match[1]) : null;
  });
  const [writing, setWriting] = useState(false);
  const records = [...featured, ...extras[center], ...activity.posts];
  const groups = Array.from(
    new Set(records.map(([, detail]) => detail.split(" · ")[0])),
  );
  const results = records
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const [title, detail] = item;
      return (
        (!category || detail.split(" · ")[0] === category) &&
        item
          .slice(0, 3)
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (tab === 0 ||
          (tab === 1
            ? Object.hasOwn(activity.active, title)
            : activity.saved.includes(title)))
      );
    });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(activity));
    } catch {
      /* Storage may be disabled. */
    }
  }, [activity, storageKey]);

  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: "nearest" });
  }, []);

  function cancel(title: string) {
    setActivity((current) => {
      const active = { ...current.active };
      delete active[title];
      return { ...current, active };
    });
  }

  function switchTab(index: number) {
    setTab(index);
    setCategory("");
    setQuery("");
    setExpanded(null);
  }

  const [guideTitle, guideText] = guides[center];

  return (
    <main className="center-page">
      <div className="center-page-shell workspace">
        <nav className="center-nav" aria-label="Campus navigation">
          <a href="/dashboard">← Back to campus</a>
          <strong>Atria</strong>
        </nav>
        <div className="workspace-heading">
          <div>
            <h1>{places[center]}</h1>
            <p>{centerDescriptions[center]}</p>
          </div>
          {center === 3 && (
            <button
              className="primary"
              onClick={() => setWriting((value) => !value)}
            >
              {writing ? "Close editor" : "Start a discussion"}
            </button>
          )}
        </div>
        {writing && (
          <form
            className="workspace-editor"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const title = String(form.get("title")).trim();
              const body = String(form.get("body")).trim();
              if (!title || !body || records.some(([name]) => name === title))
                return;
              setActivity((current) => ({
                ...current,
                posts: [
                  ...current.posts,
                  [
                    title,
                    String(form.get("topic")) + " · You",
                    body,
                    "Follow discussion",
                    "Following",
                  ],
                ],
              }));
              setWriting(false);
              switchTab(0);
            }}
          >
            <label>
              Title
              <input name="title" maxLength={80} required />
            </label>
            <label>
              Topic
              <select name="topic">
                <option>Technology</option>
                <option>Design</option>
                <option>Business</option>
                <option>Career planning</option>
              </select>
            </label>
            <label>
              Post
              <textarea name="body" maxLength={1200} required />
            </label>
            <button className="primary">Publish discussion</button>
          </form>
        )}
        <div className="workspace-layout">
          <section>
            <div className="workspace-tabs" aria-label="View">
              {tabs[center].map((name, index) => (
                <button
                  key={name}
                  aria-pressed={index === tab}
                  onClick={() => switchTab(index)}
                >
                  {name}
                  {index === 1
                    ? " " + Object.keys(activity.active).length
                    : index === 2
                      ? " " + activity.saved.length
                      : ""}
                </button>
              ))}
            </div>
            <div className="workspace-filters">
              <label>
                Search
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={
                    [
                      "Name or expertise",
                      "Challenge or topic",
                      "Session or host",
                      "Discussion or industry",
                    ][center]
                  }
                />
              </label>
              <label>
                {["Expertise", "Category", "Format", "Industry"][center]}
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All</option>
                  {groups.map((group) => (
                    <option key={group}>{group}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="center-grid">
              {results.map(
                ({
                  item: [title, detail, description, action, done],
                  index,
                }) => {
                  const isActive = Object.hasOwn(activity.active, title);
                  const isSaved = activity.saved.includes(title);
                  return (
                    <article id={"item-" + index} key={title}>
                      <div className="workspace-card-top">
                        {center === 0 && (
                          <span className="mentor-initials" aria-hidden="true">
                            {title
                              .split(" ")
                              .map((word) => word[0])
                              .slice(0, 2)
                              .join("")}
                          </span>
                        )}
                        <button
                          className="workspace-save"
                          aria-pressed={isSaved}
                          aria-label={(isSaved ? "Unsave " : "Save ") + title}
                          onClick={() =>
                            setActivity((current) => ({
                              ...current,
                              saved: isSaved
                                ? current.saved.filter((name) => name !== title)
                                : [...current.saved, title],
                            }))
                          }
                        >
                          {isSaved ? "Saved" : "Save"}
                        </button>
                      </div>
                      <small>{detail}</small>
                      <h2>{title}</h2>
                      <p>{description}</p>
                      {isActive && (
                        <p className="workspace-status">
                          {done}
                          {activity.active[title] && center === 1
                            ? " · Entry submitted"
                            : ""}
                        </p>
                      )}
                      <div className="workspace-card-actions">
                        <button
                          className="primary"
                          aria-expanded={expanded === index}
                          onClick={() =>
                            setExpanded(expanded === index ? null : index)
                          }
                        >
                          {center === 3
                            ? "Open discussion"
                            : isActive
                              ? "View details"
                              : action}
                        </button>
                        {isActive && (
                          <button onClick={() => cancel(title)}>
                            {center === 3 ? "Unfollow" : "Cancel"}
                          </button>
                        )}
                      </div>
                      {expanded === index && (
                        <div className="workspace-detail">
                          {center !== 3 && (!isActive || center === 1) && (
                            <form
                              onSubmit={(event) => {
                                event.preventDefault();
                                const value = String(
                                  new FormData(event.currentTarget).get(
                                    "details",
                                  ) ?? "",
                                ).trim();
                                setActivity((current) => ({
                                  ...current,
                                  active: { ...current.active, [title]: value },
                                }));
                                setExpanded(null);
                              }}
                            >
                              {center === 0 && (
                                <label>
                                  What would you like help with?
                                  <textarea
                                    name="details"
                                    required
                                    maxLength={400}
                                  />
                                </label>
                              )}
                              {center === 1 && isActive && (
                                <label>
                                  Project link
                                  <input
                                    name="details"
                                    type="url"
                                    required
                                    defaultValue={activity.active[title]}
                                  />
                                </label>
                              )}
                              {center === 2 && (
                                <label>
                                  Booking notes
                                  <textarea name="details" maxLength={300} />
                                </label>
                              )}
                              <button className="primary">
                                {center === 0
                                  ? "Send request"
                                  : center === 1
                                    ? isActive
                                      ? "Save submission"
                                      : "Confirm entry"
                                    : "Confirm booking"}
                              </button>
                            </form>
                          )}
                          {(center === 0 || center === 2) && isActive && (
                            <p>{activity.active[title] || "No notes added."}</p>
                          )}
                          {center === 3 && (
                            <>
                              {!isActive && (
                                <button
                                  onClick={() =>
                                    setActivity((current) => ({
                                      ...current,
                                      active: {
                                        ...current.active,
                                        [title]: "",
                                      },
                                    }))
                                  }
                                >
                                  Follow discussion
                                </button>
                              )}
                              {(activity.replies[title] ?? []).map(
                                (reply, i) => (
                                  <p className="workspace-reply" key={i}>
                                    {reply}
                                  </p>
                                ),
                              )}
                              <form
                                onSubmit={(event) => {
                                  event.preventDefault();
                                  const reply = String(
                                    new FormData(event.currentTarget).get(
                                      "reply",
                                    ),
                                  ).trim();
                                  if (!reply) return;
                                  event.currentTarget.reset();
                                  setActivity((current) => ({
                                    ...current,
                                    replies: {
                                      ...current.replies,
                                      [title]: [
                                        ...(current.replies[title] ?? []),
                                        reply,
                                      ],
                                    },
                                  }));
                                }}
                              >
                                <label>
                                  Reply
                                  <textarea
                                    name="reply"
                                    required
                                    maxLength={500}
                                  />
                                </label>
                                <button className="primary">Post reply</button>
                              </form>
                            </>
                          )}
                        </div>
                      )}
                    </article>
                  );
                },
              )}
            </div>
            {results.length === 0 && (
              <p className="workspace-empty">
                {tab === 0
                  ? "No matches. Try another search or filter."
                  : "Nothing here yet. Browse the center to get started."}
              </p>
            )}
          </section>
          <aside className="workspace-guide">
            <h2>{guideTitle}</h2>
            <p>{guideText}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
