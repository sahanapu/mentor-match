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
  const names = name
    .replace(/^(Dr|Prof)\.? /, "")
    .split(" ")
    .filter(Boolean);
  const initials = (
    names.length > 1 ? [names[0], names[names.length - 1]] : names
  )
    .map((word) => word[0].toUpperCase())
    .join("");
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
      {!photo && initials}
    </span>
  );
}
