/** Community Commons: discussions, plus professors to write to about research. */
import { Mail } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMember } from "../lib/live";
import { professors, type Person } from "../lib/people";
import { useQuery } from "../lib/query";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { Modal } from "../ui/Modal";
import { Composer, Outbox } from "./Composer";
import { Discussions } from "./Discussions";
import { Heading } from "./Heading";
import { Save } from "./Save";
import { Tabs, usePeople, type Tab } from "./Tools";

export function Community() {
  const live = useMember();
  const query = useQuery();
  const people = professors(live);
  const tabs: Tab[] = [
    { id: "discussions", label: "Discussions" },
    { id: "professors", label: "Professors" },
    { id: "saved", label: "Saved" },
    ...(live.role === "Student"
      ? [{ id: "outbox", label: "Outbox", count: live.drafts.length }]
      : []),
  ];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? "discussions";
  return (
    <>
      <Heading
        title={places[3]}
        kind={tab === "discussions" ? "Mentor" : "Professor"}
      />
      {tab === "discussions" ? (
        <Discussions tabs={<Tabs tabs={tabs} current={tab} />} />
      ) : tab === "outbox" ? (
        <>
          <div className="tools flex">
            <Tabs tabs={tabs} current={tab} />
          </div>
          <Outbox people={people} />
        </>
      ) : (
        <Faculty
          key={tab}
          tabs={<Tabs tabs={tabs} current={tab} />}
          people={tab === "saved" ? people.filter((p) => p.saved) : people}
          saved={tab === "saved"}
        />
      )}
    </>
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
  const live = useMember();
  const student = live.role === "Student";
  const { people, tools, chips } = usePeople(
    all,
    "Professor, topic, university",
  );
  const [picked, pick] = useState("");
  const person = all.find((p) => p.key === picked);
  return (
    <>
      <div className="tools flex">
        {tabs}
        {tools}
      </div>
      {chips}
      {people.length > 0 && (
        <div className="research">
          {people.map((p) => (
            <div className="faculty" key={p.key}>
              <Avatar name={p.name} />
              <div>
                <h2>{p.name}</h2>
                {p.org} · {p.mode}
              </div>
              <div>
                <small>{p.field}</small>
                <b>{p.topic}</b>
                <small>{p.skills.join(" · ")}</small>
              </div>
              <div>
                {student && (
                  <>
                    <b>{p.total}% match</b>
                    <div className="gauge">
                      <div style={{ width: p.total + "%" }} />
                    </div>
                  </>
                )}
              </div>
              <Save person={p} />
              <button className="dark" onClick={() => pick(p.key)}>
                {student ? "Reach out" : "View"} {student && <Mail />}
              </button>
            </div>
          ))}
        </div>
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
      {person && (
        <Modal close={() => pick("")}>
          <Avatar name={person.name} />
          <h2>{person.name}</h2>
          <small>
            {person.org} · {person.mode}
          </small>
          {person.bio && <p>{person.bio}</p>}
          <b>
            {person.field} · {person.topic}
          </b>
          {student && (
            <>
              <p>
                {person.total}% overall match. {person.reason}
              </p>
              <Composer person={person} />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
