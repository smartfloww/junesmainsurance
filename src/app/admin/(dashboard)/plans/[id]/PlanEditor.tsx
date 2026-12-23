"use client";

// The full plan editor: fields, featured/published toggles, display order,
// hero image upload (client -> server action with Sharp processing), and
// the reorderable key-points editor with per-point custom taglines.

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { createPlan, savePlanKeyPoints, updatePlan, type PlanInput } from "../actions";
import UploadProgress from "@/app/admin/_components/UploadProgress";
import { uploadImageWithProgress, type UploadProgressState } from "@/lib/browser-uploads";
import { FULL_DESCRIPTION_MAX_WORDS, IMAGE_ACCEPT, IMAGE_MAX_BYTES } from "@/lib/media";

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
  heroImageUrl,
}: {
  plan: PlanDraft;
  keyPoints: KeyPointDraft[];
  isNew: boolean;
  maxOrder?: number;
  heroImageUrl: string | null;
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
  const [heroFileName, setHeroFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = useMemo(
    () => (fullDescription.trim() ? fullDescription.trim().split(/\s+/).length : 0),
    [fullDescription]
  );

  const heroUrl = heroPreview ?? heroImageUrl;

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
    if (file.size > IMAGE_MAX_BYTES) {
      setUploadError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 12 MB.`);
      return;
    }
    const previousPreview = heroPreview;
    const localPreview = URL.createObjectURL(file);
    setHeroPreview(localPreview);
    setHeroFileName(file.name);
    setUploadProgress({ loaded: 0, total: file.size, phase: "uploading" });
    setUploading(true);
    try {
      const result = await uploadImageWithProgress(
        file,
        "plan-hero",
        { planId: planId || "", heading: heading || "plan", replacedPath: heroPath ?? "" },
        setUploadProgress
      );
      if (!result.ok || !result.url) {
        setHeroPreview(previousPreview);
        setHeroFileName(null);
        setUploadError(result.error ?? "The image could not be uploaded.");
      } else {
        setHeroPath(result.path ?? null);
        setHeroPreview(result.url);
        setHeroFileName(result.path?.split("/").pop() ?? file.name);
        setMessage({ ok: true, text: "Image uploaded and processed." });
      }
    } catch (error) {
      setHeroPreview(previousPreview);
      setHeroFileName(null);
      setUploadError(error instanceof Error ? error.message : "The image upload failed.");
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploading(false);
      setUploadProgress(null);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;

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
      hero_image_path: isNew ? heroPath : undefined,
    };

    startTransition(async () => {
      let savedId = planId;
      let savedOk = true;
      let savedMessage = "";

      if (isNew && !planId) {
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
        router.push(`/admin/plans/${savedId}`);
        router.refresh();
      }
    });
  }

  return (
    <form className="plan-editor" onSubmit={handleSubmit}>
      <div className="admin-header">
        <div>
          <p className="eyebrow">Website content / Plans</p>
          <h1>{isNew ? "Add a plan" : `Edit ${plan.heading}`}</h1>
          <p className="plan-editor-intro">
            {isNew
              ? "Work through each step to create a clear, complete plan page."
              : "Review each step below to update how this plan appears on your website."}
          </p>
        </div>
        <div className="admin-header-actions">
          <Link className="button button-secondary" href="/admin/plans">
            Back to plans
          </Link>
        </div>
      </div>

      <nav className="plan-step-nav" aria-label="Plan form steps">
        <a href="#plan-details"><span>01</span> Plan details</a>
        <a href="#plan-copy"><span>02</span> Page copy</a>
        <a href="#plan-image"><span>03</span> Hero image</a>
        <a href="#plan-points"><span>04</span> Key points</a>
        <a href="#plan-publishing"><span>05</span> Publish</a>
      </nav>

      {message ? (
        <p className={`notice ${message.ok ? "notice-success" : "notice-error"}`} role="status">
          {message.text}
        </p>
      ) : null}

      <section className="admin-card plan-step" id="plan-details" aria-labelledby="plan-details-title">
        <div className="plan-step-heading">
          <span className="plan-step-count">01</span>
          <div>
            <h2 id="plan-details-title">Plan details</h2>
            <p>Start with the plan name and the short line visitors see first.</p>
          </div>
        </div>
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
              placeholder="For example: Long-term Wealth Growth Plan"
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
              placeholder="A short, clear promise or benefit"
            />
          </div>
        </div>
        <p className="plan-field-note">The page URL is generated from the heading when the plan is first created.</p>
      </section>

      <section className="admin-card plan-step" id="plan-copy" aria-labelledby="plan-copy-title">
        <div className="plan-step-heading">
          <span className="plan-step-count">02</span>
          <div>
            <h2 id="plan-copy-title">Page copy</h2>
            <p>Explain who the plan suits and what a visitor should know before booking a consultation.</p>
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
            placeholder="Describe the plan in plain language. Separate paragraphs with a blank line."
          />
          {wordCount > FULL_DESCRIPTION_MAX_WORDS ? (
            <small className="field-error">
              The description is longer than {FULL_DESCRIPTION_MAX_WORDS} words — please
              shorten it so the page layout stays clean.
            </small>
          ) : null}
        </div>
      </section>

      <section className="admin-card plan-step" id="plan-image" aria-labelledby="plan-image-title">
        <div className="plan-step-heading">
          <span className="plan-step-count">03</span>
          <div>
            <h2 id="plan-image-title">Hero image <span className="plan-optional">Optional</span></h2>
            <p>Choose a landscape photo (16:9). It is automatically resized, cropped, and converted to WebP.</p>
          </div>
        </div>
        <div className="upload-box admin-media-upload plan-image-upload">
          <div className="plan-image-preview-frame">
            {heroUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary Supabase URL
              <img key={heroUrl} className="upload-preview plan-image-preview" src={heroUrl} alt="Hero image preview" />
            ) : (
              <div className="plan-image-placeholder">
                <span>16:9</span>
                <strong>Your plan image</strong>
                <small>A landscape image will appear here</small>
              </div>
            )}
          </div>
          <div className="plan-image-controls">
            <button
              className="button button-secondary button-small"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Uploading image…" : heroUrl ? "Replace image" : "Choose image"}
            </button>
            <input
              ref={fileInputRef}
              className="settings-file-input"
              type="file"
              accept={IMAGE_ACCEPT}
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleHeroUpload(file);
                e.currentTarget.value = "";
              }}
              disabled={uploading}
            />
            <small className="plan-image-file-name">
              {heroFileName ?? (heroPath ? heroPath.split("/").pop() : "No image selected")}
            </small>
            <small className="plan-image-hint">JPG, PNG, WebP or AVIF · Up to 12 MB</small>
          </div>
          {uploading && uploadProgress ? (
            <UploadProgress progress={uploadProgress} item="plan image" />
          ) : null}
          {uploadError ? <small className="field-error" role="alert">{uploadError}</small> : null}
        </div>
      </section>

      <section className="admin-card plan-step" id="plan-points" aria-labelledby="plan-points-title">
        <div className="plan-step-heading">
          <span className="plan-step-count">04</span>
          <div>
            <h2 id="plan-points-title">Key points <span className="plan-optional">Optional</span></h2>
            <p>Add the main benefits or details visitors should review. Use the arrows to set their display order.</p>
          </div>
        </div>
        <div className="key-points-editor">
          {points.length === 0 ? (
            <p className="plan-points-empty">No key points added yet. Add one when you are ready.</p>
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
                  <button type="button" aria-label={`Move key point ${index + 1} up`} disabled={index === 0} onClick={() => movePoint(index, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move key point ${index + 1} down`}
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
            + Add a key point
          </button>
        </div>
      </section>

      <section className="admin-card plan-step" id="plan-publishing" aria-labelledby="plan-publishing-title">
        <div className="plan-step-heading">
          <span className="plan-step-count">05</span>
          <div>
            <h2 id="plan-publishing-title">Visibility and order</h2>
            <p>Choose where the plan appears. Keep it unpublished while you are still preparing it.</p>
          </div>
        </div>
        <div className="admin-form-row-3">
          <div className="form-field">
            <label htmlFor="plan-published">Website visibility</label>
            <select
              id="plan-published"
              value={isPublished ? "yes" : "no"}
              onChange={(e) => setIsPublished(e.target.value === "yes")}
            >
              <option value="yes">Published — visible on the website</option>
              <option value="no">Draft — hidden from visitors</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="plan-featured">Feature on homepage</label>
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
            <label htmlFor="plan-order">Display order</label>
            <input
              id="plan-order"
              type="number"
              min={1}
              max={maxOrder ?? 99}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
            />
            <small className="plan-field-note">Lower numbers appear first.</small>
          </div>
        </div>
      </section>

      <div className="plan-save-bar">
        <p>{pending ? "Saving your plan…" : "Your changes are saved when you submit this form."}</p>
        <div className="admin-actions">
          <button className="button button-primary" type="submit" disabled={pending || uploading}>
            {pending ? "Saving…" : isNew ? "Create plan" : "Save changes"}
          </button>
          <Link className="button button-secondary" href="/admin/plans">
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}
