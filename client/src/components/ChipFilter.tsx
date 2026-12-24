type ChipFilterProps = {
  label: string;
  options: string[];
  picked: string[];
  onChange: (picked: string[]) => void;
};

/** A group of on/off buttons. Any number can be on. */
export function ChipFilter({ label, options, picked, onChange }: ChipFilterProps) {
  const toggle = (option: string) =>
    onChange(picked.includes(option) ? picked.filter((p) => p !== option) : [...picked, option]);

  return (
    <fieldset>
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = picked.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(option)}
              className={`h-11 rounded-control border px-3 transition-colors duration-150 lg:h-9 ${isOn ? 'border-primary bg-primary text-white hover:bg-primary-hover' : 'border-line-strong bg-white hover:border-ink'}`}
            >
              <span className="inline-block first-letter:uppercase">{option}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
