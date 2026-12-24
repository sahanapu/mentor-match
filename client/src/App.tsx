import { useState, type FormEvent, type ReactNode } from 'react';
import { useSpacetimeDB } from 'spacetimedb/react';
import { mentors, opportunities } from './fixtures/preview';
import './styles/app.css';

const navigation = [
  ['Dashboard', '/dashboard'],
  ['Mentors', '/mentors'],
  ['Messages', '/chat/1'],
  ['Competitions', '/competitions'],
  ['Externships', '/externships'],
  ['Tracks', '/tracks'],
  ['Settings', '/settings'],
  ['Admin', '/admin'],
];
const path = window.location.pathname.replace(/\/$/, '') || '/';
const section = path.split('/')[1];
const id = path.split('/')[2];

function Button({
  children,
  href,
  secondary = false,
  type = 'button',
  onClick,
}: {
  children: ReactNode;
  href?: string;
  secondary?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
}) {
  const className = `button${secondary ? ' secondary' : ''}`;
  return href ? (
    <a className={className} href={href}>
      {children}
    </a>
  ) : (
    <button className={className} type={type} onClick={onClick}>
      {children}
    </button>
  );
}
function Field({
  label,
  type = 'text',
  placeholder,
  value,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  value?: string;
}) {
  return (
    <label className="field">
      {label}
      <input
        type={type}
        placeholder={placeholder}
        defaultValue={value}
        required
      />
    </label>
  );
}
function Textarea({
  label,
  placeholder,
}: {
  label: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      {label}
      <textarea rows={4} placeholder={placeholder} required />
    </label>
  );
}
function Select({ label, options }: { label: string; options: string[] }) {
  return (
    <label className="field">
      {label}
      <select>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
function Page({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="page-heading">
        <h1>{title}</h1>
        {action}
      </div>
      {children}
    </>
  );
}
function PreviewForm({
  children,
  action,
}: {
  children: ReactNode;
  action: string;
}) {
  const [notice, setNotice] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    setNotice(true);
  }
  return (
    <form className="form" onSubmit={submit}>
      {children}
      <Button type="submit">{action}</Button>
      {notice && (
        <p role="status" className="muted">
          Preview only. Changes are not saved to the server.
        </p>
      )}
    </form>
  );
}
function Avatar({ initials }: { initials: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials}
    </span>
  );
}
function MentorList() {
  const [query, setQuery] = useState('');
  const [field, setField] = useState('All fields');
  const matches = mentors.filter(
    (mentor) =>
      `${mentor.name} ${mentor.field} ${mentor.reason}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (field === 'All fields' || mentor.field === field),
  );
  return (
    <Page title="Find a mentor">
      <div className="filters">
        <input
          aria-label="Search mentors"
          placeholder="Search mentors"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Field"
          value={field}
          onChange={(event) => setField(event.target.value)}
        >
          <option>All fields</option>
          {mentors.map((mentor) => (
            <option key={mentor.id}>{mentor.field}</option>
          ))}
        </select>
      </div>
      <h2>Recommended mentors</h2>
      <div className="stack">
        {matches.map((mentor) => (
          <article className="panel mentor" key={mentor.id}>
            <Avatar initials={mentor.initials} />
            <div className="grow">
              <h3>{mentor.name}</h3>
              <p>{mentor.field}</p>
              <p className="muted">{mentor.reason}</p>
            </div>
            <div className="mentor-actions">
              <span>★ {mentor.rating}</span>
              <Button href={`/u/${mentor.id}`} secondary>
                View profile
              </Button>
            </div>
          </article>
        ))}
        {!matches.length && (
          <Panel title="No mentors found">
            <Button
              secondary
              onClick={() => {
                setQuery('');
                setField('All fields');
              }}
            >
              Clear filters
            </Button>
          </Panel>
        )}
      </div>
    </Page>
  );
}
function Dashboard() {
  return (
    <Page
      title="Dashboard"
      action={<Button href="/mentors">Find a mentor</Button>}
    >
      <div className="grid stats">
        {[
          ['Requests', '1'],
          ['Sessions', '1'],
          ['Badges', '0'],
        ].map(([label, number]) => (
          <div className="panel" key={label}>
            <p className="muted">{label}</p>
            <strong>{number}</strong>
          </div>
        ))}
      </div>
      <Panel title="Requests">
        <div className="row">
          <Avatar initials="AM" />
          <div className="grow">
            <h3>Alex Morgan</h3>
            <p className="muted">Software engineering</p>
          </div>
          <span className="tag">Accepted</span>
          <Button href="/chat/1" secondary>
            Message
          </Button>
        </div>
      </Panel>
      <Panel title="Upcoming sessions">
        <div className="row">
          <div className="grow">
            <h3>Mentoring session</h3>
            <p className="muted">Choose a time with Alex</p>
          </div>
          <Button href="/book/1" secondary>
            Book session
          </Button>
        </div>
      </Panel>
      <Panel title="Your badges">
        <p className="muted">No badges yet.</p>
        <Button href="/tracks" secondary>
          Explore tracks
        </Button>
      </Panel>
      <Panel title="Mentor availability">
        <PreviewForm action="Add slot">
          <div className="grid two">
            <Field label="Date" type="date" />
            <Field label="Time" type="time" />
          </div>
          <Field label="Session capacity" type="number" />
          <label className="check">
            <input type="checkbox" defaultChecked /> Accepting requests
          </label>
        </PreviewForm>
      </Panel>
    </Page>
  );
}
function Accounts({ signup }: { signup: boolean }) {
  return (
    <Page title={signup ? 'Create account' : 'Log in'}>
      <Panel title="">
        <PreviewForm action={signup ? 'Create account' : 'Log in'}>
          {signup && (
            <>
              <Field label="Full name" />
              <Select
                label="I am a"
                options={['Student', 'Mentor', 'Company']}
              />
            </>
          )}
          <Field label="Email" type="email" />
          <Field label="Password" type="password" />
        </PreviewForm>
        <p className="muted">
          {signup ? 'Already registered? ' : 'New to MentorshipMatch? '}
          <a href={signup ? '/login' : '/signup'}>
            {signup ? 'Log in' : 'Sign up'}
          </a>
        </p>
        {signup && (
          <Button href="/onboarding" secondary>
            Preview onboarding
          </Button>
        )}
      </Panel>
    </Page>
  );
}
function Onboarding() {
  const [step, setStep] = useState(0);
  return (
    <Page title="Set up your profile">
      <Panel title={`Step ${step + 1} of 3`}>
        <div className="progress">
          <span style={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>
        <div className="form">
          {step === 0 ? (
            <>
              <Field label="Name" />
              <Field
                label="Interests"
                placeholder="Technology, design, business"
              />
              <Select label="Role" options={['Student', 'Mentor', 'Company']} />
            </>
          ) : step === 1 ? (
            <>
              <Textarea label="Goals" />
              <Select label="Visibility" options={['Public', 'Private']} />
            </>
          ) : (
            <>
              <Textarea label="Project or experience" />
              <Field label="Availability" placeholder="Weekdays" />
            </>
          )}
          <div className="actions">
            {step > 0 && (
              <Button secondary onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={() => setStep(step + 1)}>Continue</Button>
            ) : (
              <Button href="/dashboard">Finish preview</Button>
            )}
          </div>
        </div>
      </Panel>
    </Page>
  );
}
function Profile() {
  const mentor = mentors.find((item) => item.id === id) ?? mentors[0];
  return (
    <Page title="Mentor profile">
      <Panel title="">
        <div className="row">
          <Avatar initials={mentor.initials} />
          <div className="grow">
            <h2>{mentor.name}</h2>
            <p>{mentor.field}</p>
            <p className="muted">★ {mentor.rating}</p>
          </div>
          <Button href={`/request/${mentor.id}`}>Request mentorship</Button>
        </div>
      </Panel>
      <Panel title="About">
        <p>{mentor.reason}.</p>
      </Panel>
      <Panel title="Badges">
        <span className="tag">Mentor</span>
      </Panel>
      <Panel title="Reviews">
        <p className="muted">No reviews to display.</p>
        <Button href="/review/1" secondary>
          Leave a review
        </Button>
      </Panel>
      <Panel title="Report profile">
        <PreviewForm action="Submit report">
          <Textarea label="Reason" />
        </PreviewForm>
      </Panel>
    </Page>
  );
}
function Request() {
  const [draft, setDraft] = useState('');
  return (
    <Page title="Request mentorship">
      <Panel title="Request">
        <PreviewForm action="Send request">
          <Textarea label="Project summary" />
          <Button
            secondary
            onClick={() =>
              setDraft(
                'Hi, I would like to learn more about your experience and get guidance on my project. Would you be available for a mentoring session?',
              )
            }
          >
            Preview draft
          </Button>
          <label className="field">
            Message
            <textarea
              rows={6}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              required
            />
          </label>
        </PreviewForm>
      </Panel>
    </Page>
  );
}
function Booking() {
  const [day, setDay] = useState('');
  return (
    <Page title="Book session">
      <Panel title="Choose a time">
        <div className="calendar">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((name, index) => (
            <button
              key={name}
              className={day === name ? 'selected' : ''}
              onClick={() => setDay(name)}
            >
              {name}
              <strong>{21 + index}</strong>
            </button>
          ))}
        </div>
        <PreviewForm action="Confirm booking">
          <Select label="Time" options={['10:00 AM', '11:30 AM', '2:00 PM']} />
          <Select label="Session type" options={['Video', 'Chat']} />
        </PreviewForm>
      </Panel>
    </Page>
  );
}
function Chat() {
  const [messages, setMessages] = useState([
    'Hi! How can I help with your project?',
  ]);
  const [message, setMessage] = useState('');
  return (
    <Page title="Messages">
      <Panel title="Alex Morgan">
        <div className="thread" aria-live="polite">
          {messages.map((text, index) => (
            <div className={`bubble${index ? ' mine' : ''}`} key={index}>
              {text}
            </div>
          ))}
        </div>
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            if (message.trim()) {
              setMessages([...messages, message]);
              setMessage('');
            }
          }}
        >
          <input
            aria-label="Message"
            placeholder="Write a message"
            value={message}
            maxLength={2000}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button type="submit">Send</Button>
        </form>
        <p className="muted">Messages are local to this preview.</p>
      </Panel>
    </Page>
  );
}
function Review() {
  const [rating, setRating] = useState(0);
  return (
    <Page title="Leave a review">
      <Panel title="Session rating">
        <div className="rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              aria-label={`${value} stars`}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
            >
              {value <= rating ? '★' : '☆'}
            </button>
          ))}
        </div>
        <PreviewForm action="Submit review">
          <Textarea label="Comment" />
          <Select label="Visibility" options={['Public', 'Private']} />
        </PreviewForm>
      </Panel>
    </Page>
  );
}
function Opportunities({ kind }: { kind: keyof typeof opportunities }) {
  const title = kind[0].toUpperCase() + kind.slice(1);
  const items = opportunities[kind];
  const item = items[Number(id) - 1];
  if (!id || !item)
    return (
      <Page title={title}>
        <div className="stack">
          {items.map((entry, index) => (
            <Panel key={entry.title} title={entry.title}>
              <p className="muted">{entry.meta}</p>
              <p>{entry.description}</p>
              <Button href={`/${kind}/${index + 1}`} secondary>
                View details
              </Button>
            </Panel>
          ))}
        </div>
      </Page>
    );
  return (
    <Page
      title={item.title}
      action={
        <Button href={`/${kind}`} secondary>
          Back
        </Button>
      }
    >
      <Panel title="Overview">
        <p className="muted">{item.meta}</p>
        <p>{item.description}</p>
      </Panel>
      {kind === 'tracks' ? (
        <Panel title="Modules">
          {['Introduction', 'Practice', 'Knowledge check'].map(
            (module, index) => (
              <details key={module}>
                <summary>
                  {index + 1}. {module}
                </summary>
                <PreviewForm action="Submit answer">
                  <Select
                    label="Answer"
                    options={['Option A', 'Option B', 'Option C']}
                  />
                </PreviewForm>
              </details>
            ),
          )}
        </Panel>
      ) : (
        <>
          <Panel title={kind === 'competitions' ? 'Submit an entry' : 'Apply'}>
            <PreviewForm
              action={
                kind === 'competitions' ? 'Submit entry' : 'Submit application'
              }
            >
              <Textarea
                label={
                  kind === 'competitions'
                    ? 'Project description'
                    : 'Personal statement'
                }
              />
              {kind === 'competitions' && (
                <Field label="Project link" type="url" />
              )}
            </PreviewForm>
          </Panel>
          <Panel
            title={
              kind === 'competitions'
                ? 'Host submissions'
                : 'Company applicants'
            }
          >
            <p className="muted">No submissions yet.</p>
          </Panel>
        </>
      )}
    </Page>
  );
}
function Settings() {
  return (
    <Page title="Settings">
      <Panel title="Profile">
        <PreviewForm action="Save profile">
          <Field label="Display name" />
          <Field label="Headline" />
          <Textarea label="About" />
          <Select label="Profile visibility" options={['Public', 'Private']} />
        </PreviewForm>
      </Panel>
      <Panel title="Password">
        <PreviewForm action="Change password">
          <Field label="Current password" type="password" />
          <Field label="New password" type="password" />
        </PreviewForm>
      </Panel>
      <Button href="/login" secondary>
        Log out
      </Button>
    </Page>
  );
}
const adminTabs = ['Users', 'Flags', 'Content', 'Reports', 'Audit', 'Tracks'];
function Admin() {
  const tab = adminTabs.find((item) => item.toLowerCase() === id) ?? 'Users';
  return (
    <Page title="Admin">
      <nav className="tabs" aria-label="Admin sections">
        {adminTabs.map((item) => (
          <a
            key={item}
            href={`/admin/${item.toLowerCase()}`}
            className={tab === item ? 'active' : ''}
          >
            {item}
          </a>
        ))}
      </nav>
      {tab === 'Reports' ? (
        <div className="grid stats">
          {[
            'Signups',
            'Requests',
            'Sessions',
            'Average rating',
            'Open flags',
          ].map((label) => (
            <Panel key={label} title={label}>
              <strong>0</strong>
              <div className="chart" aria-label="No report data" />
            </Panel>
          ))}
        </div>
      ) : tab === 'Tracks' ? (
        <Panel title="Create track">
          <PreviewForm action="Create track">
            <Field label="Title" />
            <Textarea label="Description" />
            <Field label="Module title" />
            <Textarea label="Question" />
          </PreviewForm>
        </Panel>
      ) : (
        <Panel title={tab}>
          {tab === 'Users' && (
            <input aria-label="Search users" placeholder="Search users" />
          )}
          <div className="table-head">
            <span>{tab === 'Users' ? 'Name' : 'Item'}</span>
            <span>Status</span>
            <span>Action</span>
          </div>
          <p className="empty">No {tab.toLowerCase()} records to display.</p>
        </Panel>
      )}
    </Page>
  );
}
function Home() {
  return (
    <>
      <section className="welcome">
        <h1>Find your mentor.</h1>
        <p>
          Connect with people who can help you learn, grow and take the next
          step.
        </p>
        <div className="actions">
          <Button href="/mentors">Find a mentor</Button>
          <Button href="/signup" secondary>
            Become a mentor
          </Button>
        </div>
      </section>
      <h2>Explore</h2>
      <div className="grid two">
        {[
          ['Mentors', 'Find guidance', '/mentors'],
          ['Competitions', 'Practice your skills', '/competitions'],
          ['Externships', 'Explore careers', '/externships'],
          ['Tracks', 'Learn at your pace', '/tracks'],
        ].map(([title, description, href]) => (
          <a className="panel discovery" key={title} href={href}>
            <div>
              <h3>{title}</h3>
              <p className="muted">{description}</p>
            </div>
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </>
  );
}
function Screen() {
  switch (section) {
    case '':
      return <Home />;
    case 'dashboard':
      return <Dashboard />;
    case 'mentors':
      return <MentorList />;
    case 'u':
      return <Profile />;
    case 'request':
      return <Request />;
    case 'book':
      return <Booking />;
    case 'chat':
      return <Chat />;
    case 'review':
      return <Review />;
    case 'signup':
      return <Accounts signup />;
    case 'login':
      return <Accounts signup={false} />;
    case 'onboarding':
      return <Onboarding />;
    case 'competitions':
    case 'externships':
    case 'tracks':
      return <Opportunities kind={section} />;
    case 'settings':
      return <Settings />;
    case 'admin':
      return <Admin />;
    case 'about':
      return (
        <Page title="About">
          <Panel title="MentorshipMatch">
            <p>Student mentorship, career exploration and skill development.</p>
            <a href="/works-cited">Works cited</a>
          </Panel>
        </Page>
      );
    case 'works-cited':
      return (
        <Page title="Works cited">
          <Panel title="Technology">
            <p>React · Vite · SpacetimeDB</p>
          </Panel>
        </Page>
      );
    default:
      return (
        <Page title="Page not found">
          <Button href="/">Go home</Button>
        </Page>
      );
  }
}
export function App() {
  const { isActive } = useSpacetimeDB();
  const [menu, setMenu] = useState(false);
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="header">
        <a href="/" className="brand">
          <span className="mark">M</span>MentorshipMatch
        </a>
        <div className="header-actions">
          <span className="status">
            <i />
            {isActive ? 'Connected' : 'Offline preview'}
          </span>
          <a href="/login">Log in</a>
          <Button href="/signup">Sign up</Button>
          <button
            className="menu-toggle"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            Menu
          </button>
        </div>
      </header>
      <aside className={`sidebar${menu ? ' open' : ''}`}>
        <nav aria-label="Main navigation">
          {navigation.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className={section === href.split('/')[1] ? 'active' : ''}
            >
              {label}
              <span aria-hidden="true">›</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a href="/about">About</a>
          <a href="/works-cited">Works cited</a>
        </div>
      </aside>
      <main id="main" className="main">
        <div className="content">
          <div className="preview-label">UI preview · Sample data</div>
          <Screen />
        </div>
        <footer>
          MentorshipMatch · 2026–27 BPA V04 <a href="/works-cited">Credits</a>
        </footer>
      </main>
    </div>
  );
}
