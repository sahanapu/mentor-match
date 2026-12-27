import { Avatar } from "../ui/Avatar";

export function MentorPortrait({
  photo,
  name,
}: {
  photo: string;
  name: string;
}) {
  return photo ? (
    <img className="mentor-portrait" src={photo} alt={name} />
  ) : (
    <Avatar name={name} />
  );
}
