/** Add mentors or professors from a spreadsheet, then send each mentor their invite link. */
import { useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { reducers, tables } from "../module_bindings";
import { useAction } from "../lib/action";
import {
  MENTOR_COLUMNS,
  parseRecords,
  PROFESSOR_COLUMNS,
  toMentor,
  toProfessor,
} from "../lib/csv";
import { useMember } from "../lib/live";
import { places } from "../places";
import { Problem } from "../ui/Problem";

const lists = {
  mentors: {
    label: "Mentors",
    columns: MENTOR_COLUMNS,
    note: "Each mentor gets an invite link below. They stay hidden from students until they use it and finish their profile.",
  },
  professors: {
    label: "Professors",
    columns: PROFESSOR_COLUMNS,
    note: `Professors show up in ${places[3]} right away. They don't get accounts.`,
  },
};

export function Imports() {
  const importMentors = useReducer(reducers.adminImportMentors);
  const importProfessors = useReducer(reducers.adminImportProfessors);
  const { busy, error, setError, run } = useAction();
  const [kind, setKind] = useState<keyof typeof lists>("mentors");
  const [text, setText] = useState("");
  const [done, setDone] = useState("");
  const list = lists[kind];
  const records = text.trim() ? parseRecords(text) : [];
  // "1 mentor" or "12 mentors"
  const amount = `${records.length || ""} ${records.length === 1 ? kind.slice(0, -1) : kind}`;
  return (
    <div className="split">
      <form
        className="pane"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () =>
              kind === "mentors"
                ? importMentors({ rows: records.map(toMentor) })
                : importProfessors({ rows: records.map(toProfessor) }),
            () => {
              setDone(`Added ${amount}.`);
              setText("");
            },
          );
        }}
      >
        <h2>Add a list</h2>
        <label>
          Who is on it?
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as keyof typeof lists);
              setDone("");
              setError("");
            }}
          >
            {Object.entries(lists).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <small>{list.note}</small>
        <label>
          Choose a CSV file
          <input
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setText(await file.text());
              setDone("");
            }}
          />
        </label>
        <label>
          Or paste rows from a spreadsheet
          <textarea
            rows={8}
            value={text}
            placeholder={list.columns}
            onChange={(e) => {
              setText(e.target.value);
              setDone("");
            }}
          />
        </label>
        <small>
          The first row must name the columns: {list.columns}. Put ; between
          several interests or skills.
        </small>
        {records.length > 0 && (
          <div
            className="tableWrap"
            role="region"
            aria-label="Rows in your file"
            tabIndex={0}
          >
            <table>
              <caption>
                {records.length} {records.length === 1 ? "row" : "rows"} found
              </caption>
              <tbody>
                {records.slice(0, 5).map((r, i) => (
                  <tr key={i}>
                    <td>{r.name || "No name"}</td>
                    <td>{r.email || "No email"}</td>
                    <td>{r.field || "No field"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Problem text={error} />
        {done && <p role="status">{done}</p>}
        <button className="dark" disabled={busy || !records.length}>
          {busy ? "Adding…" : `Add ${amount}`}
        </button>
      </form>
      <Invites />
    </div>
  );
}

function Invites() {
  const live = useMember();
  const [invites] = useTable(tables.adminInvites);
  const [users] = useTable(tables.adminUsers);
  const [copied, setCopied] = useState("");
  const rows = invites.map((invite) => ({
    code: invite.code,
    name: live.nameOf(invite.userId),
    email: users.find((u) => u.id === invite.userId)?.email ?? "",
    link: location.origin + "/invite#" + invite.code,
  }));
  async function copy(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(id);
  }
  return (
    <div className="pane">
      <h2>Unused invites ({rows.length})</h2>
      <p>
        Send each mentor their own link. It lets them set a password, and it
        works once.
      </p>
      {rows.length > 1 && (
        <button
          onClick={() =>
            void copy(
              "all",
              rows.map((r) => [r.name, r.email, r.link].join("\t")).join("\n"),
            )
          }
        >
          {copied === "all"
            ? "Copied. Paste into a spreadsheet"
            : "Copy all links"}
        </button>
      )}
      {rows.map((r) => (
        <div className="stat flex" key={r.code}>
          <div>
            <b>{r.name}</b>
            <small>{r.email}</small>
          </div>
          <button onClick={() => void copy(r.code, r.link)}>
            {copied === r.code ? "Copied" : "Copy link"}
          </button>
        </div>
      ))}
    </div>
  );
}
