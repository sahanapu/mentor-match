import { Link } from 'react-router';
import { Logo } from './Logo';

/** BPA requires these on the live site. TASK-043 replaces each "To be added". */
const CREDITS = [
  ['Theme', 'Student-to-Professional Mentorship Platform'],
  ['Chapter', 'To be added'],
  ['Team', 'To be added'],
  ['School', 'To be added'],
  ['City and state', 'To be added'],
  ['Year', '2026-2027'],
];

const LINKS = [
  ['/mentors', 'Mentors'],
  ['/competitions', 'Competitions'],
  ['/externships', 'Externships'],
  ['/tracks', 'Skill tracks'],
  ['/about', 'About'],
  ['/works-cited', 'Works cited'],
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-page gap-x-12 gap-y-10 px-4 py-12 lg:grid-cols-[1fr_2fr]">
        <div>
          <Logo />
          <nav aria-label="Footer" className="mt-4">
            <ul className="grid max-w-xs grid-cols-2 gap-x-6">
              {LINKS.map(([to, label]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="inline-flex h-11 items-center rounded-control underline-offset-4 hover:text-primary hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <dl className="grid content-start gap-x-6 gap-y-5 text-sm sm:grid-cols-2 md:grid-cols-3">
          {CREDITS.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="mt-0.5 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </footer>
  );
}
