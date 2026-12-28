/** Outreach Hub: professors to write to about research. */
import { ArrowLeft, History, Inbox, Send } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMember } from "../lib/live";
import { professors, type Person } from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { places } from "../places";
import { MentorCard } from "./MentorshipHall";
import { MentorDetail } from "./MentorDetail";
import { useTable } from "spacetimedb/react";
import { tables } from "../module_bindings";
import { Composer, Mailbox } from "./Composer";
import { AtriaLogo } from "../ui/AtriaLogo";
import { HallLayout } from "./HallSidebar";
import { Heading } from "./Heading";

import { Tabs, usePeople, type Tab } from "./Tools";

export function Community() {
  const live = useMember();
  const query = useQuery();
  const people = professors(live);
  const [decisions] = useTable(tables.myMailDecisions);
  const [reviews] = useTable(tables.myOutreachReviews);
  const recipient = people.find((p) => p.id === query.id("compose"));
  if (recipient && live.role === "Student")
    return (
      <HallLayout center={3}>
        <Heading title={places[3]} kind="Professor" />
        <Composer key={recipient.key} person={recipient} />
      </HallLayout>
    );
  const selected = people.find((p) => p.id === query.id("faculty"));
  if (selected)
    return (
      <>
        <header className="hall-profile-header">
          <a className="hall-brand" href="/dashboard?fromHall=community">
            <AtriaLogo /> Atria
          </a>
          <Heading title={places[3]} kind="Professor" />
          <Go className="back mentor-list-back" to={{ tab: "professors" }}>
            <ArrowLeft aria-hidden="true" /> Back to professor list
          </Go>
        </header>
        <MentorDetail key={selected.key} person={selected} people={people} />
      </>
    );
  const tabs: Tab[] = [
    { id: "professors", label: "Professors" },
    { id: "saved", label: "Saved" },
  ];
  if (live.role === "Student") tabs.push({ id: "messages", label: "Messages" });

  const folders = [
    {
      id: "review",
      label: "Sent to Atria",
      Icon: Send,
      count: reviews.filter(
        (r) =>
          !r.sent &&
          !decisions.some((d) => d.draftId === r.draftId && d.reason),
      ).length,
    },
    {
      id: "outbox",
      label: "Outbox",
      Icon: Inbox,
      count: live.drafts.filter(
        (draft) => !reviews.some((r) => r.draftId === draft.id),
      ).length,
    },
    { id: "history", label: "History", Icon: History },
  ];
  const requestedTab = query.get("tab");
  const previousFolder = folders.find(
    (folder) => folder.id === requestedTab,
  )?.id;
  const requestedFolder = previousFolder ?? query.get("folder");
  const folder =
    folders.find((folder) => folder.id === requestedFolder)?.id ?? "outbox";
  const tab =
    live.role === "Student" && previousFolder
      ? "messages"
      : (tabs.find((t) => t.id === requestedTab)?.id ?? "professors");
  const navigation = <Tabs tabs={tabs} current={tab} />;
  return (
    <HallLayout center={3}>
      <Heading title={places[3]} kind="Professor" />
      {tab === "messages" ? (
        <>
          <div className="mentorship-tabs">{navigation}</div>
          <div className="outreach-messages">
            <nav className="mail-folders" aria-label="Message folders">
              {folders.map(({ id, label, Icon, count }) => (
                <Go
                  key={id}
                  to={{ tab: "messages", folder: id }}
                  aria-current={folder === id ? "page" : undefined}
                >
                  <Icon size={17} aria-hidden />
                  {label}
                  {count ? ` (${count})` : ""}
                </Go>
              ))}
            </nav>
            <Mailbox key={folder} folder={folder} people={people} />
          </div>
        </>
      ) : (
        <Faculty
          key={tab}
          tabs={navigation}
          people={tab === "saved" ? people.filter((p) => p.saved) : people}
          saved={tab === "saved"}
        />
      )}
    </HallLayout>
  );
}

function Faculty({
  tabs,
  people: all,
  saved,
}: {
  tabs: ReactNode;
  people: Person[];
  saved: boolean;
}) {
  const [limit, setLimit] = useState(24);
  const { people, tools, chips } = usePeople(
    all,
    "Professor, topic, university",
  );
  return (
    <div className="mentorship-directory">
      <div className="mentorship-tabs">{tabs}</div>
      <div className="tools flex">{tools}</div>
      {chips}
      <div className="people">
        {people.slice(0, limit).map((p) => (
          <MentorCard person={p} key={p.key} />
        ))}
      </div>
      {people.length > limit && (
        <button onClick={() => setLimit(limit + 24)}>
          Show more ({people.length - limit} remaining)
        </button>
      )}
      {!people.length && (
        <p className="blank">
          {all.length
            ? "No results here. Clear your search and filters to see everyone."
            : saved
              ? "Nobody saved yet. Tap the bookmark on a professor to keep them here."
              : "No professors are listed yet."}
        </p>
      )}
    </div>
  );
}
