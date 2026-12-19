"use client";

// Per-post row controls: publish/unpublish, edit link, delete with confirm.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteBlogPost, setBlogPostStatus } from "./actions";

export default function BlogListRow({
  postId,
  status,
}: {
  postId: string;
  status: "draft" | "published";
  slug: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function toggleStatus() {
    if (pending) return;
    const next = status === "published" ? "draft" : "published";
    setMessage(null);
    startTransition(async () => {
      const result = await setBlogPostStatus(postId, next);
      setMessage({
        ok: result.ok,
        text: result.ok ? (next === "published" ? "Post published." : "Post moved to drafts.") : result.message,
      });
      if (result.ok) router.refresh();
    });
  }

  function remove() {
    if (pending) return;
    startTransition(async () => {
      const result = await deleteBlogPost(postId);
      if (!result.ok) {
        setMessage({ ok: false, text: result.message });
        setConfirming(false);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="admin-list-controls" aria-busy={pending}>
      {message ? (
        <small className={`admin-action-status${message.ok ? "" : " is-error"}`} role="status">
          {message.text}
        </small>
      ) : null}
      <button
        type="button"
        className="button button-secondary button-small"
        disabled={pending}
        onClick={toggleStatus}
      >
        {pending ? "Updating…" : status === "published" ? "Unpublish" : "Publish"}
      </button>
      <Link className="button button-secondary button-small" href={`/admin/blog/${postId}`}>
        Edit
      </Link>
      {confirming ? (
        <>
          <button
            type="button"
            className="button button-danger button-small"
            disabled={pending}
            onClick={remove}
          >
            {pending ? "Deleting…" : "Confirm delete"}
          </button>
          <button
            type="button"
            className="button button-secondary button-small"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          className="button button-danger button-small"
          onClick={() => setConfirming(true)}
        >
          Delete
        </button>
      )}
    </div>
  );
}
