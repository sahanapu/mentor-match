import { useState } from 'react';
import { ChipFilter } from '../components/ChipFilter';
import { Page } from '../components/Page';
import { Button } from '../components/ui/Button';
import { ChoiceCards } from '../components/ui/ChoiceCards';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { StepBar } from '../features/onboarding/StepBar';
import { useInterests } from '../lib/data';
import { useMe } from '../lib/useMe';
import { useUnfinished } from '../lib/useUnfinished';

const MAX_INTERESTS = 8;
const VISIBILITY = [
  ['Public', 'Everyone', 'Shown on your profile.'],
  ['Private', 'Only mentors I ask', 'Hidden from everyone else.'],
] as const;

/**
 * Starter for TASK-016. Three steps for students, three for mentors. The answers stay in this
 * component: still to write are the checks for each step and the calls that save them.
 */
export function Onboarding() {
  const { account } = useMe();
  const isMentor = account?.role.tag === 'Mentor';
  const steps = isMentor ? ['Interests', 'Your work', 'Your limit'] : ['Interests', 'Goals', 'Project'];

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [goals, setGoals] = useState('');
  const [visibility, setVisibility] = useState<'Public' | 'Private'>('Public');
  const [project, setProject] = useState('');
  const [limit, setLimit] = useState('5');
  const suggestions = useInterests().rows.map((interest) => interest.name);
  const unfinished = useUnfinished();

  function addTyped() {
    const name = typed.trim().toLowerCase();
    if (name && !picked.includes(name) && picked.length < MAX_INTERESTS) setPicked([...picked, name]);
    setTyped('');
  }

  function finish() {
    // TODO TASK-016: setInterests({ names: picked }), then updateProfile(...). Students also save the project with
    // their first request. Mentors also call setMentorSettings({ accepting, maxOpenRequests }) and add their slots.
    unfinished(isMentor ? 'set_interests, update_profile, set_mentor_settings' : 'set_interests, update_profile');
  }

  return (
    <Page title="Set up your profile">
      <StepBar steps={steps} current={step} />

      <div className="mt-10 max-w-xl space-y-6">
        {step === 0 && (
          <>
            <ChipFilter
              label={`Pick up to ${MAX_INTERESTS} interests`}
              options={[...new Set([...suggestions, ...picked])]}
              picked={picked}
              onChange={(next) => next.length <= MAX_INTERESTS && setPicked(next)}
            />
            <div className="flex items-end gap-3">
              <Input
                label="Add your own"
                value={typed}
                maxLength={40}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && addTyped()}
                className="grow"
              />
              <Button variant="secondary" onClick={addTyped}>
                Add
              </Button>
            </div>
            <p role="status" className="text-muted">
              {picked.length} of {MAX_INTERESTS} picked
            </p>
          </>
        )}

        {step === 1 && !isMentor && (
          <>
            <Textarea
              label="What are you working toward?"
              hint="A class, a career, or something you want to be able to do."
              value={goals}
              maxLength={500}
              onChange={(event) => setGoals(event.target.value)}
            />
            <ChoiceCards label="Who can see this?" choices={VISIBILITY} value={visibility} onChange={setVisibility} columns={2} />
          </>
        )}

        {step === 1 && isMentor && (
          <>
            <Input label="Your field" name="field" placeholder="Robotics" />
            <Input label="Where you work or study" name="org" />
            <Input label="One line about what you do" name="headline" maxLength={80} hint="Up to 80 characters." />
          </>
        )}

        {step === 2 && !isMentor && (
          <Textarea
            label="What are you making or studying right now?"
            hint="This goes into the first draft of your note to a mentor, so be specific."
            value={project}
            maxLength={800}
            onChange={(event) => setProject(event.target.value)}
          />
        )}

        {step === 2 && isMentor && (
          <Input
            label="Open requests at one time"
            type="number"
            min={1}
            max={20}
            value={limit}
            hint="From 1 to 20. Add the times you are free from your dashboard."
            onChange={(event) => setLimit(event.target.value)}
          />
        )}

        <div className="flex justify-between gap-3 border-t border-line pt-6">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep(step + 1)}>Continue</Button>
          ) : (
            <Button onClick={finish}>Finish</Button>
          )}
        </div>
      </div>
    </Page>
  );
}
