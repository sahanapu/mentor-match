import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { Page } from '../components/Page';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Checkbox } from '../components/ui/Checkbox';
import { ChoiceCards } from '../components/ui/ChoiceCards';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Rating } from '../components/ui/Rating';
import { Select } from '../components/ui/Select';
import { StarInput } from '../components/ui/StarInput';
import { Status } from '../components/ui/Status';
import { Table } from '../components/ui/Table';
import { Textarea } from '../components/ui/Textarea';
import { useToast } from '../components/ui/Toast';

const COLORS = [
  'primary',
  'primary-hover',
  'primary-soft',
  'accent',
  'surface',
  'ink',
  'muted',
  'line',
  'line-strong',
  'success',
  'warning',
  'error',
];
const VARIANTS = ['primary', 'secondary', 'ghost'] as const;

/** Every token and component on one page, for checking by eye. Only exists in `npm run dev`. */
export function DevUi() {
  const [modalOpen, setModalOpen] = useState(false);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'Video' | 'Chat'>('Video');
  const [stars, setStars] = useState(0);
  const toast = useToast();

  return (
    <Page title="UI components">
      <div className="mt-8 space-y-12">
        <section>
          <h2 className="mb-4 text-2xl">Colors</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {COLORS.map((name) => (
              <li key={name} className="text-sm">
                <div
                  className="mb-1 h-14 rounded-control border border-line"
                  style={{ background: `var(--color-${name})` }}
                />
                {name}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Type</h2>
          <p className="font-heading text-4xl font-semibold">Fraunces for headings</p>
          <p className="mt-2">Inter for body text, 16px with a 1.6 line height.</p>
          <p className="mt-2 text-sm text-muted">Small muted text for secondary details.</p>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Button</h2>
          <div className="space-y-3">
            {VARIANTS.map((variant) => (
              <div key={variant} className="flex flex-wrap items-center gap-3">
                <Button variant={variant}>Send request</Button>
                <Button variant={variant} size="sm">
                  Small
                </Button>
                <Button variant={variant} loading>
                  Sending
                </Button>
                <Button variant={variant} disabled>
                  Disabled
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Button on blue</h2>
          <div className="flex flex-wrap gap-3 rounded-card bg-primary p-5">
            <Button variant="light">Find a mentor</Button>
            <Button variant="light-outline">Become a mentor</Button>
          </div>
        </section>

        <section className="max-w-md space-y-4">
          <h2 className="text-2xl">Input</h2>
          <Input label="Full name" />
          <Input label="Password" type="password" hint="At least 10 characters, with a letter and a number." />
          <Input label="Email" type="email" defaultValue="sam@" error="Enter a full email address, like sam@school.org." />
          <Input label="School" defaultValue="Can't be edited" disabled />
        </section>

        <section className="max-w-md space-y-6">
          <h2 className="text-2xl">Other fields</h2>
          <Textarea label="Your note" value={text} maxLength={200} onChange={(event) => setText(event.target.value)} />
          <Select
            label="Level"
            options={[
              ['HighSchool', 'High school'],
              ['College', 'College'],
            ]}
          />
          <Checkbox label="Remote only" />
          <ChoiceCards
            label="How you’ll talk"
            columns={2}
            value={mode}
            onChange={setMode}
            choices={[
              ['Video', 'Video call', 'You both get a link.'],
              ['Chat', 'Chat', 'Type on this site.'],
            ]}
          />
          <StarInput value={stars} onChange={setStars} />
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl">Status, Rating and Table</h2>
          <div className="flex flex-wrap gap-5">
            <Status look="good">Accepted</Status>
            <Status look="waiting">Waiting for a reply</Status>
            <Status look="over">Declined</Status>
            <Rating x10={48} />
            <Rating x10={0} />
          </div>
          <Table
            caption="Example table"
            columns={['Name', 'Role']}
            rows={[
              { key: '1', cells: ['Sam Ortega', 'Student'] },
              { key: '2', cells: ['Leela Varma', 'Mentor'] },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Card and Badge</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <h3 className="text-xl">A mentor card</h3>
              <p className="mt-2 text-muted">Surface color, 14px corners, 20px padding.</p>
              <div className="mt-4 flex gap-2">
                <Badge>Top match</Badge>
                <Badge tone="success">Accepting</Badge>
              </div>
            </Card>
          </div>
        </section>

        <section>
          <h2 className="text-2xl">Empty state</h2>
          <EmptyState action={<Button>Find a mentor</Button>}>You have not asked a mentor yet.</EmptyState>
        </section>

        <section>
          <h2 className="mb-4 text-2xl">Modal and Toast</h2>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button variant="secondary" onClick={() => toast('Request sent')}>
              Success toast
            </Button>
            <Button variant="secondary" onClick={() => toast('That time was just taken.', 'error')}>
              Error toast
            </Button>
          </div>
        </section>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Cancel this session?">
        <p>Your mentor will be told, and the time opens up for other students.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            Keep session
          </Button>
          <Button onClick={() => setModalOpen(false)}>Cancel session</Button>
        </div>
      </Modal>
    </Page>
  );
}
