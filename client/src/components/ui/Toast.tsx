import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Kind = 'success' | 'error';
type ToastItem = { id: number; kind: Kind; message: string };

const SUCCESS_MS = 5000;

const ToastContext = createContext<((message: string, kind?: Kind) => void) | null>(null);

/** `const toast = useToast(); toast('Request sent');` or `toast(message, 'error')`. */
export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('useToast needs a <ToastProvider> above it.');
  return toast;
}

/** Holds the toasts. Success messages leave after 5 seconds; errors stay until dismissed. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, kind: Kind = 'success') => {
      const id = nextId.current++;
      setItems((current) => [...current, { id, kind, message }]);
      if (kind === 'success') setTimeout(() => dismiss(id), SUCCESS_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext value={toast}>
      {children}
      {/* Always on the page: screen readers only announce changes inside a region they already know. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:items-end"
      >
        {items.map(({ id, kind, message }) => {
          const Icon = kind === 'success' ? CircleCheck : CircleAlert;
          return (
            <div
              key={id}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-card border border-line bg-white py-1 pr-1 pl-4 shadow-lg transition duration-200 ease-settle starting:translate-y-2 starting:opacity-0"
            >
              <Icon
                aria-hidden="true"
                className={`size-5 shrink-0 ${kind === 'success' ? 'text-success' : 'text-error'}`}
              />
              <p className="grow py-2">{message}</p>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => dismiss(id)}
                className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-surface"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext>
  );
}
