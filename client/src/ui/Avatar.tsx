/** "AC" for Alexandra Chen. A title such as "Dr." doesn't count. */
export function initialsOf(name: string) {
  const names = name
    .replace(/^(Dr|Prof)\.? /, "")
    .split(" ")
    .filter(Boolean);
  return (names.length > 1 ? [names[0], names[names.length - 1]] : names)
    .map((word) => word[0].toUpperCase())
    .join("");
}

/** A person's photo, or their initials when they have none. */
export function Avatar({
  name,
  photo = "",
  className = "portrait",
}: {
  name: string;
  photo?: string;
  className?: "portrait" | "face";
}) {
  return (
    <span
      aria-hidden
      className={className + (photo ? "" : " initials")}
      style={
        photo
          ? {
              backgroundImage: `url(${JSON.stringify(photo)})`,
              backgroundSize: "cover",
              backgroundPosition: "50% 20%",
            }
          : undefined
      }
    >
      {!photo && initialsOf(name)}
    </span>
  );
}
