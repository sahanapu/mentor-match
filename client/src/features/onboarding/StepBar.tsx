/** "Step 2 of 3", drawn as dots on a line that fills in as you go. */
export function StepBar({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol aria-label="Progress" className="mt-8 flex">
      {steps.map((step, i) => (
        <li key={step} aria-current={i === current ? 'step' : undefined} className="relative flex-1 pt-6 pr-3">
          <span
            aria-hidden="true"
            className={`absolute top-1.5 right-0 left-0 h-0.5 ${i < current ? 'bg-primary' : 'bg-line'} ${i === steps.length - 1 ? 'hidden' : ''}`}
          />
          <span
            aria-hidden="true"
            className={`absolute top-0 left-0 size-3.5 rounded-full border-2 border-primary ${i <= current ? 'bg-primary' : 'bg-white'}`}
          />
          <span className={i === current ? 'font-medium' : 'text-muted'}>{step}</span>
        </li>
      ))}
    </ol>
  );
}
