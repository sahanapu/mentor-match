import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

type PostModalProps = {
  /** The words on the button, the title, and the button that saves. */
  action: string;
  onSubmit: () => void;
  children: ReactNode;
};

/** A button that opens a form in a window, for posting something new. */
export function PostModal({ action, onSubmit, children }: PostModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>{action}</Button>
      <Modal open={isOpen} onClose={() => setIsOpen(false)} title={action}>
        <form onSubmit={submit} className="space-y-4">
          {children}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{action}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
