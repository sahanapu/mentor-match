// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { routes } from './App';
import { Input } from './components/ui/Input';
import { ToastProvider } from './components/ui/Toast';

// These tests cover pages and links, so the server is replaced with one that is connected and empty.
vi.mock('spacetimedb/react', () => ({ useSpacetimeDB: () => ({ isActive: true }), useTable: () => [[], true] }));

// Pages load on demand, which can take a while on a busy computer.
configure({ asyncUtilTimeout: 15_000 });

beforeAll(() => {
  // jsdom has no scrolling, layout or animation, so these do nothing here.
  window.scrollTo = () => {};
  Element.prototype.animate = () => ({}) as Animation;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterEach(cleanup);

test.each([
  ['/', 'Pick what you’re into. Meet someone who does it for a living.'],
  ['/signup', 'Sign up'],
  ['/login', 'Log in'],
  ['/onboarding', 'Set up your profile'],
  ['/mentors', 'Mentors'],
  ['/u/7', 'Profile'],
  ['/request/7', 'Write your request'],
  ['/dashboard', 'Dashboard'],
  ['/book/7', 'Book a session'],
  ['/chat/7', 'Chat'],
  ['/review/7', 'Review your session'],
  ['/competitions', 'Competitions'],
  ['/competitions/7', 'Competition'],
  ['/externships', 'Externships'],
  ['/externships/7', 'Externship'],
  ['/tracks', 'Tracks'],
  ['/tracks/7', 'Track'],
  ['/settings', 'Settings'],
  ['/about', 'About'],
  ['/works-cited', 'Works cited'],
  ['/admin', 'Users'],
  ['/admin/users', 'Users'],
  ['/admin/flags', 'Flags'],
  ['/admin/content', 'Content'],
  ['/admin/reports', 'Reports'],
  ['/admin/audit-log', 'Audit log'],
  ['/admin/tracks', 'Edit tracks'],
  ['/no-such-page', 'Page not found'],
])('%s shows "%s" with the header and footer', async (path, title) => {
  render(
    <ToastProvider>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </ToastProvider>,
  );
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(title);
  await waitFor(() => expect(document.title).toBe(path === '/' ? 'MentorshipMatch' : `${title} | MentorshipMatch`));
  screen.getByRole('navigation', { name: 'Main' });
  screen.getByRole('contentinfo');
});

const openHome = () => render(<RouterProvider router={createMemoryRouter(routes)} />);
const mentorNames = () =>
  within(screen.getByRole('list', { name: 'Mentors who match' }))
    .queryAllByRole('button')
    .map((card) => card.textContent!.match(/^\w+ \w+?(?=Top match|[A-Z])/)![0]);

test('home demo: picking interests changes which mentors match, best first', () => {
  openHome();
  expect(mentorNames()).toEqual(['Leela Varma', 'Renata Cruz', 'Owen Adeyemi']);
  for (const name of ['Robotics', 'Coding', 'Design']) fireEvent.click(screen.getByRole('button', { name }));
  expect(mentorNames()).toEqual([]);
  screen.getByText('Pick at least one interest to see who matches.');
  fireEvent.click(screen.getByRole('button', { name: 'Finance' }));
  expect(mentorNames()).toEqual(['Hana Tanaka', 'Curtis Boyd']);
  screen.getByText('Top match: Hana Tanaka. You share finance.');
});

test('home demo: an edited note reaches the mentor, and the answer comes back', () => {
  openHome();
  fireEvent.click(screen.getByRole('button', { name: /^Renata Cruz/ }));
  const note = screen.getByLabelText<HTMLTextAreaElement>('Your note to Renata');
  expect(note.value).toContain('design and coding');
  fireEvent.change(note, { target: { value: 'My own words' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send to Renata' }));
  screen.getByText('My own words', { selector: 'p' });
  screen.getByText('Sent. Waiting for Renata.');
  fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
  screen.getByText(/^Renata said yes/);
  expect(document.activeElement!.textContent).toContain('You accepted');
});

test('a field announces its hint and its error', () => {
  render(<Input label="Password" hint="At least 10 characters." error="Add a number." />);
  const field = screen.getByLabelText('Password');
  expect(field.getAttribute('aria-invalid')).toBe('true');
  const described = field.getAttribute('aria-describedby')!.split(' ');
  expect(described.map((id) => document.getElementById(id)!.textContent)).toEqual([
    'At least 10 characters.',
    'Add a number.',
  ]);
});

test('a page that crashes shows the error page inside the normal header and footer', async () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
  const Crash = () => {
    throw new Error('test crash');
  };
  const [shell] = routes;
  const crashing = [{ ...shell, children: [{ ...shell.children![0], children: [{ index: true, Component: Crash }] }] }];
  render(<RouterProvider router={createMemoryRouter(crashing as typeof routes)} />);
  await screen.findByRole('heading', { level: 1, name: 'This page stopped working' });
  screen.getByRole('navigation', { name: 'Main' });
  screen.getByRole('contentinfo');
  quiet.mockRestore();
});
