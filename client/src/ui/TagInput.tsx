import {inappropriate,moderationMessage} from "../lib/moderation";
import { useId, useState } from "react";
import { addTags, MAX_TAGS as MAX } from "../lib/tags";

/** Type a word and press Enter or comma to add it. Click one to remove it. */
export function TagInput({
  label,
  hint,
  value,
  known,
  change,
}: {
  label: string;
  hint: string;
  value: string[];
  known: string[];
  change: (value: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  function add(entry: string) {
    if(entry.split(",").some(inappropriate)){setText(entry);return}
    change(addTags(value, entry.split(",")));
    setText("");
  }
  return (
    <div className="tagInput">
      <label>
        {label}
        <input
          value={text}
          list={id}
          maxLength={40}
          placeholder={
            value.length < MAX ? hint : "That's the most you can add"
          }
          disabled={value.length >= MAX}
          onChange={(e) =>
            e.target.value.endsWith(",")
              ? add(e.target.value)
              : setText(e.target.value)
          }
          onKeyDown={(e) => {
            if (e.key === "Enter" && text.trim()) {
              e.preventDefault();
              add(text);
            }
          }}
          onBlur={() => text.trim() && add(text)}
        />
      </label>
      {text.split(",").some(inappropriate)&&<small role="alert" className="problem">{moderationMessage}</small>}
      <datalist id={id}>
        {known
          .filter((name) => !value.includes(name))
          .slice(0, 60)
          .map((name) => (
            <option key={name} value={name} />
          ))}
      </datalist>
      {value.length > 0 && (
        <div className="tagList">
          {value.map((name) => (
            <button
              type="button"
              key={name}
              aria-label={"Remove " + name}
              onClick={() => change(value.filter((other) => other !== name))}
            >
              {name} ×
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
