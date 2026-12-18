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
  const [message, setMessage] = useState<string | null>(null);

  function move(direction: "up" | "down") {
    if (pending) return;
    startTransition(async () => {
      const result = await movePlan(planId, direction);
      if (!result.ok) setMessage(result.message);
      else router.refresh();
    });
  }

  function remove() {
    if (pending) return;
    startTransition(async () => {
      const result = await deletePlan(planId);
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
        disabled={pending || isFirst}
        onClick={() => move("up")}
      >
        ↑ Up
      </button>
      <button
        type="button"
        className="button button-secondary button-small"
        disabled={pending || isLast}
        onClick={() => move("down")}
      >
        ↓ Down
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
