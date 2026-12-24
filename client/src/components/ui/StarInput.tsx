import { Star } from 'lucide-react';
import { useId } from 'react';

const WORDS = ['Not helpful', 'A little helpful', 'Helpful', 'Very helpful', 'Changed what I do next'];

/** One to five stars. Five radio buttons underneath, so the arrow keys work. 0 means not picked yet. */
export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1 font-medium">How helpful was it?</legend>
      <div className="flex">
        {WORDS.map((words, i) => (
          <label
            key={words}
            className="cursor-pointer rounded-control p-1.5 has-focus-visible:outline-3 has-focus-visible:outline-primary"
          >
            <input type="radio" name={name} checked={value === i + 1} onChange={() => onChange(i + 1)} className="sr-only" />
            <span className="sr-only">
              {i + 1} of 5, {words}
            </span>
            <Star
              aria-hidden="true"
              className={`size-9 transition-colors duration-150 ${i < value ? 'fill-primary text-primary' : 'text-line-strong'}`}
            />
          </label>
        ))}
      </div>
      <p aria-hidden="true" className="min-h-6 text-muted">
        {WORDS[value - 1]}
      </p>
    </fieldset>
  );
}
