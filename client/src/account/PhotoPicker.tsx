import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Avatar } from "../ui/Avatar";
import { Problem } from "../ui/Problem";

const SIZE = 240;

/** Crop a picture to a small square, so the whole directory loads fast. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error("Choose a JPG, PNG or WebP picture.");
  });
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  canvas
    .getContext("2d")!
    .drawImage(
      picture,
      (picture.width - side) / 2,
      (picture.height - side) / 2,
      side,
      side,
      0,
      0,
      SIZE,
      SIZE,
    );
  return canvas.toDataURL("image/jpeg", 0.75);
}

export function PhotoPicker() {
  const { profile } = useMember();
  const setPhoto = useReducer(reducers.setPhoto);
  const { busy, error, run } = useAction();
  return (
    <div className="photoPicker">
      <Avatar
        className="face"
        name={profile.displayName}
        photo={profile.photoUrl}
      />
      <label className="pick">
        {busy ? "Saving…" : profile.photoUrl ? "Change photo" : "Add a photo"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file)
              void run(async () => setPhoto({ photo: await shrink(file) }));
            e.target.value = "";
          }}
        />
      </label>
      {profile.photoUrl && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => setPhoto({ photo: "" }))}
        >
          Remove
        </button>
      )}
      <Problem text={error} />
    </div>
  );
}
