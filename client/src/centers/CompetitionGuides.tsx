import type { Competition } from "../module_bindings/types";
import { useMember, type Live } from "../lib/live";
import { isSample } from "../lib/people";
import { Avatar } from "../ui/Avatar";
import { PersonLink } from "../ui/PersonLink";
import { briefs } from "./briefs";
import { PrizeList } from "./CompetitionPrizes";

/** Longer briefs for the sample challenges. The rest of each challenge is a row on the server. */
export const guides = {
  "demo-1": {
    title: "Accessible Checkout Challenge",
    team: 3,
    judges: [1, 11, 8],
    session: "Checkout accessibility audit",
    awards: [
      "Pair with Nina for an hour to fix a keyboard trap and retest the payment flow.",
      "Join a 30-minute screen reader walkthrough with a UX researcher.",
      "Attend a live clinic on form errors and focus management.",
    ],
    extra: "Keyboard walkthrough video",

    intro: [
      "You’ve filled out a long delivery form. You press Enter, the page jumps to the top, and nothing happens. Somewhere below the fold, a red border has appeared around a field. How would you find it if you couldn’t see the screen?",
      "Build a checkout for a small grocery store. Give the shopper a basket with two items and a choice between pickup and delivery. Halfway through, let them change their mind. Watch what happens to their address, their total and the position of the keyboard cursor.",
    ],
    build:
      "Take a shopper from the basket to a receipt. Simulate one declined payment and let them fix it without retyping everything. Use fictional customer details and a mock payment button. Don’t collect card numbers.",
    steps: [
      "Sketch the shortest route through checkout. Mark where focus should land after each action.",
      "Unplug the mouse and try switching fulfillment methods. Repeat with a screen reader.",
      "Record a single run that includes the decline, correction and receipt. Keep the screen reader audio in the recording.",
    ],
    checks: [
      "Can a shopper finish, back up and correct an error using the keyboard alone?",
      "Does the reader announce changes to the total and describe the field that needs attention?",
      "After a decline, can the shopper tell what went wrong and keep the information they already entered?",
    ],
  },
  "demo-2": {
    title: "Community Brand Brief",
    team: 2,
    judges: [2, 17, 19],
    session: "In-person studio critique",
    awards: [
      "Meet Owen at a design studio for a 90-minute review of your printed identity system.",
      "Bring two portfolio pieces to a private art direction call.",
      "Join a typography lecture with a live library signage critique.",
    ],
    extra: "Library card and street sign mockups",

    intro: [
      "A neighborhood library is moving into a former corner store. The windows face a busy bus stop. The branch has a black and white copier, a narrow strip above the door for a sign and a volunteer who makes the weekly flyers.",
      "Give this fictional branch a name and an identity that fits the block. Decide who passes that window every day. A parent with a stroller and a commuter on the far side of the street will see your work at very different speeds.",
    ],
    build:
      "Design a wordmark, a small symbol and a type system. Show a library card at actual size and the street sign from across the road. Include a one-color version that survives a trip through the copier.",
    steps: [
      "Write a short portrait of the neighborhood and pick one local detail worth drawing.",
      "Print the mark at card size. Check which shapes disappear.",
      "Give the volunteer a page of instructions for making next week’s flyer.",
    ],
    checks: [
      "Which details could only belong to this neighborhood?",
      "Can another designer reproduce the identity using the guide?",
      "Can a reader recognize the branch at a distance and read the small print up close?",
    ],
  },
  "demo-3": {
    title: "Data Story Challenge",
    team: 3,
    judges: [3, 10, 13],
    session: "Data storytelling mentorship",
    awards: [
      "Work with Asha over two sessions to turn your charts into a publishable visual essay.",
      "Discuss your dataset with an economics professor during a private video call.",
      "Join an editorial workshop on writing chart captions.",
    ],
    extra: "Source data and analysis notebook",

    intro: [
      "A bus arrived late four times this week. Is service getting worse, or did you happen to catch the same troublesome route? Start with a question that someone in your community could reasonably ask.",
      "Use one public dataset to tell a story in three charts. Your reader has a minute before the next bus comes. Give them a reason to pause, a fair comparison and one detail they might have missed in the headline. Pick another topic if you like. The question should be just as specific.",
    ],
    build:
      "Publish a single page or slide sequence. Give each chart a sentence that says what you found. Label the units, dates and source. Include text alternatives and enough of your calculations for a reader to check one number.",
    steps: [
      "Save the original dataset and record when you downloaded it.",
      "Check the denominator and missing values before sketching the charts.",
      "Ask someone to read the charts without your narration. Revise the first point they misread.",
    ],
    checks: [
      "Can another person reproduce the headline figure from the source?",
      "Does each chart resolve a question raised by the last one?",
      "Can a reader follow the argument without relying on color or hover text?",
    ],
  },
  "demo-4": {
    title: "Watershed Mapping Challenge",
    team: 4,
    judges: [4, 17, 3],
    session: "Field mapping session",
    awards: [
      "Walk a watershed with Luca and compare your map with the terrain. A remote map review is also available.",
      "Book a 45-minute GIS consultation to refine your sampling sites.",
      "Join a guest lecture on urban runoff and stream monitoring.",
    ],
    extra: "Map layers and sampling plan",

    intro: [
      "After a storm, water runs off a school parking lot into a ditch. Where does it go next? Follow the water until it reaches a named stream, lake or wetland. A few blocks can give you enough material for this challenge.",
      "Your audience is a volunteer group deciding where to spend its first afternoon of monitoring. They have time for two stops. Give them a map they can read in the field and a reason to choose those two locations.",
    ],
    build:
      "Draw the drainage boundary and flow direction. Mark an upstream comparison point and a downstream observation point. Distinguish mapped infrastructure from paths you inferred. This is a desk study. No site visits or sample collection are required.",
    steps: [
      "Find a public elevation layer and a local drainage or stream map.",
      "Trace one possible route and flag gaps in the source data.",
      "Choose a measurement and explain how rain might affect the comparison.",
    ],
    checks: [
      "Can a volunteer trace the route and identify uncertain segments?",
      "Do the two locations help answer the same question?",
      "Could another group repeat the plan with the stated equipment, units and timing?",
    ],
  },
  "demo-5": {
    title: "Assistive Robotics Sprint",
    team: 4,
    judges: [5, 15, 11],
    session: "Robotics lab visit",
    awards: [
      "Spend an afternoon with Elena testing your mechanism in a prototyping lab, or join by video.",
      "Review the CAD model with a mechanical engineer in a 45-minute call.",
      "Attend a live demonstration of low-cost motion testing.",
    ],
    extra: "Parts list and test log",

    intro: [
      "Opening a jar takes two hands for a reason. One turns the lid while the other keeps the jar still. Choose a similarly small part of an everyday task and design a device that takes over one motion.",
      "Start with the person who would use it. Where do they keep it? How do they set it up and put it away? A device that works beautifully once someone else has assembled it still leaves an interesting problem for you to solve.",
    ],
    build:
      "Make a working model or a motion simulation. Show the starting position, a complete cycle and a way to stop or reset the device. A cardboard linkage is welcome. If you use CAD, include a view that shows what moves.",
    steps: [
      "Define a test you can repeat with a household object or digital model.",
      "Run the same task twice with one change to the design.",
      "Document the first failure and show what changed in the next version.",
    ],
    checks: [
      "How much of the original task can the intended user now complete independently?",
      "Does the model show how force or movement reaches the object?",
      "Do comparable trials support the improvement you claim?",
    ],
  },
  "demo-6": {
    title: "Policy Memo Challenge",
    team: 2,
    judges: [6, 10, 13],
    session: "Policy mentorship",
    awards: [
      "Meet Miles twice to revise the memo, then rehearse a five-minute briefing.",
      "Bring your cost estimate to office hours with a public policy professor.",
      "Join a seminar on presenting evidence to local officials.",
    ],
    extra: "Annotated sources and cost estimate",

    intro: [
      "The last bus leaves campus before evening classes end. A student council member can put one proposal on the agenda for Friday. What should they ask the transit board to approve?",
      "Use this scenario or choose a decision facing your own community. Write for the person with the authority to act. They’ll read the memo between meetings and may have to defend your recommendation to someone who disagrees.",
    ],
    build:
      "Fit the request, supporting evidence and likely cost on one page. Compare your proposal with the current arrangement. Name the group most likely to object and give their strongest argument a fair hearing. Put citations in a separate source sheet.",
    steps: [
      "Check which office controls the decision and address the memo to it.",
      "Find two sources and mark the exact figures you rely on.",
      "Read the opening aloud. Could the recipient put your request to a vote as written?",
    ],
    checks: [
      "Do the cited sources support the central claim at the relevant local scale?",
      "Does the plan identify who pays, who acts and when the first decision happens?",
      "Can a reader state the request and its main drawback after one reading?",
    ],
  },
  "demo-7": {
    title: "One-Level Game Jam",
    team: 4,
    judges: [7, 1, 11],
    session: "Guided playtest",
    awards: [
      "Run a private playtest with Sofia, revise the level, then return for a second review.",
      "Meet a game designer for a 30-minute level pacing critique.",
      "Attend a live class on teaching mechanics through level design.",
    ],
    extra: "Unedited first playthrough video",

    intro: [
      "The player steps onto a tile and gravity flips. A second tile hangs just out of reach. What can you put between those two moments that teaches the player how to get there?",
      "Build a short level around one rule. Your rule might involve sound, shadows or a door that only opens when the player walks away. Give players a chance to discover it somewhere forgiving before you ask them to take a risk.",
    ],
    build:
      "Create a browser-playable level with a restart button and a clear ending. Allow about three minutes for a first run. You can list controls on the start screen. Once play begins, teach through the layout and the way the world responds.",
    steps: [
      "Make a room where a curious player can stumble on the rule.",
      "Design a second encounter that asks them to use it deliberately.",
      "Watch a first-time player without coaching. With their permission, capture gameplay only and revise one confusing moment.",
    ],
    checks: [
      "Can a new player discover the rule without a written explanation?",
      "Does the final encounter add a meaningful twist without a sudden difficulty spike?",
      "Can you point to a specific change prompted by the playtest?",
    ],
  },
};
export type GuideKey = keyof typeof guides;

/** The longer brief for a competition, when it is one of the sample challenges. */
export function guideFor(contest: Competition, live: Live) {
  if (!isSample(live.profileOf(contest.hostId))) return undefined;
  const keys = Object.keys(guides) as GuideKey[];
  const key = keys.find((k) => guides[k].title === contest.title);
  return (
    key && {
      ...guides[key],
      cover: "/challenges/" + key + ".svg",
      brief: { ...briefs[key], extra: guides[key].extra },
    }
  );
}

export function Guide({
  guide: g,
  contest,
}: {
  guide: NonNullable<ReturnType<typeof guideFor>>;
  contest: Competition;
}) {
  const live = useMember();
  const judges = [
    contest.hostId,
    ...live.judges
      .filter((j) => j.competitionId === contest.id)
      .map((j) => j.judgeId),
  ];
  return (
    <div className="guide">
      <h2 id="overview">Overview</h2>
      {g.intro.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <h2>What to build</h2>
      <p>{g.build}</p>
      <h2>Getting started</h2>
      <ol>
        {g.steps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <h2 id="requirements">What to submit</h2>
      <ul>
        <li>{g.brief.deliverable} (HTTPS link)</li>
        <li>{g.extra} (HTTPS link)</li>
        <li>Project title, short summary and answers to these questions</li>
      </ul>
      <blockquote>
        {g.brief.questions.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </blockquote>
      <details>
        <summary>Eligibility and rules</summary>
        <p>
          Open to students working alone or in teams of up to {g.team}. One
          person submits for the team. Credit contributors and identify any work
          you reused. Only share material you have permission to publish.
        </p>
        <p>
          Use links that open without signing in. Review your entry before
          submitting. Each team gets one final entry.
        </p>
      </details>
      <h2 id="awards">Mentorship awards</h2>
      <p>Sample experiences from a fictional host. No meetings are booked.</p>
      <PrizeList prizes={g.awards} />
      <h2 id="judges">Judges</h2>
      <div className="jury">
        {judges.map((id) => (
          <PersonLink key={String(id)} id={id}>
            <Avatar
              name={live.nameOf(id)}
              photo={live.profileOf(id)?.photoUrl}
            />
            <div>
              {live.nameOf(id)}
              <small>{live.profileOf(id)?.field}</small>
            </div>
          </PersonLink>
        ))}
      </div>
      <h2>Judging criteria</h2>
      {g.brief.criteria.map((c, i) => (
        <div key={c}>
          <div className="rubric">
            <b>{c}</b>
            <strong>{g.brief.weights?.[i]}%</strong>
          </div>
          <p>{g.checks[i]}</p>
        </div>
      ))}
    </div>
  );
}
