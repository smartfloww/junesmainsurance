"use client";

// Status dropdown that saves immediately when changed, with an optimistic
// label while the server confirms.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateConsultationStatus } from "./actions";
import type { ConsultationStatus } from "@/lib/types";

const STATUSES: ConsultationStatus[] = ["New", "Contacted", "Cancelled"];

function badgeClass(status: ConsultationStatus): string {
  if (status === "New") return "badge badge-new";
  if (status === "Contacted") return "badge badge-contacted";
  return "badge badge-cancelled";
}

export default function StatusSelect({
  requestId,
  current,
}: {
  requestId: string;
  current: ConsultationStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ConsultationStatus>(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleChange(next: ConsultationStatus) {
    const previous = status;
    setStatus(next); // optimistic
    setError(null);
    startTransition(async () => {
      const result = await updateConsultationStatus(requestId, next);
      if (!result.ok) {
        setStatus(previous);
        setError(result.message);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div>
      <select
        className="status-select"
        value={status}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value as ConsultationStatus)}
        aria-label="Request status"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <div style={{ marginTop: 6 }}>
        <span className={badgeClass(status)}>{status}</span>
      </div>
      {error ? (
        <small className="field-error" role="alert">
          {error}
        </small>
      ) : null}
    </div>
  );
}
