import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Avatar } from "../ui/Avatar";
import { Problem } from "../ui/Problem";

const SIZE = 240;

/** Crop a picture to a small square, so the whole directory loads fast. */
export async function shrink(file: File, logo = false) {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error("Choose a JPG, PNG or WebP picture.");
  });
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  if (logo) {
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    const scale = SIZE / Math.max(picture.width, picture.height);
    const w = picture.width * scale,
      h = picture.height * scale;
    ctx.drawImage(picture, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
  } else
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
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}

export function PhotoPicker({ onBusy }: { onBusy?: (value: boolean) => void }) {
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
            if (file) {
              onBusy?.(true);
              void run(async () =>
                setPhoto({ photo: await shrink(file) }),
              ).finally(() => onBusy?.(false));
            }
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
