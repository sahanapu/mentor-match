// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

// No server here, so every page shows the made-up rows from src/fixtures.
vi.mock('spacetimedb/react', () => ({ useSpacetimeDB: () => ({ isActive: false }), useTable: () => [[], false] }));

// Pages load on demand, which can take a while on a busy computer.
configure({ asyncUtilTimeout: 15_000 });

beforeAll(() => {
  window.scrollTo = () => {};
  Element.prototype.scrollTo = () => {};
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  // jsdom has <dialog> but not these.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});
beforeEach(() => vi.resetModules());
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

async function open(path: string, role = 'Student') {
  sessionStorage.setItem('sample-role', role);
  const { routes } = await import('../App');
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const { ToastProvider: Toasts } = await import('../components/ui/Toast');
  render(
    <Toasts>
      <RouterProvider router={router} />
    </Toasts>,
  );
  await screen.findByRole('heading', { level: 1 });
  return router;
}
const titles = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

test('Mentors: filters change the list, go in the address, and clear', async () => {
  const router = await open('/mentors?interests=finance');
  screen.getByText('2 mentors');
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'birch' } });
  expect(titles()).toContain('Hana Tanaka');
  expect(titles()).not.toContain('Curtis Boyd');
  expect(new URLSearchParams(router.state.location.search).get('q')).toBe('birch');
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
  screen.getByText(/^No mentors fit all of those filters/);
  fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
  screen.getByText('10 mentors');
});

test('Externships: an interest match comes first, and only companies can post', async () => {
  await open('/externships');
  expect(titles()[0]).toBe('Teach a robot arm one new object');
  expect(screen.queryByRole('button', { name: 'Post an externship' })).toBeNull();
  cleanup();
  vi.resetModules();
  await open('/externships', 'Company');
  screen.getByRole('button', { name: 'Post an externship' });
});

test('Booking: the button waits for a time, then says what is not hooked up', async () => {
  await open('/book/5');
  const book = screen.getByRole<HTMLButtonElement>('button', { name: 'Book this time' });
  expect(book.disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '12:00 PM' }));
  expect(book.disabled).toBe(false);
  fireEvent.click(book);
  await screen.findByText('Not hooked up yet: book_session');
});

test('Booking: a request that already has a session shows the confirmation', async () => {
  await open('/book/1');
  screen.getByRole('heading', { level: 1, name: 'You’re booked' });
});

test('Dashboard: each role gets its own page', async () => {
  await open('/dashboard', 'Mentor');
  screen.getByRole('heading', { name: 'Requests to answer (2)' });
  cleanup();
  vi.resetModules();
  await open('/dashboard', 'Company');
  screen.getByRole('link', { name: 'Review 2 waiting' });
  cleanup();
  vi.resetModules();
  const router = await open('/dashboard', 'Admin');
  await screen.findByRole('heading', { level: 1, name: 'Users' });
  expect(router.state.location.pathname).toBe('/admin/users');
});

test('Admin: other people see no admin data', async () => {
  await open('/admin/users', 'Mentor');
  screen.getByText('Only admins can open this page.');
  expect(screen.queryByRole('table')).toBeNull();
});

test('Competition: the host sees entries, a student who entered sees their own', async () => {
  await open('/competitions/1', 'Mentor');
  screen.getByRole('heading', { name: 'Entries (2)' });
  cleanup();
  vi.resetModules();
  await open('/competitions/1');
  screen.getByText('Sent, not scored yet');
  expect(screen.queryByRole('heading', { name: 'Entries (2)' })).toBeNull();
});

test('Track: opens on the first lesson not passed yet, and the quiz needs every answer', async () => {
  await open('/tracks/2');
  screen.getByRole('heading', { level: 2, name: 'Points that do not fit' });
  const check = screen.getByRole<HTMLButtonElement>('button', { name: 'Check my answers' });
  expect(check.disabled).toBe(true);
  fireEvent.click(within(screen.getByRole('article')).getAllByRole('radio')[0]);
  expect(check.disabled).toBe(false);
});
