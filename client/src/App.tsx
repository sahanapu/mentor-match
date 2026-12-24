import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import { ErrorPage } from './pages/ErrorPage';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';

/** Loads a page's code the first time someone opens it, so the home page stays light. */
const page =
  <Name extends string>(load: () => Promise<Record<Name, ComponentType>>, name: Name) =>
  async () => ({ Component: (await load())[name] });

/** Every page in PRD section 8. TASK-013 wraps the signed-in ones in <RequireRole>. */
const pages: RouteObject[] = [
  { index: true, Component: Home },
  { path: 'signup', lazy: page(() => import('./pages/Signup'), 'Signup') },
  { path: 'login', lazy: page(() => import('./pages/Login'), 'Login') },
  { path: 'onboarding', lazy: page(() => import('./pages/Onboarding'), 'Onboarding') },
  { path: 'mentors', lazy: page(() => import('./pages/Mentors'), 'Mentors') },
  { path: 'u/:id', lazy: page(() => import('./pages/Profile'), 'Profile') },
  { path: 'request/:mentorId', lazy: page(() => import('./pages/RequestComposer'), 'RequestComposer') },
  { path: 'dashboard', lazy: page(() => import('./pages/Dashboard'), 'Dashboard') },
  { path: 'book/:requestId', lazy: page(() => import('./pages/Booking'), 'Booking') },
  { path: 'chat/:requestId', lazy: page(() => import('./pages/Chat'), 'Chat') },
  { path: 'review/:bookingId', lazy: page(() => import('./pages/Review'), 'Review') },
  { path: 'competitions', lazy: page(() => import('./pages/Competitions'), 'Competitions') },
  { path: 'competitions/:id', lazy: page(() => import('./pages/CompetitionDetail'), 'CompetitionDetail') },
  { path: 'externships', lazy: page(() => import('./pages/Externships'), 'Externships') },
  { path: 'externships/:id', lazy: page(() => import('./pages/ExternshipDetail'), 'ExternshipDetail') },
  { path: 'tracks', lazy: page(() => import('./pages/Tracks'), 'Tracks') },
  { path: 'tracks/:id', lazy: page(() => import('./pages/TrackDetail'), 'TrackDetail') },
  { path: 'settings', lazy: page(() => import('./pages/Settings'), 'Settings') },
  { path: 'about', lazy: page(() => import('./pages/About'), 'About') },
  { path: 'works-cited', lazy: page(() => import('./pages/WorksCited'), 'WorksCited') },
  { path: 'admin', element: <Navigate to="/admin/users" replace /> },
  { path: 'admin/users', lazy: page(() => import('./pages/admin/Users'), 'AdminUsers') },
  { path: 'admin/flags', lazy: page(() => import('./pages/admin/Flags'), 'AdminFlags') },
  { path: 'admin/content', lazy: page(() => import('./pages/admin/Content'), 'AdminContent') },
  { path: 'admin/reports', lazy: page(() => import('./pages/admin/Reports'), 'AdminReports') },
  { path: 'admin/audit-log', lazy: page(() => import('./pages/admin/AuditLog'), 'AdminAuditLog') },
  { path: 'admin/tracks', lazy: page(() => import('./pages/admin/Tracks'), 'AdminTracks') },
  ...(import.meta.env.DEV ? [{ path: 'dev/ui', lazy: page(() => import('./pages/DevUi'), 'DevUi') }] : []),
  { path: '*', Component: NotFound },
];

/**
 * The error page sits inside Layout, so a crashed page still has the header and footer.
 * HydrateFallback is what shows between the header and footer while the first page's code loads.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [{ ErrorBoundary: ErrorPage, HydrateFallback: () => <div className="min-h-dvh" />, children: pages }],
  },
];

const router = createBrowserRouter(routes);

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
