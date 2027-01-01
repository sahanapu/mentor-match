/** Pages anyone can read: about MentorshipMatch, works cited, and "not found". */
import { useEffect, type ReactNode } from "react";
import source from "../../../docs/WORKS-CITED.md?raw";
import { citations, italics } from "../lib/citations";
import { contactEmail, credits } from "../lib/credits";
import { places } from "../places";
import { Frame } from "../ui/Frame";

export function Page({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = title + " · MentorshipMatch";
  }, [title]);
  return (
    <Frame back="Go to MentorshipMatch">
      <div className="reading">
        <div className="heading">
          <h1>{title}</h1>
        </div>
        <div className="stack">{children}</div>
      </div>
    </Frame>
  );
}

export function About() {
  return (
    <Page title="About MentorshipMatch">
      <section className="pane">
        <h2>What it is</h2>
        <p>
          MentorshipMatch helps students find a mentor who fits what they're
          working on. Each building on the campus does one job.
        </p>
        <p>
          <b>{places[0]}</b> ranks mentors by how much their skills, interests
          and job have in common with your profile, and lists what you share.
        </p>
        <p>
          <b>{places[1]}</b> has challenges and externships. Mentors can give
          the best entries a mentorship spot.
        </p>
        <p>
          <b>{places[2]}</b> is for booking sessions, video calls, messages and
          group discussions.
        </p>
        <p>
          <b>{places[3]}</b> lists professors, and helps you write to one about
          research.
        </p>
      </section>
      <section className="pane">
        <h2>Staying safe</h2>
        <p>
          Keep messages and meetings on MentorshipMatch. Don't share your
          address, phone number or passwords.
        </p>
        <p>
          If something feels wrong, choose Report on the message, review or
          profile. An admin will look at it. You can leave a call at any time.
        </p>
      </section>
      {contactEmail && (
        <section className="pane">
          <h2>Contact</h2>
          <p>
            Email{" "}
            <a className="textLink" href={"mailto:" + contactEmail}>
              {contactEmail}
            </a>{" "}
            for help with your account.
          </p>
        </section>
      )}
      <section className="pane">
        <h2>Who made it</h2>
        <p>
          Built for the Business Professionals of America Virtual Web
          Application Team event.
        </p>
        <dl className="facts">
          {Object.entries(credits).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "Missing"}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  );
}

export function WorksCited() {
  return (
    <Page title="Works cited">
      {citations(source).map((section) => (
        <section className="pane" key={section.title}>
          <h2>{section.title}</h2>
          {section.entries.map((entry, i) => (
            <p className="citation" key={i}>
              {italics(entry).map((part, n) =>
                part.italic ? <cite key={n}>{part.text}</cite> : part.text,
              )}
            </p>
          ))}
        </section>
      ))}
    </Page>
  );
}

export function NotFound() {
  return (
    <Page title="Page not found">
      <section className="pane">
        <p>There's nothing at this address.</p>
        <a className="dark" href="/dashboard">
          Go to the campus
        </a>
      </section>
    </Page>
  );
}
