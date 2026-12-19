"use client";

// Per-plan row controls: move up/down, edit link, delete with confirmation.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePlan, movePlan } from "./actions";

export default function PlanListRow({
  planId,
  isFirst,
  isLast,
}: {
  planId: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [movingDirection, setMovingDirection] = useState<"up" | "down" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function move(direction: "up" | "down") {
    if (pending) return;
    setMovingDirection(direction);
    setMessage(null);
    startTransition(async () => {
      const result = await movePlan(planId, direction);
      setMovingDirection(null);
      setMessage({
        ok: result.ok,
        text: result.ok ? `Moved ${direction}.` : result.message,
      });
      if (result.ok) router.refresh();
    });
  }

  function remove() {
    if (pending) return;
    startTransition(async () => {
      const result = await deletePlan(planId);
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
        disabled={pending || isFirst}
        aria-label="Move plan up"
        onClick={() => move("up")}
      >
        {movingDirection === "up" ? "Moving…" : "↑ Up"}
      </button>
      <button
        type="button"
        className="button button-secondary button-small"
        disabled={pending || isLast}
        aria-label="Move plan down"
        onClick={() => move("down")}
      >
        {movingDirection === "down" ? "Moving…" : "↓ Down"}
      </button>
      <Link className="button button-secondary button-small" href={`/admin/plans/${planId}`}>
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
