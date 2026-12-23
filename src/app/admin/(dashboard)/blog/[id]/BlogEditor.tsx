"use client";

// Blog editor: fixed post structure — cover image, heading, tagline, opening
// description, exactly ONE media block (image or video, not both), optional
// continued writing, and draft/published status.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createBlogPost, updateBlogPost, type BlogInput } from "../actions";
import {
  completeBlogMediaVideoUpload,
  createBlogVideoUploadUrl,
  uploadBlogContentImage,
  uploadBlogCoverImage,
} from "../upload-actions";
import { IMAGE_ACCEPT, IMAGE_MAX_BYTES, VIDEO_ACCEPT, VIDEO_MAX_BYTES } from "@/lib/media";

interface PostDraft {
  id: string;
  heading: string;
  tagline: string;
  opening_description: string;
  continued_writing: string;
  media_type: "image" | "video" | null;
  cover_image_path: string | null;
  media_path: string | null;
  cover_image_url: string | null;
  media_url: string | null;
  status: "draft" | "published";
}

type UploadKind = "cover" | "media";

function uploadVideoWithProgress(
  signedUrl: string,
  file: File,
  onProgress: (loaded: number, total: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", signedUrl);
    request.setRequestHeader("cache-control", "max-age=3600");
    request.setRequestHeader("content-type", file.type);
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded, event.total);
      }
    });
    request.addEventListener("load", () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        reject(
          new Error(
            `Storage rejected the upload (HTTP ${request.status}). Check the storage size limit and try again.`
          )
        );
      }
    });
    request.addEventListener("error", () => reject(new Error("The network connection was lost.")));
    request.addEventListener("abort", () => reject(new Error("The upload was cancelled.")));
    request.send(file);
  });
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function BlogEditor({
  post,
  isNew,
}: {
  post: PostDraft;
  isNew: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [postId, setPostId] = useState(post.id);

  const [heading, setHeading] = useState(post.heading);
  const [tagline, setTagline] = useState(post.tagline);
  const [opening, setOpening] = useState(post.opening_description);
  const [continued, setContinued] = useState(post.continued_writing);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(post.media_type);
  const [status, setStatus] = useState<"draft" | "published">(post.status);

  const [coverPath, setCoverPath] = useState(post.cover_image_path);
  const [mediaPath, setMediaPath] = useState(post.media_path);
  const [coverPreview, setCoverPreview] = useState<string | null>(post.cover_image_url);
  const [mediaPreview, setMediaPreview] = useState<string | null>(post.media_url);
  const [uploading, setUploading] = useState<UploadKind | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<{ loaded: number; total: number } | null>(null);

  async function handleCoverUpload(file: File) {
    setUploadError(null);
    if (file.size > IMAGE_MAX_BYTES) {
      setUploadError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 12 MB.`);
      return;
    }
    setUploading("cover");
    try {
      const result = await uploadBlogCoverImage({
        file,
        postId: postId || null,
        heading,
        replacedPath: coverPath,
      });
      if (result.ok && result.path) {
        setCoverPath(result.path);
        setCoverPreview(result.url ?? null);
      } else {
        setUploadError(result.error ?? "The cover image could not be uploaded.");
      }
    } catch {
      setUploadError("The cover image upload was interrupted. Please try again.");
    } finally {
      setUploading(null);
    }
  }

  async function handleMediaUpload(file: File) {
    setUploadError(null);
    const nextType = file.type.startsWith("video/") ? "video" : "image";
    const maxBytes = nextType === "video" ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES;
    if (file.size > maxBytes) {
      setUploadError(
        `That ${nextType} is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${nextType === "video" ? "100 MB" : "12 MB"}.`
      );
      return;
    }
    setUploading("media");
    setVideoProgress(nextType === "video" ? { loaded: 0, total: file.size } : null);

    try {
      let result;
      if (nextType === "video") {
        const prepared = await createBlogVideoUploadUrl({
          fileSize: file.size,
          contentType: file.type,
          postId: postId || null,
        });
        if (!prepared.ok || !prepared.path || !prepared.signedUrl) {
          setUploadError(prepared.error ?? "Could not prepare the video upload.");
          return;
        }
        await uploadVideoWithProgress(prepared.signedUrl, file, (loaded, total) =>
          setVideoProgress({ loaded, total })
        );
        result = await completeBlogMediaVideoUpload({
          path: prepared.path,
          postId: postId || null,
          replacedPath: mediaPath,
        });
      } else {
        result = await uploadBlogContentImage({
              file,
              postId: postId || null,
              heading,
              replacedPath: mediaPath,
            });
      }

      if (result.ok && result.path) {
        setMediaPath(result.path);
        setMediaType(nextType);
        setMediaPreview(result.url ?? null);
      } else {
        setUploadError(result.error ?? "The media file could not be uploaded.");
      }
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? `The ${nextType} upload failed. ${error.message}`
          : `The ${nextType} upload failed. Please try again.`
      );
    } finally {
      setUploading(null);
      setVideoProgress(null);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading !== null) return;

    const input: BlogInput = {
      heading,
      tagline,
      opening_description: opening,
      continued_writing: continued,
      media_type: mediaType,
      cover_image_path: coverPath,
      media_path: mediaPath,
      status,
    };

    startTransition(async () => {
      const result = isNew
        ? await createBlogPost(input)
        : await updateBlogPost(postId, input);

      setMessage({ ok: result.ok, text: result.message });

      if (result.ok && result.id) {
        setPostId(result.id);
        router.push(`/admin/blog/${result.id}`);
        router.refresh();
      }
    });
  }

  const coverUrl = coverPreview ?? null;
  const mediaUrl = mediaPreview ?? null;

  return (
    <form onSubmit={handleSubmit}>
      <div className="admin-header">
        <h1>{isNew ? "Write a post" : `Edit: ${post.heading}`}</h1>
        <div className="admin-header-actions">
          <Link className="button button-secondary" href="/admin/blog">
            Back to posts
          </Link>
        </div>
      </div>

      {message ? (
        <p className={`notice ${message.ok ? "notice-success" : "notice-error"}`} role="status">
          {message.text}
        </p>
      ) : null}

      <div className="admin-card">
        <h2>Post details</h2>

        <div className="form-field">
          <label htmlFor="post-heading">Heading *</label>
          <input
            id="post-heading"
            type="text"
            required
            maxLength={150}
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="post-tagline">Tagline *</label>
          <input
            id="post-tagline"
            type="text"
            required
            maxLength={180}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One line shown under the heading."
          />
        </div>
        <div className="form-field">
          <label htmlFor="post-opening">Opening description *</label>
          <textarea
            id="post-opening"
            rows={5}
            required
            maxLength={2000}
            value={opening}
            onChange={(e) => setOpening(e.target.value)}
            placeholder="The first paragraphs of the article. Separate paragraphs with a blank line."
          />
        </div>
        <div className="form-field">
          <label htmlFor="post-status">Status</label>
          <select
            id="post-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "draft" | "published")}
          >
            <option value="draft">Draft (private)</option>
            <option value="published">Published (visible on the website)</option>
          </select>
        </div>
      </div>

      <div className="admin-card">
        <h2>Cover image</h2>
        <p className="admin-card-sub">
          Landscape (16:9). Automatically resized, cropped and converted to WebP. Required
          before publishing. JPG, PNG, WebP or AVIF, up to 12 MB.
        </p>
        <div className="upload-box">
          {coverPath && coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img className="upload-preview" src={coverUrl} alt="Cover preview" />
          ) : (
            <div className="upload-preview" style={{ display: "grid", placeItems: "center", color: "#8a8574", fontSize: ".8rem" }}>
              No cover image yet
            </div>
          )}
          <input
            className="settings-file-input"
            id="cover-image"
            type="file"
            accept={IMAGE_ACCEPT}
            disabled={uploading !== null}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleCoverUpload(file);
              e.currentTarget.value = "";
            }}
          />
          <label className="button button-secondary button-small" htmlFor="cover-image">
            {coverPath ? "Replace cover image" : "Choose cover image"}
          </label>
          {uploading === "cover" ? <small>Uploading cover image…</small> : null}
        </div>
      </div>

      <div className="admin-card">
        <h2>Media block</h2>
        <p className="admin-card-sub">
          Exactly one media block per post — an image or a video. Uploading a new file
          replaces the existing one. Images can be up to 12 MB; MP4/WebM videos can be up
          to 100 MB.
        </p>

        <div className="upload-box">
          {mediaPath && mediaUrl ? (
            mediaType === "video" ? (
              <video className="upload-preview" src={mediaUrl} controls preload="metadata" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview
              <img className="upload-preview" src={mediaUrl} alt="Media block preview" />
            )
          ) : (
            <div className="upload-preview" style={{ display: "grid", placeItems: "center", color: "#8a8574", fontSize: ".8rem" }}>
              {mediaPath ? "Media preview unavailable" : "No media block yet"}
            </div>
          )}
          {mediaPath ? <small className="word-count">Current: {mediaPath}</small> : null}
          <div className="admin-form-row">
            <div className="upload-chooser">
              <input
                className="settings-file-input"
                id="media-image"
                type="file"
                accept={IMAGE_ACCEPT}
                disabled={uploading !== null}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleMediaUpload(file);
                  e.currentTarget.value = "";
                }}
              />
              <label className="button button-secondary button-small" htmlFor="media-image">
                {mediaPath ? "Replace with an image" : "Upload an image"}
              </label>
            </div>
            <div className="upload-chooser">
              <input
                className="settings-file-input"
                id="media-video"
                type="file"
                accept={VIDEO_ACCEPT}
                disabled={uploading !== null}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleMediaUpload(file);
                  e.currentTarget.value = "";
                }}
              />
              <label className="button button-secondary button-small" htmlFor="media-video">
                {mediaPath ? "Replace with a video" : "Upload a video"}
              </label>
            </div>
          </div>
          {uploading === "media" ? (
            <small>
              {videoProgress === null
                ? "Uploading media…"
                : `Uploading video… ${Math.round((videoProgress.loaded / videoProgress.total) * 100)}% (${formatMegabytes(videoProgress.loaded)} uploaded, ${formatMegabytes(videoProgress.total - videoProgress.loaded)} remaining)`}
            </small>
          ) : null}
          {mediaPath ? (
            <button
              type="button"
              className="button button-secondary button-small"
              disabled={uploading !== null}
              onClick={() => {
                setMediaPath(null);
                setMediaType(null);
                setMediaPreview(null);
              }}
            >
              Remove media block
            </button>
          ) : null}
        </div>
      </div>

      <div className="admin-card">
        <h2>Continued writing (optional)</h2>
        <p className="admin-card-sub">
          Text shown after the media block. Leave empty if the post ends at the media
          block.
        </p>
        <div className="form-field">
          <textarea
            id="post-continued"
            rows={8}
            maxLength={5000}
            value={continued}
            onChange={(e) => setContinued(e.target.value)}
            placeholder="Continue the article here."
          />
        </div>
      </div>

      {uploading === "media" && videoProgress !== null ? (
        <div
          className="progress-bar"
          role="progressbar"
          aria-label="Video upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round((videoProgress.loaded / videoProgress.total) * 100)}
          style={{ marginBottom: 18 }}
        >
          <span
            style={{
              width: `${Math.round((videoProgress.loaded / videoProgress.total) * 100)}%`,
            }}
          />
        </div>
      ) : null}
      {uploadError ? <p className="notice notice-error" role="alert">{uploadError}</p> : null}

      <div className="admin-actions">
        <button className="button button-primary" type="submit" disabled={pending || uploading !== null}>
          {uploading !== null ? "Upload in progress…" : pending ? "Saving…" : isNew ? "Create post" : "Save changes"}
        </button>
        <Link className="button button-secondary" href="/admin/blog">
          Cancel
        </Link>
      </div>
    </form>
  );
}
