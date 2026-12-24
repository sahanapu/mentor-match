import { useState, type ReactNode } from 'react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

type ConfirmButtonProps = {
  /** The words on the button, repeated on the button that confirms. */
  action: string;
  question: string;
  children: ReactNode;
  onConfirm: () => void;
};

/** For anything that is hard to undo: asks first, then runs. */
export function ConfirmButton({ action, question, children, onConfirm }: ConfirmButtonProps) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setIsAsking(true)}>
        {action}
      </Button>
      <Modal open={isAsking} onClose={() => setIsAsking(false)} title={question}>
        {children}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setIsAsking(false)}>
            Go back
          </Button>
          <Button
            onClick={() => {
              setIsAsking(false);
              onConfirm();
            }}
          >
            {action}
          </Button>
        </div>
      </Modal>
    </>
  );
}
