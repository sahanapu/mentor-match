/** The community board. Everyone signed in can read, post and reply. */
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { ForumPost } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { Go, go, useQuery } from "../lib/query";
import { ms, showSoon } from "../lib/time";
import { say } from "../lib/toast";
import { Avatar } from "../ui/Avatar";
import { Modal } from "../ui/Modal";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Report } from "../ui/Report";
import { Find } from "./Tools";

export function Discussions({ tabs }: { tabs: ReactNode }) {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const [text, setText] = useState("");
  const [field, setField] = useState("");
  const [writing, setWriting] = useState(query.get("new") === "1");
  const id = query.id("item");
  const picked = live.posts.find((p) => p.id === id);
  if (picked) return <Discussion post={picked} />;
  const fields = [...new Set(live.posts.map((p) => p.field))].sort();
  const rows = live.posts
    .filter((p) => !field || p.field === field)
    .filter((p) =>
      [p.title, p.body, p.field, live.nameOf(p.authorId)]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return (
    <>
      <div className="tools flex">
        {tabs}
        <Find placeholder="Search discussions" value={text} change={setText} />
        <select
          aria-label="Industry"
          value={field}
          onChange={(e) => setField(e.target.value)}
        >
          <option value="">All industries</option>
          {fields.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button onClick={() => setWriting(true)}>
          <Plus /> New discussion
        </button>
      </div>
      {id !== undefined && (
        <p className="notice">That discussion was removed.</p>
      )}
      {rows.length > 0 && (
        <div className="events">
          {rows.map((p) => {
            const count = live.replies.filter((r) => r.postId === p.id).length;
            return (
              <Go key={String(p.id)} className="event post" to={{ item: p.id }}>
                <Avatar
                  name={live.nameOf(p.authorId)}
                  photo={live.profileOf(p.authorId)?.photoUrl}
                />
                <div>
                  <small>
                    {p.field} · {live.nameOf(p.authorId)}
                  </small>
                  <h2>{p.title}</h2>
                  <p>{p.body.slice(0, 160)}</p>
                </div>
                <div>
                  <b>
                    {count} {count === 1 ? "reply" : "replies"}
                  </b>
                  <p>{showSoon(p.createdAt, now)}</p>
                  <span className="dark">
                    Read <ArrowUpRight />
                  </span>
                </div>
              </Go>
            );
          })}
        </div>
      )}
      {!rows.length && (
        <p className="blank">
          {live.posts.length
            ? "Nothing matches. Clear your search to see every discussion."
            : "Nobody has posted yet. Ask a question or look for a teammate."}
        </p>
      )}
      {writing && (
        <Modal close={() => setWriting(false)}>
          <PostForm done={() => setWriting(false)} />
        </Modal>
      )}
    </>
  );
}

function PostForm({ done }: { done: () => void }) {
  const { profile } = useMember();
  const create = useReducer(reducers.createPost);
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () =>
            create({
              title: String(form.get("title")),
              field: String(form.get("field")),
              body: String(form.get("body")),
            }),
          () => {
            say("Discussion posted.");
            done();
          },
        );
      }}
    >
      <h2>New discussion</h2>
      <label>
        Title
        <input
          name="title"
          required
          minLength={5}
          maxLength={120}
          placeholder="Looking for a design partner"
        />
      </label>
      <label>
        Industry
        <input
          name="field"
          required
          minLength={2}
          maxLength={60}
          defaultValue={profile.field}
        />
      </label>
      <label>
        What do you want to say?
        <textarea
          name="body"
          rows={6}
          required
          minLength={10}
          maxLength={2000}
        />
      </label>
      <small>
        Everyone on Atria can read this. Leave out your address, phone number
        and passwords.
      </small>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        Post
      </button>
    </form>
  );
}

function Discussion({ post }: { post: ForumPost }) {
  const live = useMember();
  const now = useNow();
  const reply = useReducer(reducers.createReply);
  const remove = useReducer(reducers.deletePost);
  const { busy, error, run } = useAction();
  const [sure, setSure] = useState(false);
  const mine = post.authorId === live.me.id;
  const replies = live.replies
    .filter((r) => r.postId === post.id)
    .sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
  return (
    <>
      <Go className="crumb" to={{}}>
        All discussions
      </Go>
      <div className="narrow stack">
        <div className="pane">
          <small>
            {post.field} · <PersonLink id={post.authorId} /> ·{" "}
            {showSoon(post.createdAt, now)}
          </small>
          <h2>{post.title}</h2>
          <p>{post.body}</p>
          {!mine ? (
            <Report kind="Post" id={post.id} />
          ) : sure ? (
            <div className="flex">
              <button
                disabled={busy}
                onClick={() =>
                  void run(
                    () => remove({ postId: post.id }),
                    () => {
                      say("Discussion deleted.");
                      go({});
                    },
                  )
                }
              >
                Delete it and its replies
              </button>
              <button onClick={() => setSure(false)}>Keep it</button>
            </div>
          ) : (
            <button className="quiet" onClick={() => setSure(true)}>
              Delete
            </button>
          )}
        </div>
        {replies.map((r) => (
          <div className="pane" key={String(r.id)}>
            <small>
              <PersonLink id={r.authorId} /> · {showSoon(r.createdAt, now)}
            </small>
            <p>{r.body}</p>
            {r.authorId !== live.me.id && <Report kind="Reply" id={r.id} />}
          </div>
        ))}
        <form
          className="pane"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const body = String(new FormData(form).get("body"));
            void run(
              () => reply({ postId: post.id, body }),
              () => form.reset(),
            );
          }}
        >
          <label>
            Your reply
            <textarea name="body" rows={3} required maxLength={1000} />
          </label>
          <Problem text={error} />
          <button className="dark" disabled={busy}>
            Reply
          </button>
        </form>
      </div>
    </>
  );
}
