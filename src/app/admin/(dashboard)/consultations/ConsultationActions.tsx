"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ConsultationStatus } from "@/lib/types";
import { updateConsultationStatus } from "./actions";

type FinalStatus = Exclude<ConsultationStatus, "New">;

const COPY: Record<FinalStatus, string> = {
  Contacted: "Are you sure you want to mark this consultation request as contacted?",
  Cancelled: "Are you sure you want to cancel this consultation request?",
};

export default function ConsultationActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [target, setTarget] = useState<FinalStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const backButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!target) return;
    backButton.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) setTarget(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [target, pending]);

  function confirm() {
    if (!target || pending) return;
    const nextStatus = target;
    setError(null);
    startTransition(async () => {
      const result = await updateConsultationStatus(requestId, nextStatus);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setTarget(null);
      router.refresh();
    });
  }

  return (
    <>
      <div className="consultation-actions">
        <button className="button button-primary button-small" type="button" onClick={() => setTarget("Contacted")}>
          Contact
        </button>
        <button className="button button-danger button-small" type="button" onClick={() => setTarget("Cancelled")}>
          Cancel
        </button>
      </div>
      {error ? <small className="field-error" role="alert">{error}</small> : null}
      {target ? (
        <div className="confirm-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !pending) setTarget(null);
        }}>
          <section
            aria-labelledby="consultation-confirm-title"
            aria-describedby="consultation-confirm-copy"
            aria-modal="true"
            className="confirm-dialog"
            role="alertdialog"
          >
            <span className="confirm-kicker">Confirm request update</span>
            <h2 id="consultation-confirm-title">{target === "Contacted" ? "Mark as contacted?" : "Cancel this request?"}</h2>
            <p id="consultation-confirm-copy">{COPY[target]}</p>
            {error ? <p className="field-error" role="alert">{error}</p> : null}
            <div className="confirm-actions">
              <button ref={backButton} className="button button-secondary" type="button" disabled={pending} onClick={() => setTarget(null)}>
                Go Back
              </button>
              <button className={`button ${target === "Cancelled" ? "button-danger" : "button-primary"}`} type="button" disabled={pending} onClick={confirm}>
                {pending ? "Saving…" : "Confirm"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
