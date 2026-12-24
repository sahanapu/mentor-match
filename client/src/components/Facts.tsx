type FactsProps = {
  facts: [label: string, value: string][];
  /** Space and lines around the row. The default suits the top of a detail page. */
  className?: string;
};

/** Label and value pairs in a row. */
export function Facts({ facts, className = 'mt-6 border-y border-line py-4' }: FactsProps) {
  return (
    <dl className={`flex flex-wrap gap-x-10 gap-y-4 ${className}`}>
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
