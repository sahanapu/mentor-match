import { Flag } from 'lucide-react';
import { useState } from 'react';
import { useUnfinished } from '../lib/useUnfinished';
import type { TargetKind } from '../module_bindings/types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { Textarea } from './ui/Textarea';

type FlagMenuProps = {
  kind: TargetKind['tag'];
  id: bigint;
  /** What is being reported, in words: "this profile". */
  what: string;
  /** Spell out what is reported on the button, for one that stands alone on a page. */
  spellOut?: boolean;
};

/** A quiet Report button that opens a short form. Goes next to anything another person wrote. */
export function FlagMenu({ kind, id, what, spellOut = false }: FlagMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const unfinished = useUnfinished();

  function send() {
    // TODO TASK-041: flagContent({ targetKind: { tag: kind }, targetId: id, reason }). It needs 5 to 500 characters.
    unfinished(`flag_content ${kind} ${id}`);
    setIsOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="relative inline-flex h-9 items-center gap-1.5 rounded-control px-2 text-sm text-muted transition-colors duration-150 hover:bg-surface hover:text-ink"
      >
        <Flag aria-hidden="true" className="size-4" />
        Report <span className={spellOut ? undefined : 'sr-only'}>{what}</span>
      </button>
      <Modal open={isOpen} onClose={() => setIsOpen(false)} title={`Report ${what}`}>
        <Textarea
          label="What is wrong?"
          hint="An admin reads every report. The other person is not told who sent it."
          value={reason}
          maxLength={500}
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={send}>Send report</Button>
        </div>
      </Modal>
    </>
  );
}
