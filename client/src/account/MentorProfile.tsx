import { useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { ArrowRight } from "lucide-react";
import { reducers, tables } from "../module_bindings";
import { useMember } from "../lib/live";
import { useAction } from "../lib/action";
import { mentoringTopics } from "../lib/people";
import { addTags } from "../lib/tags";
import { Problem } from "../ui/Problem";
import { MentorPortrait } from "../centers/MentorPortrait";
import { AboutFields, MatchFields, ShareBio } from "./ProfileFields";
import { PhotoPicker, shrink } from "./PhotoPicker";
import { useProfileDraft } from "./profileDraft";
import "./mentor.css";

const stages = [
  "Your introduction",
  "Professional experience",
  "Mentoring topics",
];
type Props = { setup?: boolean; back?: () => void; done?: () => void };

export function MentorProfile(props: Props) {
  const { me } = useMember();
  const [rows, ready] = useTable(tables.mentorPortfolios);
  if (!ready) return <p role="status">Loading your experience…</p>;
  const row = rows.find((r) => r.mentorId === me.id);
  return (
    <Editor
      {...props}
      initial={{
        mentoringStyle: row?.mentoringStyle ?? "",
        workHistory: row?.workHistory ?? "",
        publications: row?.publications ?? "",
        yearsExperience: String(row?.yearsExperience ?? ""),
      }}
    />
  );
}

function Editor({
  setup,
  back,
  done,
  initial,
}: Props & {
  initial: {
    mentoringStyle: string;
    workHistory: string;
    publications: string;
    yearsExperience: string;
  };
}) {
  const { profile } = useMember();
  const form = useProfileDraft();
  const { draft, set } = form;
  const [jobs, setJobs] = useState(() =>
    initial.workHistory.split("\n").map((line) => {
      const [entry, logo = ""] = line.split(" | ");
      const [role, org = "", ...dates] = entry.split(" · ");
      return { role, org, dates: dates.join(" · "), logo };
    }),
  );
  function updateJob(index: number, changes: Partial<(typeof jobs)[number]>) {
    mark(false);
    setJobs((rows) =>
      rows.map((job, i) => (i === index ? { ...job, ...changes } : job)),
    );
  }
  const [portfolio, edit] = useState(initial);
  const [step, go] = useState(0);
  const [saved, mark] = useState(false);
  const [uploading, upload] = useState(false);
  const { busy, run, error, setError } = useAction();
  const savePortfolio = useReducer(reducers.saveMentorPortfolio);
  const finish = useReducer(reducers.finishOnboarding);
  const last = !setup || step === stages.length - 1;
  function move(index: number) {
    go(index);
    setError("");
    document.querySelector("main.login-screen")?.scrollTo(0, 0);
  }
  async function save() {
    if (last && draft.interests.length < 3)
      throw new Error("Choose at least three mentoring topics.");
    if (!setup || step === 1)
      await savePortfolio({
        ...portfolio,
        workHistory: jobs
          .filter((job) => job.role.trim())
          .map(
            (job) =>
              [job.role.trim(), job.org.trim(), job.dates.trim()]
                .join(" · ")
                .replace(/( · )+$/, "") + (job.logo ? " | " + job.logo : ""),
          )
          .join("\n"),
        publications: portfolio.publications.trim(),
        yearsExperience: Number(portfolio.yearsExperience),
      });
    if (!setup || step !== 1) await form.save();
    if (setup && last) await finish();
  }
  const [logos] = useTable(tables.mentorLogos);
  const logo = logos.find((row) => row.mentorId === profile.userId)?.image;
  const setLogo = useReducer(reducers.setMentorLogo);
  return (
    <div className="mentor-editor mentor-setup">
      <aside className="profile-proof">
        <div className="proof-body">
          <div className="proof-photo">
            <MentorPortrait photo={profile.photoUrl} name={draft.displayName} />
          </div>
          <h2>{draft.displayName || "Your name"}</h2>
          <p>{[draft.career, draft.field].filter(Boolean).join(" · ")}</p>
          <div className="proof-org">
            {logo && <img src={logo} alt="" />}
            {draft.org}
          </div>
          {draft.headline && <p>{draft.headline}</p>}
          {draft.shareBio && draft.bio && (
            <>
              <h3>About</h3>
              <p>{draft.bio}</p>
            </>
          )}
          {draft.interests.length > 0 && (
            <>
              <h3>Mentoring topics</h3>
              <div className="proof-tags">
                {draft.interests.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </>
          )}
          {jobs.some((job) => job.role) && <h3>Experience</h3>}
          {jobs.map(
            (job, i) =>
              job.role && (
                <div className="job-preview" key={i}>
                  {job.logo && <img src={job.logo} alt="" />}
                  <p>
                    {job.role}
                    <small>
                      {[job.org, job.dates].filter(Boolean).join(" · ")}
                    </small>
                  </p>
                </div>
              ),
          )}
        </div>
      </aside>
      <form
        onChange={() => mark(false)}
        onSubmit={(event) => {
          event.preventDefault();
          void run(save, () => {
            if (!last) move(step + 1);
            else if (!setup) {
              mark(true);
              done?.();
            }
          });
        }}
      >
        {setup && (
          <div>
            <small>
              Mentor profile · {step + 1} of {stages.length}
            </small>
            <progress
              value={step + 1}
              max={stages.length}
              aria-label="Mentor profile progress"
            />
            <h1>{stages[step]}</h1>
          </div>
        )}
        {(!setup || step === 0) && (
          <>
            <PhotoPicker onBusy={upload} />
            <div className="logo-upload">
              {logo && <img src={logo} alt="Company logo" />}
              <label>
                {logo ? "Change company logo" : "Add company logo (optional)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={busy || uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file)
                      void run(async () =>
                        setLogo({ image: await shrink(file, true) }),
                      );
                  }}
                />
              </label>
              {logo && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => setLogo({ image: "" }))}
                >
                  Remove logo
                </button>
              )}
            </div>
            <div className="mentor-intro">
              <AboutFields role="Mentor" form={form} />
            </div>
            <ShareBio form={form} />
          </>
        )}
        {(!setup || step === 1) && (
          <>
            {!setup && <h3>Professional experience</h3>}
            <label>
              Years of experience
              <input
                type="number"
                min="0"
                max="100"
                placeholder="5"
                value={portfolio.yearsExperience}
                onChange={(e) =>
                  edit({ ...portfolio, yearsExperience: e.target.value })
                }
              />
            </label>
            {jobs.map((job, i) => (
              <fieldset key={i} className="job-editor">
                <legend>Experience {i + 1}</legend>
                {(["role", "org", "dates"] as const).map((key) => (
                  <label key={key}>
                    {
                      {
                        role: "Role or project",
                        org: "Organization, or what you did",
                        dates: "Dates",
                      }[key]
                    }
                    <input
                      value={job[key]}
                      required={
                        key === "role" && !!(job.org || job.dates || job.logo)
                      }
                      maxLength={100}
                      pattern="[^·\|]*"
                      title="Use plain text without · or |"
                      placeholder={
                        key === "dates" ? "2022 to present" : undefined
                      }
                      onChange={(e) => updateJob(i, { [key]: e.target.value })}
                    />
                  </label>
                ))}
                <div className="logo-upload">
                  {job.logo && <img src={job.logo} alt="Experience logo" />}
                  <label>
                    {job.logo ? "Change logo" : "Upload logo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy || uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file)
                          void run(async () =>
                            updateJob(i, { logo: await shrink(file, true) }),
                          );
                      }}
                    />
                  </label>
                  {job.logo && (
                    <button
                      type="button"
                      onClick={() => updateJob(i, { logo: "" })}
                    >
                      Remove logo
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      mark(false);
                      setJobs(jobs.filter((_, n) => n !== i));
                    }}
                  >
                    Remove entry
                  </button>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              disabled={busy || jobs.length >= 12}
              onClick={() =>
                setJobs([...jobs, { role: "", org: "", dates: "", logo: "" }])
              }
            >
              + Add experience
            </button>
            <label>
              Publications URL
              <input
                type="url"
                data-moderate
                pattern="https://.+"
                maxLength={500}
                placeholder="https://"
                value={portfolio.publications}
                onChange={(e) =>
                  edit({ ...portfolio, publications: e.target.value })
                }
              />
            </label>
            <label>
              How you mentor
              <textarea
                rows={3}
                maxLength={500}
                placeholder="Portfolio critiques, mock interviews, weekly check-ins"
                value={portfolio.mentoringStyle}
                onChange={(e) =>
                  edit({ ...portfolio, mentoringStyle: e.target.value })
                }
              />
            </label>
          </>
        )}
        {last && (
          <>
            <p>Choose at least three areas where you can help students.</p>
            <div className="mentor-suggestions">
              {[
                ...mentoringTopics,
                "Job interviews",
                "Project feedback",
                "Internships",
              ].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={draft.interests.includes(topic)}
                  onClick={() => {
                    mark(false);
                    set({
                      interests: draft.interests.includes(topic)
                        ? draft.interests.filter((t) => t !== topic)
                        : addTags(draft.interests, [topic]),
                    });
                  }}
                >
                  {topic}
                </button>
              ))}
            </div>
            <MatchFields form={form} role="Mentor" />
          </>
        )}
        <Problem text={error} />
        {saved && <small role="status">Saved.</small>}
        <div className="mentor-actions">
          {setup && (step > 0 || back) && (
            <button
              disabled={busy || uploading}
              type="button"
              onClick={() => (step ? move(step - 1) : back?.())}
            >
              Back
            </button>
          )}
          <button className="primary dark" disabled={busy || uploading}>
            {busy || uploading
              ? "Saving…"
              : !setup
                ? "Save changes"
                : last
                  ? "Finish mentor profile"
                  : "Continue"}
            {setup && <ArrowRight size={17} />}
          </button>
        </div>
      </form>
    </div>
  );
}
