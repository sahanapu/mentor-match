/** A building's title with the Analytics and Matching settings buttons. */
import { useState } from "react";
import { ChartNoAxesCombined, Settings2 } from "lucide-react";
import { ProfileForm } from "../account/ProfileForm";
import { useMember } from "../lib/live";
import { metrics } from "../lib/people";
import { Modal } from "../ui/Modal";

export function Heading({
  title,
  kind = "Mentor",
}: {
  title: string;
  /** Whose match scores to average. */
  kind?: "Mentor" | "Professor";
}) {
  const { role } = useMember();
  const [view, setView] = useState<"" | "analytics" | "settings">("");
  const matches = role === "Student" || role === "Mentor";
  return (
    <div className="heading">
      <h1>{title}</h1>
      <div className="utility flex">
        <button
          title="Analytics"
          aria-label="Analytics"
          onClick={() => setView("analytics")}
        >
          <ChartNoAxesCombined />
        </button>
        {matches && (
          <button
            title="Matching settings"
            aria-label="Matching settings"
            onClick={() => setView("settings")}
          >
            <Settings2 />
          </button>
        )}
      </div>
      {view && (
        <Modal key={view} close={() => setView("")}>
          {view === "analytics" ? (
            <Analytics
              kind={kind}
              edit={matches ? () => setView("settings") : undefined}
            />
          ) : (
            <>
              <h2>Matching settings</h2>
              <p>
                {role === "Student"
                  ? "We compare these with each mentor. Your résumé stays private."
                  : "Students are matched with you on these."}
              </p>
              <ProfileForm matching done={() => setView("")} />
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

function Analytics({ kind, edit }: { kind: string; edit?: () => void }) {
  const live = useMember();
  const { me, role } = live;
  const scores = live.recommendations.filter((r) => r.kind.tag === kind);
  const average = (pick: (r: (typeof scores)[number]) => number) =>
    scores.length
      ? Math.round(scores.reduce((sum, r) => sum + pick(r), 0) / scores.length)
      : 0;
  const averages = [
    average((r) => r.resume),
    average((r) => r.expertise),
    average((r) => r.topic),
    average((r) => r.career),
  ];
  const requests = (tag: string) =>
    live.requests.filter((r) => r.status.tag === tag).length;
  const finished = live.bookings.filter((b) => b.status.tag === "Completed");
  const stats: [string, number][] = [
    [
      role === "Student" ? "Accepted mentors" : "Active mentorships",
      requests("Accepted"),
    ],
    ["Pending requests", requests("Pending")],
    ["Completed meetings", finished.length],
  ];
  if (role === "Student")
    stats.push(
      ["Saved profiles", live.saved.length],
      ["Registrations", live.mySubmissions.length],
      ["Submissions", live.mySubmissions.filter((s) => s.link).length],
      ["Externship applications", live.myApplications.length],
      ["Outreach drafts", live.drafts.length],
    );
  else
    stats.push(
      [
        "Competitions hosted",
        live.competitions.filter((c) => c.hostId === me.id).length,
      ],
      ["Entries received", live.hostSubmissions.length],
      ["Applications received", live.companyApplications.length],
    );
  return (
    <>
      <h2>Activity analytics</h2>
      {role === "Student" && (
        <>
          <b>
            Average match across {kind === "Mentor" ? "mentors" : "professors"}
          </b>
          <div className="metrics">
            {metrics.map((label, i) => (
              <div key={label}>
                <div className="flex">
                  {label}
                  <b>{averages[i]}%</b>
                </div>
                <div className="track">
                  <div style={{ width: averages[i] + "%" }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {stats.map(([label, value]) => (
        <div className="stat flex" key={label}>
          {label}
          <b>{value}</b>
        </div>
      ))}
      {edit && <button onClick={edit}>Edit matching settings</button>}
    </>
  );
}
