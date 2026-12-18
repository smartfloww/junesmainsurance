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
  const [message, setMessage] = useState<string | null>(null);

  function toggleStatus() {
    if (pending) return;
    const next = status === "published" ? "draft" : "published";
    startTransition(async () => {
      const result = await setBlogPostStatus(postId, next);
      if (!result.ok) setMessage(result.message);
      else router.refresh();
    });
  }

  function remove() {
    if (pending) return;
    startTransition(async () => {
      const result = await deleteBlogPost(postId);
      if (!result.ok) {
        setMessage(result.message);
        setConfirming(false);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {message ? <small className="field-error">{message}</small> : null}
      <button
        type="button"
        className="button button-secondary button-small"
        disabled={pending}
        onClick={toggleStatus}
      >
        {status === "published" ? (pending ? "Working…" : "Unpublish") : "Publish"}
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
