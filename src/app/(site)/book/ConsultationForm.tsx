"use client";

// The five-field consultation form. Client-side validation mirrors the
// server schema for instant feedback, and the server action re-validates
// authoritatively. The submit button is disabled while pending to prevent
// duplicate submissions.

import { useActionState, useEffect, useRef, useState } from "react";
import { submitConsultationRequest } from "./actions";
import { consultationFormSchema } from "@/lib/validation";

interface FormState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  /** Changes after a successful submit so the form remounts empty. */
  resetToken?: number;
}

const INITIAL_STATE: FormState = { ok: false, message: "" };

export default function ConsultationForm() {
  const successDialogRef = useRef<HTMLDialogElement>(null);
  const [dismissedResetToken, setDismissedResetToken] = useState<number | null>(null);
  const [state, formAction, pending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      const raw = {
        fullName: String(formData.get("fullName") ?? ""),
        dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
        mobileNumber: String(formData.get("mobileNumber") ?? ""),
        email: String(formData.get("email") ?? ""),
        purposeOfInsurance: String(formData.get("purposeOfInsurance") ?? ""),
      };

      // Instant client-side feedback using the shared schema.
      const parsed = consultationFormSchema.safeParse(raw);
      if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "");
          if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
        }
        return {
          ok: false,
          message: "Please review the highlighted fields.",
          fieldErrors,
        };
      }

      const result = await submitConsultationRequest(raw);
      return {
        ok: result.ok,
        message: result.message,
        fieldErrors: undefined,
        // Remounts the form (empty fields) after success.
        resetToken: result.ok ? Date.now() : undefined,
      };
    },
    INITIAL_STATE
  );

  const successVisible = state.ok && state.resetToken !== dismissedResetToken;

  useEffect(() => {
    const dialog = successDialogRef.current;
    if (!dialog) return;

    if (successVisible && !dialog.open) dialog.showModal();
    if (!successVisible && dialog.open) dialog.close();
  }, [successVisible]);

  return (
    <>
      <form className="consult-form" action={formAction} key={state.resetToken ?? "form"}>
      <div className="field-row">
        <div className="form-field">
          <label htmlFor="cf-name">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="cf-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
          />
          {state.fieldErrors?.fullName ? (
            <small className="field-error">{state.fieldErrors.fullName}</small>
          ) : null}
        </div>
        <div className="form-field">
          <label htmlFor="cf-dob">
            Date of Birth <span aria-hidden="true">*</span>
          </label>
          <input
            id="cf-dob"
            name="dateOfBirth"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            aria-invalid={Boolean(state.fieldErrors?.dateOfBirth)}
          />
          {state.fieldErrors?.dateOfBirth ? (
            <small className="field-error">{state.fieldErrors.dateOfBirth}</small>
          ) : null}
        </div>
      </div>

      <div className="field-row">
        <div className="form-field">
          <label htmlFor="cf-mobile">
            Mobile Number <span aria-hidden="true">*</span>
          </label>
          <input
            id="cf-mobile"
            name="mobileNumber"
            type="tel"
            autoComplete="tel"
            required
            placeholder="0917 123 4567"
            maxLength={25}
            aria-invalid={Boolean(state.fieldErrors?.mobileNumber)}
          />
          {state.fieldErrors?.mobileNumber ? (
            <small className="field-error">{state.fieldErrors.mobileNumber}</small>
          ) : null}
        </div>
        <div className="form-field">
          <label htmlFor="cf-email">
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="cf-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          {state.fieldErrors?.email ? (
            <small className="field-error">{state.fieldErrors.email}</small>
          ) : null}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="cf-purpose">
          Purpose of Insurance <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="cf-purpose"
          name="purposeOfInsurance"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          placeholder="For example: I want to make sure my family is protected if something happens to me."
          aria-invalid={Boolean(state.fieldErrors?.purposeOfInsurance)}
        />
        {state.fieldErrors?.purposeOfInsurance ? (
          <small className="field-error">{state.fieldErrors.purposeOfInsurance}</small>
        ) : null}
      </div>

      <div className="form-submit">
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Submit Consultation Request"}
        </button>
        <p>
          By submitting, you agree to be contacted about your consultation request. Your
          details are never shared with anyone else.
        </p>
      </div>

      {state.message && !state.ok ? (
        <p
          className={`form-status is-visible ${state.ok ? "is-success" : "is-error"}`}
          role="status"
          aria-live="polite"
        >
          {state.message}
        </p>
      ) : null}
      </form>

      <dialog
        ref={successDialogRef}
        className="consult-success-dialog"
        aria-labelledby="consult-success-title"
        onClose={() => setDismissedResetToken(state.resetToken ?? null)}
      >
        <span className="consult-success-icon" aria-hidden="true">✓</span>
        <p className="eyebrow">Consultation request</p>
        <h2 id="consult-success-title">Request received</h2>
        <p>
          Thank you for getting in touch. Engr. Jun will contact you soon to arrange a
          suitable time.
        </p>
        <p className="consult-success-note">
          This is a request, not a confirmed appointment. A confirmation email may take a
          few minutes to arrive; check your spam folder if needed.
        </p>
        <button
          className="button button-primary"
          type="button"
          autoFocus
          onClick={() => successDialogRef.current?.close()}
        >
          Done
        </button>
      </dialog>
    </>
  );
}
