/**
 * What MentorshipMatch stores, who sees it and how to delete it. Google sign-in needs this page too.
 * Every line describes what the code does today. Change it when a table, a view or an outside
 * service changes.
 */
import { canDraftNotes } from "../lib/draft";
import { contactEmail } from "../lib/credits";
import { Page } from "./Info";

export function Privacy() {
  return (
    <Page title="Privacy">
      <section className="pane">
        <p>Last updated December 31, 2026.</p>
        <p>
          MentorshipMatch has no ads and no tracking tools, and it doesn't sell
          your information.
        </p>
      </section>
      <section className="pane">
        <h2>What we store</h2>
        <p>
          <b>Your account.</b> Your email, your role and the day you joined. We
          store a scrambled form of your password that we can't read back. If
          you use Google or Apple, we store your name, your email and the id
          they give us for you. We never see that password.
        </p>
        <p>
          <b>Your profile.</b> What you type into it, your photo, and the text
          and file name of a résumé you add. The résumé file itself stays on
          your device. Mentors can also add their work history, publications,
          logos and weekly hours.
        </p>
        <p>
          <b>What you do on MentorshipMatch.</b> Mentorship requests, messages,
          meetings and their notes, reviews, competition entries, applications,
          forum posts, letters to professors, people you save, and reports you
          send.
        </p>
        <p>
          <b>Calls.</b> MentorshipMatch doesn't record sound or video. Text you
          type in a call is saved with your other messages.
        </p>
      </section>
      <section className="pane">
        <h2>Who can see it</h2>
        <p>
          <b>Members who are logged in</b> can see your profile, forum posts and
          public reviews. You can make your bio and goals private. Goals start
          private. A mentor you ask can still read both.
        </p>
        <p>
          <b>Anyone</b> could look up interests, skills, badges, mentors' open
          times, competitions and externships. These are stored under an account
          number, not a name.
        </p>
        <p>
          <b>The other person</b> sees your messages, meeting notes and
          requests. When a company accepts your application, you see each
          other's email. A professor who gets your letter sees your email
          address too, so they can answer you.
        </p>
        <p>
          <b>Only you</b> can open your résumé text, unless you ask a mentor to
          review it. That mentor gets a copy, and it's erased when they answer
          or you take the request back. MentorshipMatch also compares your
          résumé with mentors and professors to suggest matches.
        </p>
        <p>
          <b>Admins</b> can see emails, a copy of anything that is reported, and
          letters you send to MentorshipMatch for review. The people who run the
          database can reach everything in it.
        </p>
      </section>
      <section className="pane">
        <h2>Other services we use</h2>
        <p>
          <b>SpacetimeDB</b> stores the data, and <b>Vercel</b> runs the site.
        </p>
        {canDraftNotes && (
          <p>
            <b>Anthropic</b> writes a first draft of a request, only when you
            press "Draft it with AI". It gets the mentor's name, field and
            interests, and your interests, goals and what you wrote about your
            project. We don't add your name or email.
          </p>
        )}
        <p>
          <b>Google</b> helps two browsers find each other for a call, so it
          sees your internet address. The person you call may see it too. If a
          direct call can't connect, you can open a backup room run by{" "}
          <b>Daily</b> or <b>Jitsi</b>.
        </p>
        <p>
          <b>Resend</b> delivers our emails and the letters we send for you.
        </p>
      </section>
      <section className="pane">
        <h2>In your browser</h2>
        <p>
          Your browser keeps you logged in and remembers the "less motion"
          setting. It remembers your email only if you ask it to. Clearing this
          site's data removes all of it. Everything else, such as messages,
          project drafts and what you have read, is saved with your account.
        </p>
      </section>
      <section className="pane">
        <h2>Deleting your information</h2>
        <p>
          Open Settings and choose "Delete my account". Mentors find it under My
          profile, Account settings. It deletes your account, profile, messages,
          meetings, reviews, posts, entries and applications right away, for the
          other person too. It can't be undone.
        </p>
        <p>
          Reports and the list of admin actions stay, so admins can still see
          what happened. We can't take back emails that were already sent.
        </p>
      </section>
      {contactEmail && (
        <section className="pane">
          <h2>Questions</h2>
          <p>
            Email{" "}
            <a className="textLink" href={"mailto:" + contactEmail}>
              {contactEmail}
            </a>
            .
          </p>
        </section>
      )}
    </Page>
  );
}
