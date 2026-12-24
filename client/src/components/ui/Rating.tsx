import { Star } from 'lucide-react';

/** The server stores 4.8 as 48, and 0 means nobody has left a review yet. */
export function Rating({ x10 }: { x10: number }) {
  if (x10 === 0) return <>No reviews yet</>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star aria-hidden="true" className="size-4 fill-primary text-primary" />
      {(x10 / 10).toFixed(1)} <span className="sr-only">out of 5</span>
    </span>
  );
}
