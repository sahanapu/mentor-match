/** Admin tools: numbers, people, the mentor list, reports from members, and workshops. */
import { useEffect } from "react";
import { useTable } from "spacetimedb/react";
import { tables } from "../module_bindings";
import { Mailbox } from "../centers/Composer";
import { MembersOnly } from "../centers/Center";
import { Tabs } from "../centers/Tools";
import { useMember } from "../lib/live";
import { useQuery } from "../lib/query";
import { showTime } from "../lib/time";
import { Frame } from "../ui/Frame";
import { Curriculum } from "./Curriculum";
import { Flags } from "./Flags";
import { Imports } from "./Imports";
import { People } from "./People";
import { Reports } from "./Reports";
import "./admin.css";

export function Admin() {
  useEffect(() => {
    document.title = "Admin · MentorshipMatch";
  }, []);
  return (
    <Frame className="admin">
      <MembersOnly>
        <Tools />
      </MembersOnly>
    </Frame>
  );
}

function Tools() {
  const { role } = useMember();
  const [flags] = useTable(tables.adminFlags);
  const query = useQuery();
  // The server refuses everyone else too. This only avoids showing empty screens.
  if (role !== "Admin")
    return <p className="blank">Only admins can open this page.</p>;
  const waiting = flags.filter((f) => f.status.tag === "Open").length;
  const tabs = [
    { id: "reports", label: "Reports" },
    { id: "people", label: "People" },
    { id: "lists", label: "Mentor lists" },
    { id: "flags", label: "Flagged", count: waiting },
    { id: "workshops", label: "Workshops" },
    { id: "outreach", label: "Outreach review" },
    { id: "log", label: "Activity log" },
  ];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? "reports";
  return (
    <>
      <div className="heading">
        <h1>Admin</h1>
      </div>
      <div className="tools flex">
        <Tabs tabs={tabs} current={tab} />
      </div>
      {tab === "reports" && <Reports />}
      {tab === "people" && <People />}
      {tab === "lists" && <Imports />}
      {tab === "flags" && <Flags />}
      {tab === "workshops" && <Curriculum />}
      {tab === "outreach" && <Mailbox folder="admin" people={[]} />}
      {tab === "log" && <Log />}
    </>
  );
}

/** Every admin action, newest first. */
function Log() {
  const { nameOf } = useMember();
  const [rows] = useTable(tables.adminAudit);
  const sorted = [...rows].sort((a, b) => Number(b.id - a.id));
  return (
    <div
      className="tableWrap"
      role="region"
      aria-label="Activity log"
      tabIndex={0}
    >
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Who</th>
            <th>What</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={String(row.id)}>
              <td>{showTime(row.at)}</td>
              <td>
                {row.adminId === undefined
                  ? "MentorshipMatch"
                  : nameOf(row.adminId)}
              </td>
              <td>{row.action}</td>
              <td>{row.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="blank">Nothing has happened yet.</p>}
    </div>
  );
}
