import { Menu, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { ConnectionBanner } from './ConnectionBanner';
import { Footer } from './Footer';
import { Logo } from './Logo';
import { buttonClass } from './ui/Button';

// Never part of the built site.
const DevBar = import.meta.env.DEV ? lazy(() => import('./DevBar').then((m) => ({ default: m.DevBar }))) : null;

const NAV = [
  ['/mentors', 'Mentors'],
  ['/competitions', 'Competitions'],
  ['/externships', 'Externships'],
  ['/tracks', 'Tracks'],
  ['/dashboard', 'Dashboard'],
];

/** The frame around every page: skip link, header, connection banner, page, footer. */
export function Layout() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // A page change does not reload the browser, so close the menu and move focus to the new page.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    setMenuOpen(false);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  const MenuIcon = menuOpen ? X : Menu;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2 focus:text-primary"
      >
        Skip to main content
      </a>

      <header className="border-b border-line">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 px-4 py-2">
          <Link to="/" className="rounded-control py-2">
            <Logo />
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="inline-flex h-11 items-center gap-2 rounded-control px-3 font-medium hover:bg-surface lg:hidden"
          >
            <MenuIcon aria-hidden="true" className="size-5" />
            Menu
          </button>
          <div
            id="site-menu"
            className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-3 pt-2 pb-4 lg:flex lg:w-auto lg:grow lg:flex-row lg:items-center lg:justify-between lg:py-0`}
          >
            <nav aria-label="Main">
              <ul className="flex flex-col lg:flex-row">
                {NAV.map(([to, label]) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      className="flex h-11 items-center rounded-control px-3 transition-colors duration-150 hover:bg-surface aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
                    >
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            {/* TASK-013 adds useAuth(): signed-in users get Settings and Log out here instead. */}
            <div className="flex gap-2">
              <Link to="/login" className={buttonClass('ghost')}>
                Log in
              </Link>
              <Link to="/signup" className={buttonClass()}>
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </header>

      <ConnectionBanner />

      <main ref={mainRef} id="main" tabIndex={-1} className="grow outline-none">
        <Outlet />
      </main>

      <Footer />
      <ScrollRestoration />
      {DevBar && (
        <Suspense>
          <DevBar />
        </Suspense>
      )}
    </div>
  );
}
