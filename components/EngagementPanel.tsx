"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/AppShell";
import { CommentIcon, KudosIcon } from "@/components/Icons";
import { formatDay } from "@/lib/format";
import type { AthleteMini, CommentDTO } from "@/lib/types";

export function EngagementPanel({
  activityId,
  signedIn,
  viewerId,
  initialKudos,
  initialComments,
  initialLiked,
  initialKudosCount,
}: {
  activityId: string;
  signedIn: boolean;
  viewerId: string;
  initialKudos: AthleteMini[];
  initialComments: CommentDTO[];
  initialLiked: boolean;
  initialKudosCount: number;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [kudosCount, setKudosCount] = useState(initialKudosCount);
  const [kudos, setKudos] = useState(initialKudos);
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleKudos() {
    if (!signedIn) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/activities/${activityId}/kudos`, { method: "POST" });
      const data = (await response.json()) as {
        error?: string;
        liked?: boolean;
        kudosCount?: number;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not update kudos");
        return;
      }
      setLiked(Boolean(data.liked));
      setKudosCount(data.kudosCount ?? 0);
      const list = await fetch(`/api/activities/${activityId}/kudos`);
      if (list.ok) {
        const payload = (await list.json()) as { kudos: AthleteMini[] };
        setKudos(payload.kudos);
      }
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function addComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/activities/${activityId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = (await response.json()) as { error?: string; comments?: CommentDTO[] };
      if (!response.ok || !data.comments) {
        setError(data.error ?? "Could not add the comment");
        return;
      }
      setComments(data.comments);
      setBody("");
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeComment(commentId: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/activities/${activityId}/comments/${commentId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not remove the comment");
        return;
      }
      setComments((current) => current.filter((comment) => comment.id !== commentId));
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-mist bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Kudos</h2>
          <span className="num text-sm text-muted">{kudosCount} given</span>
        </div>
        <button
          type="button"
          onClick={toggleKudos}
          disabled={!signedIn || busy}
          aria-pressed={liked}
          className={`mt-4 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
            liked ? "border-clay bg-clay/10 text-clay" : "border-mist text-ink hover:border-clay"
          }`}
        >
          <KudosIcon className="h-4 w-4" />
          {liked ? "Kudos given" : "Give kudos"}
        </button>
        {!signedIn && <p className="mt-2 text-xs text-muted">Sign in to give kudos.</p>}
        {kudos.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No kudos yet. Be the first to acknowledge the work.</p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-2">
            {kudos.map((athlete) => (
              <li key={athlete.id}>
                <Link href={`/athletes/${athlete.id}`} title={athlete.name}>
                  <Avatar hue={athlete.avatarHue} name={athlete.name} size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-mist bg-card p-5">
        <h2 className="text-base font-semibold text-ink">Conversation</h2>
        <p className="text-xs text-muted">{comments.length} comments · newest last</p>
        {comments.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No comments yet. Leave a note about the session.</p>
        ) : (
          <ul className="mt-4 max-h-72 space-y-3 overflow-auto">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-md border border-mist px-3 py-2">
                <div className="flex items-center gap-2">
                  <Avatar hue={comment.author.avatarHue} name={comment.author.name} size="sm" />
                  <Link href={`/athletes/${comment.author.id}`} className="text-sm font-semibold text-ink hover:text-pine">
                    {comment.author.name}
                  </Link>
                  <span className="text-xs text-muted">{formatDay(comment.createdAt)}</span>
                  {comment.canDelete && (
                    <button
                      type="button"
                      onClick={() => removeComment(comment.id)}
                      disabled={busy}
                      className="ml-auto text-xs text-muted hover:text-clay disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-6 text-muted">{comment.body}</p>
              </li>
            ))}
          </ul>
        )}
        {signedIn ? (
          <form onSubmit={addComment} className="mt-4 flex gap-2">
            <label htmlFor="comment-body" className="sr-only">Write a comment</label>
            <input
              id="comment-body"
              value={body}
              maxLength={500}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Add a comment…"
              className="w-full rounded-md border border-mist bg-white px-3 py-2 text-sm outline-none focus:border-pine"
            />
            <button type="submit" disabled={busy || !body.trim()} className="rounded-md bg-pine px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <CommentIcon className="h-4 w-4" />
              <span className="sr-only">Post comment</span>
            </button>
          </form>
        ) : (
          <p className="mt-4 text-xs text-muted">Sign in to join the conversation.</p>
        )}
        {error && <p role="alert" className="mt-3 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}
        {viewerId && <span className="sr-only">Signed in as {viewerId}</span>}
      </div>
    </section>
  );
}
