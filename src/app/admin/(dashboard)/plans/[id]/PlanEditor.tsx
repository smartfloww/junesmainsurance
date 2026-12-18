"use client";

// The full plan editor: fields, featured/published toggles, display order,
// hero image upload (client -> server action with Sharp processing), and
// the reorderable key-points editor with per-point custom taglines.

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { createPlan, savePlanKeyPoints, updatePlan, type PlanInput } from "../actions";
import { uploadPlanHeroImage } from "../upload-actions";
import { FULL_DESCRIPTION_MAX_WORDS, IMAGE_ACCEPT } from "@/lib/media";

interface PlanDraft {
  id: string;
  slug: string;
  heading: string;
  tagline: string;
  short_description: string;
  often_considered_by: string;
  full_description: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  hero_image_path: string | null;
}

interface KeyPointDraft {
  id?: string;
  point_text: string;
  custom_tagline: string | null;
}

export default function PlanEditor({
  plan,
  keyPoints,
  isNew,
  maxOrder,
}: {
  plan: PlanDraft;
  keyPoints: KeyPointDraft[];
  isNew: boolean;
  maxOrder?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [planId, setPlanId] = useState(plan.id);

  // --- form state -------------------------------------------------------
  const [heading, setHeading] = useState(plan.heading);
  const [tagline, setTagline] = useState(plan.tagline);
  const [shortDescription, setShortDescription] = useState(plan.short_description);
  const [oftenConsideredBy, setOftenConsideredBy] = useState(plan.often_considered_by);
  const [fullDescription, setFullDescription] = useState(plan.full_description);
  const [isFeatured, setIsFeatured] = useState(plan.is_featured);
  const [isPublished, setIsPublished] = useState(plan.is_published);
  const [displayOrder, setDisplayOrder] = useState(plan.display_order);

  // --- key points state ---------------------------------------------------
  const [points, setPoints] = useState<KeyPointDraft[]>(keyPoints);

  // --- image upload state -------------------------------------------------
  const [heroPath, setHeroPath] = useState(plan.hero_image_path);
  const [heroPreview, setHeroPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = useMemo(
    () => (fullDescription.trim() ? fullDescription.trim().split(/\s+/).length : 0),
    [fullDescription]
  );

  const heroUrl = heroPreview ?? (heroPath ? heroPath : null);

  function movePoint(index: number, direction: -1 | 1) {
    setPoints((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleHeroUpload(file: File) {
    setUploadError(null);
    setUploadProgress(10);
    setUploading(true);
    try {
      const result = await uploadPlanHeroImage({
        file,
        planId: planId || null,
        heading: heading || "plan",
        replacedPath: heroPath,
      });
      setUploadProgress(100);
      if (!result.ok || !result.url) {
        setUploadError(result.error ?? "The image could not be uploaded.");
      } else {
        setHeroPath(result.path ?? null);
        setHeroPreview(result.url);
        setMessage({ ok: true, text: "Image uploaded and processed." });
      }
    } catch {
      setUploadError("The image could not be uploaded. Please try again.");
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const input: PlanInput = {
      heading,
      tagline,
      short_description: shortDescription,
      often_considered_by: oftenConsideredBy,
      full_description: fullDescription,
      is_featured: isFeatured,
      is_published: isPublished,
      display_order: displayOrder,
      slug: plan.slug,
    };

    startTransition(async () => {
      let savedId = planId;
      let savedOk = true;
      let savedMessage = "";

      if (isNew) {
        const result = await createPlan(input);
        savedOk = result.ok;
        savedMessage = result.message;
        if (result.ok && result.id) {
          savedId = result.id;
          setPlanId(result.id);
        }
      } else if (planId) {
        const result = await updatePlan(planId, input);
        savedOk = result.ok;
        savedMessage = result.message;
      }

      // Save key points only after the plan exists.
      if (savedOk && savedId) {
        const kpResult = await savePlanKeyPoints(savedId, points);
        if (!kpResult.ok) {
          savedOk = false;
          savedMessage = kpResult.message;
        }
      }

      setMessage({ ok: savedOk, text: savedMessage });

      if (savedOk) {
        // If a hero image was chosen before the plan existed, upload it now.
        const file = fileInputRef.current?.files?.[0];
        if (file && !heroPath) {
          const uploadResult = await uploadPlanHeroImage({
            file,
            planId: savedId,
            heading,
            replacedPath: null,
          });
          if (uploadResult.ok && uploadResult.path) {
            setHeroPath(uploadResult.path);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }
        }

        router.push(`/admin/plans/${savedId}`);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="admin-header">
        <h1>{isNew ? "Add a plan" : `Edit ${plan.heading}`}</h1>
        <div className="admin-header-actions">
          <Link className="button button-secondary" href="/admin/plans">
            Back to plans
          </Link>
        </div>
      </div>

      {message ? (
        <p className={`notice ${message.ok ? "notice-success" : "notice-error"}`} role="status">
          {message.text}
        </p>
      ) : null}

      <div className="admin-card">
        <h2>Plan details</h2>
        <p className="admin-card-sub">
          The heading and tagline appear on the website; the URL is generated from the
          heading when the plan is created.
        </p>

        <div className="admin-form-row">
          <div className="form-field">
            <label htmlFor="plan-heading">Heading *</label>
            <input
              id="plan-heading"
              type="text"
              required
              maxLength={120}
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="plan-tagline">Tagline *</label>
            <input
              id="plan-tagline"
              type="text"
              required
              maxLength={150}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="plan-short">Short description *</label>
          <textarea
            id="plan-short"
            rows={3}
            required
            maxLength={400}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="One or two sentences shown in plan listings."
          />
        </div>

        <div className="form-field">
          <label htmlFor="plan-audience">Often considered by *</label>
          <input
            id="plan-audience"
            type="text"
            required
            maxLength={150}
            value={oftenConsideredBy}
            onChange={(e) => setOftenConsideredBy(e.target.value)}
            placeholder="For example: Breadwinners and young families"
          />
        </div>

        <div className="form-field">
          <label htmlFor="plan-full">
            Full description *{" "}
            <span className={`word-count${wordCount > FULL_DESCRIPTION_MAX_WORDS ? " is-over" : ""}`}>
              ({wordCount}/{FULL_DESCRIPTION_MAX_WORDS} words)
            </span>
          </label>
          <textarea
            id="plan-full"
            rows={10}
            required
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Separate paragraphs with a blank line. Keep it under the word limit so the page stays readable."
          />
          {wordCount > FULL_DESCRIPTION_MAX_WORDS ? (
            <small className="field-error">
              The description is longer than {FULL_DESCRIPTION_MAX_WORDS} words — please
              shorten it so the page layout stays clean.
            </small>
          ) : null}
        </div>

        <div className="admin-form-row-3">
          <div className="form-field">
            <label htmlFor="plan-featured">Featured on homepage</label>
            <select
              id="plan-featured"
              value={isFeatured ? "yes" : "no"}
              onChange={(e) => setIsFeatured(e.target.value === "yes")}
            >
              <option value="no">No</option>
              <option value="yes">Yes (maximum 3 plans)</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="plan-published">Published</label>
            <select
              id="plan-published"
              value={isPublished ? "yes" : "no"}
              onChange={(e) => setIsPublished(e.target.value === "yes")}
            >
              <option value="yes">Published (visible on the website)</option>
              <option value="no">Unpublished (hidden)</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="plan-order">Display order</label>
            <input
              id="plan-order"
              type="number"
              min={1}
              max={maxOrder ?? 99}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
            />
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Hero image</h2>
        <p className="admin-card-sub">
          Landscape image (16:9). Any photo you upload is automatically resized, cropped
          and converted to WebP — you do not need to edit it first.
        </p>
        <div className="upload-box">
          {heroUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary Supabase URL
            <img className="upload-preview" src={heroUrl} alt="Hero image preview" />
          ) : (
            <div className="upload-preview" style={{ display: "grid", placeItems: "center", color: "#8a8574", fontSize: ".8rem" }}>
              No image yet
            </div>
          )}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleHeroUpload(file);
              }}
              disabled={uploading}
            />
          </div>
          {uploadProgress > 0 ? (
            <div className="progress-bar" role="status" aria-label="Upload progress">
              <span style={{ width: `${uploadProgress}%` }} />
            </div>
          ) : null}
          {uploading ? <small>Processing image…</small> : null}
          {uploadError ? <small className="field-error">{uploadError}</small> : null}
          <small className="word-count">JPG, PNG, WebP or AVIF, up to 12 MB.</small>
        </div>
      </div>

      <div className="admin-card">
        <h2>Key points</h2>
        <p className="admin-card-sub">
          Each key point has a main text and an optional custom tagline. If the tagline is
          left blank, the site uses the shared default from Site Settings. Points can be
          reordered with the arrows; leave a point empty to remove it.
        </p>
        <div className="key-points-editor">
          {points.length === 0 ? (
            <p className="admin-empty">No key points yet — add the first one below.</p>
          ) : (
            points.map((point, index) => (
              <div className="key-point-row" key={point.id ?? `new-${index}`}>
                <span className="key-point-index">{index + 1}</span>
                <div className="form-field">
                  <label htmlFor={`kp-text-${index}`}>Main text</label>
                  <textarea
                    id={`kp-text-${index}`}
                    rows={2}
                    maxLength={500}
                    value={point.point_text}
                    onChange={(e) =>
                      setPoints((current) =>
                        current.map((p, i) =>
                          i === index ? { ...p, point_text: e.target.value } : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor={`kp-tag-${index}`}>Custom tagline (optional)</label>
                  <input
                    id={`kp-tag-${index}`}
                    type="text"
                    maxLength={80}
                    value={point.custom_tagline ?? ""}
                    onChange={(e) =>
                      setPoints((current) =>
                        current.map((p, i) =>
                          i === index ? { ...p, custom_tagline: e.target.value } : p
                        )
                      )
                    }
                  />
                </div>
                <div className="row-controls">
                  <button type="button" disabled={index === 0} onClick={() => movePoint(index, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === points.length - 1}
                    onClick={() => movePoint(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => setPoints((current) => current.filter((_, i) => i !== index))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="admin-actions">
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() =>
              setPoints((current) => [...current, { point_text: "", custom_tagline: "" }])
            }
          >
            + Add key point
          </button>
        </div>
      </div>

      <div className="admin-actions">
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Create plan" : "Save changes"}
        </button>
        <Link className="button button-secondary" href="/admin/plans">
          Cancel
        </Link>
      </div>
    </form>
  );
}
