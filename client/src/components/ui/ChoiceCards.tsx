import { useId } from 'react';

type ChoiceCardsProps<Value extends string> = {
  label: string;
  /** Each choice as [value, name, explanation]. The explanation can be left empty. */
  choices: readonly (readonly [Value, string, string])[];
  value: Value;
  onChange: (value: Value) => void;
  /** Side by side on wider screens. */
  columns?: 1 | 2 | 3;
};

const COLUMNS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' };

/** Pick exactly one. Real radio buttons underneath, so arrow keys and screen readers work. */
export function ChoiceCards<Value extends string>({ label, choices, value, onChange, columns = 1 }: ChoiceCardsProps<Value>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{label}</legend>
      <div className={`grid gap-3 ${COLUMNS[columns]}`}>
        {choices.map(([choice, title, explanation]) => (
          <label
            key={choice}
            className="flex cursor-pointer gap-3 rounded-control border border-line-strong bg-white p-3 transition-colors duration-150 hover:border-ink has-checked:border-primary has-checked:bg-primary-soft"
          >
            <input
              type="radio"
              name={name}
              value={choice}
              checked={value === choice}
              onChange={() => onChange(choice)}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block font-medium">{title}</span>
              {explanation && <span className="block text-sm text-muted">{explanation}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
