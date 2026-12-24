import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/Button';
import { ChoiceCards } from '../components/ui/ChoiceCards';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { AuthFrame } from '../features/auth/AuthFrame';
import { LEVELS } from '../features/mentors/mentors';
import { useUnfinished } from '../lib/useUnfinished';

const ROLES = [
  ['Student', 'Student', 'Find a mentor and ask for a session.'],
  ['Mentor', 'Mentor', 'Meet students on your own schedule.'],
  ['Company', 'Company', 'Post externships and review applicants.'],
] as const;

const NEXT_STEPS = {
  Student: ['Pick up to eight interests.', 'See which mentors share them.', 'Send a note, then book a time to talk.'],
  Mentor: ['Say what you do.', 'Choose how many students can ask at once.', 'Add the times you are free.'],
  Company: ['Describe your company.', 'Post a short project.', 'Read applications and pick who joins.'],
};

/**
 * Starter for TASK-014. The layout and fields are done. Still to write: checks that match the
 * server's rules (react-hook-form and zod), with each message in that field's `error`.
 */
export function Signup() {
  const [role, setRole] = useState<keyof typeof NEXT_STEPS>('Student');
  const unfinished = useUnfinished();

  function submit(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-014: check the fields, call register({ email, password, role, displayName, level }), go to /onboarding.
    unfinished('register');
  }

  return (
    <AuthFrame title="Sign up" promise="What happens next" points={NEXT_STEPS[role]}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <ChoiceCards label="I am a" choices={ROLES} value={role} onChange={setRole} />
        <Input
          label={role === 'Company' ? 'Company name' : 'Full name'}
          name="displayName"
          autoComplete={role === 'Company' ? 'organization' : 'name'}
          required
        />
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters, with a letter and a number."
          required
        />
        {role !== 'Company' && <Select label="Where you are now" name="level" options={Object.entries(LEVELS)} />}
        <Button type="submit" className="w-full">
          Sign up
        </Button>
        <p className="text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-primary underline underline-offset-4">
            Log in
          </Link>
        </p>
      </form>
    </AuthFrame>
  );
}
