import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { AuthFrame } from '../features/auth/AuthFrame';
import { useUnfinished } from '../lib/useUnfinished';

const POINTS = ['Answers from the mentors you asked.', 'Your next session, with its link.', 'New messages in your chats.'];

/** Starter for TASK-014. Still to write: the login call, and where to go afterward. */
export function Login() {
  // The server's own words, such as "Email or password is wrong" or the 15 minute lockout message.
  const [problem, setProblem] = useState('');
  const unfinished = useUnfinished();

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem('');
    // TODO TASK-014: call login({ email, password }). On failure, setProblem(the error). On success,
    // go to the ?next= address if there is one, or else to /dashboard.
    unfinished('login');
  }

  return (
    <AuthFrame title="Log in" promise="Waiting for you inside" points={POINTS}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <p role="alert" className="text-error empty:hidden">
          {problem}
        </p>
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <Input label="Password" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" className="w-full">
          Log in
        </Button>
        <p className="text-center">
          New here?{' '}
          <Link to="/signup" className="text-primary underline underline-offset-4">
            Sign up
          </Link>
        </p>
      </form>
    </AuthFrame>
  );
}
