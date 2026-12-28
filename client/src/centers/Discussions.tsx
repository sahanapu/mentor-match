/** The community board. Everyone signed in can read, post and reply. */
import { useState, type ReactNode } from "react";
import { Heart, MessageCircle, Plus, ArrowLeft } from "lucide-react";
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
import { examples } from "./forumSamples";
import "./forum.css";
import { Find } from "./Tools";

// Keep replies to a participant beside their most recent comment.
function threaded<T extends { body: string }>(
  rows: T[],
  name: (row: T) => string,
) {
  const groups: { row: T; index: number; followup: boolean }[][] = [];
  const parents = new Map<string, number>();
  rows.forEach((row, index) => {
    const target = row.body.startsWith("@")
      ? [...parents.keys()].find((person) =>
          row.body.startsWith("@" + person + " "),
        )
      : undefined;
    const parent = target === undefined ? undefined : parents.get(target);
    const group = parent ?? groups.length;
    if (parent === undefined) groups.push([]);
    groups[group].push({ row, index, followup: parent !== undefined });
    parents.set(name(row), group);
  });
  return groups.flat();
}

export function Discussions({ tabs }: { tabs: ReactNode }) {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const [text, setText] = useState("");
  const [field, setField] = useState("");
  const [writing, setWriting] = useState(query.get("new") === "1");
  const id = query.id("item");
  const picked = live.posts.find((p) => p.id === id);

  const fields = [
    ...new Set([...live.posts, ...examples].map((p) => p.field)),
  ].sort();
  const [popular, setPopular] = useState(false);
  const example = examples.find((t) => t.key === query.get("example"));
  const storageKey = "atria-forum-v1-" + live.me.id;
  const [local] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    } catch {
      return {};
    }
  });
  const [target, setTarget] = useState("");
  const replyStarter = useReducer(reducers.createReply);
  const { busy: posting, error: warning, run: submitReply } = useAction();
  const starterId = (key: string) => 9000000000000000n + BigInt(key);
  const byPost = new Map<bigint, (typeof live.replies)[number][]>();
  for (const reply of live.replies) {
    const list = byPost.get(reply.postId) ?? [];
    list.push(reply);
    byPost.set(reply.postId, list);
  }
  for (const list of byPost.values()) list.sort((a, b) => Number(a.id - b.id));
  function activity(id: bigint, at: number, date = "Starter") {
    const replies = byPost.get(id) ?? [];
    const last = replies.at(-1);
    return {
      count: replies.length,
      at: last ? ms(last.createdAt) : at,
      date: last ? "Reply · " + showSoon(last.createdAt, now) : date,
    };
  }
  const rows = [
    ...live.posts.map((p) => ({
      ...p,
      key: "live-" + p.id,
      to: { tab: "forum", item: p.id },
      author: {
        name: live.nameOf(p.authorId),
        photo: live.profileOf(p.authorId)?.photoUrl,
        role: "Member",
      },
      ...activity(p.id, ms(p.createdAt), showSoon(p.createdAt, now)),
    })),
    ...examples.map((p) => {
      const info = activity(starterId(p.key), -Number(p.key));
      return {
        ...p,
        ...info,
        to: { tab: "forum", example: p.key },
        count: p.replies.length + info.count,
      };
    }),
  ];
  const related = (topic: string) => (
    <aside className="forum-side">
      <h3>More discussions</h3>
      {rows
        .filter((r) => r.title !== topic)
        .slice(0, 4)
        .map((r) => (
          <Go key={r.key} to={r.to}>
            <small>{r.field}</small>
            <strong>{r.title}</strong>
          </Go>
        ))}
    </aside>
  );
  if (picked)
    return (
      <div className="forum-layout">
        <div>
          <Discussion post={picked} />
        </div>
        {related(picked.title)}
      </div>
    );
  if (example) {
    const replies = [
      ...example.replies,
      ...(byPost.get(starterId(example.key)) ?? []).map((r) => ({
        body: r.body,
        replyId: r.id,
        authorId: r.authorId,
        author: {
          name: live.nameOf(r.authorId),
          role: "Member",
          photo: live.profileOf(r.authorId)?.photoUrl ?? "",
        },
      })),
      ...(local[example.key] ?? []).map((body) => ({
        body,
        author: {
          name: live.profile.displayName,
          role: "You · Local draft",
          photo: live.profile.photoUrl,
        },
      })),
    ];
    return (
      <div className="forum-layout">
        <div className="forum-paper">
          <Go className="back" to={{ tab: "forum" }}>
            <ArrowLeft />
            All discussions
          </Go>
          <article>
            <Byline author={example.author} />
            <h2>{example.title}</h2>
            <p>{example.body}</p>
            <small>{example.field} · Discussion starter</small>
          </article>
          <h3>Replies ({replies.length})</h3>
          {threaded(replies, (r) => r.author.name).map(
            ({ row: r, index: i, followup: nested }) => {
              const followup =
                i === 2 &&
                i < example.replies.length &&
                r.author.name === example.author.name;
              return (
                <article
                  className={
                    "forum-reply" + (followup || nested ? " followup" : "")
                  }
                  key={i}
                >
                  <Byline author={r.author} />
                  <p>{r.body}</p>
                  {"replyId" in r &&
                    typeof r.replyId === "bigint" &&
                    "authorId" in r &&
                    r.authorId !== live.me.id && (
                      <Report kind="Reply" id={r.replyId} />
                    )}
                  <ReplyActions
                    id={storageKey + "-" + example.key + "-" + i}
                    respond={() => setTarget(r.author.name)}
                  />
                </article>
              );
            },
          )}
          {target && (
            <button onClick={() => setTarget("")}>Cancel reply</button>
          )}
          <form
            id="forum-response"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const body = String(new FormData(form).get("body")).trim();
              if (!body) return;
              void submitReply(
                () =>
                  replyStarter({
                    postId: starterId(example.key),
                    body: target ? "@" + target + " " + body : body,
                  }),
                () => {
                  setTarget("");
                  form.reset();
                },
              );
            }}
          >
            <label>
              {target ? "Reply to " + target : "Your reply"}
              <textarea name="body" rows={3} required maxLength={1000} />
            </label>
            <Problem text={warning} />
            <div className="flex">
              <small>Visible to members.</small>
              <button disabled={posting} className="dark">
                Reply
              </button>
            </div>
          </form>
        </div>
        {related(example.title)}
      </div>
    );
  }
  const filtered = rows
    .filter((p) => !field || p.field === field)
    .filter((p) =>
      [p.title, p.body, p.field, p.author.name]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) => (popular ? b.count - a.count : 0) || b.at - a.at);
  return (
    <>
      <div className="tools flex">
        {tabs}
        <select
          aria-label="Sort posts"
          value={popular ? "top" : "new"}
          onChange={(e) => setPopular(e.target.value === "top")}
        >
          <option value="new">Newest</option>
          <option value="top">Most discussed</option>
        </select>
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
      <div className="forum-layout">
        <div className="forum-feed">
          {filtered.map((p) => (
            <Go key={p.key} className="forum-paper" to={p.to}>
              <Byline author={p.author} />
              <h2>{p.title}</h2>
              <p>{p.body}</p>
              <footer>
                <span>{p.field}</span>
                <small>{p.date}</small>
                <b>
                  <MessageCircle />
                  {p.count} {p.count === 1 ? "reply" : "replies"}
                </b>
              </footer>
            </Go>
          ))}
          {!filtered.length && (
            <p className="blank">No discussions match your search.</p>
          )}
        </div>
        <aside className="forum-side">
          <h3>Most discussed</h3>
          {[...rows]
            .sort((a, b) => b.count - a.count)
            .slice(0, 3)
            .map((r) => (
              <Go key={r.key} to={r.to}>
                <small>
                  {r.author.name} · {r.count} replies
                </small>
                <strong>{r.title}</strong>
              </Go>
            ))}
          {live.role !== "Mentor" && <h3>Mentors in the forum</h3>}
          {live.role !== "Mentor" &&
            examples.slice(0, 5).map((t) => (
              <a key={t.key} href={"/centers/mentorship?sample=demo-" + t.key}>
                <Byline author={t.replies[0].author} />
              </a>
            ))}
        </aside>
      </div>
      {writing && (
        <Modal close={() => setWriting(false)}>
          <PostForm done={() => setWriting(false)} />
        </Modal>
      )}
    </>
  );
}

function Byline({
  author,
}: {
  author: { name: string; photo?: string; role: string };
}) {
  return (
    <div className="forum-author">
      <Avatar name={author.name} photo={author.photo} />
      <div>
        <strong>{author.name}</strong>
        <small>{author.role}</small>
      </div>
    </div>
  );
}

function ReplyActions({ id, respond }: { id: string; respond: () => void }) {
  const [liked, setLiked] = useState(
    () => localStorage.getItem(id) === "liked",
  );
  return (
    <div className="reply-actions">
      <button
        aria-label="Like reply"
        aria-pressed={liked}
        onClick={() => {
          if (liked) localStorage.removeItem(id);
          else localStorage.setItem(id, "liked");
          setLiked(!liked);
        }}
      >
        <Heart fill={liked ? "currentColor" : "none"} />
        {liked ? "Liked" : "Like"}
      </button>
      <button
        onClick={() => {
          respond();
          document
            .querySelector<HTMLTextAreaElement>("#forum-response textarea")
            ?.focus();
        }}
      >
        Reply
      </button>
    </div>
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
  const [target, setTarget] = useState("");
  const [sure, setSure] = useState(false);
  const mine = post.authorId === live.me.id;
  const replies = live.replies
    .filter((r) => r.postId === post.id)
    .sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
  return (
    <>
      <Go className="crumb" to={{ tab: "forum" }}>
        All discussions
      </Go>
      <div className="forum-paper live-thread">
        <div className="pane">
          <small>
            {post.field} ·{" "}
            <Avatar
              name={live.nameOf(post.authorId)}
              photo={live.profileOf(post.authorId)?.photoUrl}
            />{" "}
            <PersonLink id={post.authorId} /> · {showSoon(post.createdAt, now)}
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
                      go({ tab: "forum" });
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
        {threaded(replies, (r) => live.nameOf(r.authorId)).map(
          ({ row: r, followup }) => (
            <article
              className={"forum-reply" + (followup ? " followup" : "")}
              key={String(r.id)}
            >
              <small>
                <Avatar
                  name={live.nameOf(r.authorId)}
                  photo={live.profileOf(r.authorId)?.photoUrl}
                />{" "}
                <PersonLink id={r.authorId} /> · {showSoon(r.createdAt, now)}
              </small>
              <p>{r.body}</p>
              <ReplyActions
                id={"forum-like-" + live.me.id + "-" + r.id}
                respond={() => setTarget(live.nameOf(r.authorId))}
              />
              {r.authorId !== live.me.id && <Report kind="Reply" id={r.id} />}
            </article>
          ),
        )}
        {target && (
          <button onClick={() => setTarget("")}>
            Cancel reply to {target}
          </button>
        )}
        <form
          id="forum-response"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const body = String(new FormData(form).get("body"));
            void run(
              () =>
                reply({
                  postId: post.id,
                  body: target ? "@" + target + " " + body : body,
                }),
              () => {
                form.reset();
                setTarget("");
              },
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
