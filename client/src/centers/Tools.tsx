/** The row above a list: tabs, search, filters and sorting. */
import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { go } from "../lib/query";
import {
  facets,
  fits,
  metrics,
  search,
  sorted,
  type Filters,
  type Person,
} from "../lib/people";
import { Modal } from "../ui/Modal";

export type Tab = { id: string; label: string; count?: number };

export function Tabs({ tabs, current }: { tabs: Tab[]; current: string }) {
  return (
    <div className="tabs flex">
      {tabs.map(({ id, label, count }, i) => (
        <button
          key={id}
          aria-pressed={current === id}
          className={current === id ? "on" : ""}
          onClick={() => go({ tab: i ? id : undefined })}
        >
          {label}
          {count ? ` (${count})` : ""}
        </button>
      ))}
    </div>
  );
}

export function Find({
  placeholder,
  value,
  change,
}: {
  placeholder: string;
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label className="find">
      <Search />
      <input
        aria-label="Search"
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}

/** Search, filter and sort a list of people. */
export function usePeople(all: Person[], placeholder: string) {
  const [text, setText] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [sort, setSort] = useState("Best match");
  const [open, setOpen] = useState(false);
  const found = search(all, text);
  const people = sorted(
    found.filter((p) => fits(facets(p), filters)),
    sort,
  );
  const active = Object.values(filters).flat();
  const rated = all.some((p) => p.kind === "Mentor");
  const tools = (
    <>
      <Find placeholder={placeholder} value={text} change={setText} />
      <button onClick={() => setOpen(true)}>
        <SlidersHorizontal />
        Filters {active.length || ""}
      </button>
      <select
        aria-label="Sort"
        value={sort}
        onChange={(e) => setSort(e.target.value)}
      >
        {["Best match", ...metrics, "Name", ...(rated ? ["Rating"] : [])].map(
          (name) => (
            <option key={name}>{name}</option>
          ),
        )}
      </select>
      {open && (
        <Modal close={() => setOpen(false)}>
          <FiltersPanel
            all={all.map(facets)}
            candidates={found.map(facets)}
            value={filters}
            apply={(value) => {
              setFilters(value);
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </>
  );
  const chips = active.length > 0 && (
    <div className="flex chips">
      {active.join(" · ")}
      <button onClick={() => setFilters({})}>
        Clear all <X />
      </button>
    </div>
  );
  return { people, tools, chips };
}

function FiltersPanel({
  all,
  candidates,
  value,
  apply,
}: {
  all: Filters[];
  candidates: Filters[];
  value: Filters;
  apply: (value: Filters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const count = candidates.filter((options) => fits(options, draft)).length;
  return (
    <>
      <h2>Filters</h2>
      <div className="filterBody">
        {Object.keys(all[0] ?? {}).map((group, i) => (
          <details key={group} open={i < 2 || !!draft[group]?.length}>
            <summary>
              {group} {draft[group]?.length || ""}
            </summary>
            <div className="choices">
              {[...new Set(all.flatMap((options) => options[group]))]
                .filter(Boolean)
                .map((option) => {
                  const list = draft[group] ?? [];
                  const active = list.includes(option);
                  return (
                    <button
                      aria-pressed={active}
                      className={active ? "dark" : ""}
                      key={option}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          [group]: active
                            ? list.filter((other) => other !== option)
                            : [...list, option],
                        })
                      }
                    >
                      {option}
                    </button>
                  );
                })}
            </div>
          </details>
        ))}
      </div>
      <div className="sticky flex">
        <button onClick={() => setDraft({})}>Reset</button>
        <button className="dark" onClick={() => apply(draft)}>
          Show {count} {count === 1 ? "result" : "results"}
        </button>
      </div>
    </>
  );
}
