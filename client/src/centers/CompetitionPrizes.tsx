const places = ["First place", "Second place", "Third place"];

// Existing competitions store a single freeform award. Multi-place awards use
// labeled lines in the same field so those competitions still display as before.
export function readPrizes(text: string): string[] {
  if (!text.startsWith(places[0] + ": ")) return [text];
  return places.map((place) => {
    const prefix = place + ": ";
    return (
      text
        .split("\n")
        .find((line) => line.startsWith(prefix))
        ?.slice(prefix.length) ?? ""
    );
  });
}

export function writePrizes(values: string[]): string {
  const prizes = values.map((value) => value.trim());
  if (!prizes[1] && !prizes[2]) return prizes[0];
  return prizes
    .map((value, index) => (value ? places[index] + ": " + value : ""))
    .filter(Boolean)
    .join("\n");
}

export function PrizeList({
  prizes,
  preview = false,
  winners,
}: {
  prizes: string[];
  preview?: boolean;
  winners?: (string | undefined)[];
}) {
  return (
    <dl className="prizes" aria-label={preview ? "Prize preview" : "Prizes"}>
      {places.map((place, index) => {
        const prize = prizes[index];
        const winner = winners?.[index];
        if (!preview && !prize && !winner) return null;
        return (
          <div key={place}>
            <dt>{place}</dt>
            <dd>
              {winner && <b>{winner}</b>}
              {prize || (preview ? "No prize listed" : "Placement badge")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
