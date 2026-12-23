"use client";

// Settings form: contact details + About text + two image upload boxes.
// Images save immediately on upload; text saves via the Save button.

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateSiteSettings, type SettingsInput } from "./actions";
import UploadProgress from "@/app/admin/_components/UploadProgress";
import { uploadImageWithProgress, type UploadProgressState } from "@/lib/browser-uploads";
import { IMAGE_ACCEPT, IMAGE_MAX_BYTES } from "@/lib/media";

interface InitialSettings extends SettingsInput {
  profile_photo_path: string | null;
  home_artwork_path: string | null;
}

export default function SettingsForm({
  settings,
  profilePhotoUrl,
  homeArtworkUrl,
}: {
  settings: InitialSettings;
  profilePhotoUrl: string | null;
  homeArtworkUrl: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [form, setForm] = useState<SettingsInput>({
    adviser_name: settings.adviser_name,
    adviser_role: settings.adviser_role,
    phone_number: settings.phone_number,
    email_address: settings.email_address,
    facebook_url: settings.facebook_url,
    about_heading: settings.about_heading,
    about_paragraph_1: settings.about_paragraph_1,
    about_paragraph_2: settings.about_paragraph_2,
    default_key_point_tagline: settings.default_key_point_tagline,
  });

  const [profileUrl, setProfileUrl] = useState(profilePhotoUrl);
  const [artworkUrl, setArtworkUrl] = useState(homeArtworkUrl);
  const [profilePath, setProfilePath] = useState(settings.profile_photo_path);
  const [artworkPath, setArtworkPath] = useState(settings.home_artwork_path);
  const [uploading, setUploading] = useState<"profile" | "artwork" | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);

  function set<K extends keyof SettingsInput>(key: K, value: SettingsInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleTextSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await updateSiteSettings(form);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) router.refresh();
    });
  }

  async function handleProfileUpload(file: File) {
    setUploadError(null);
    if (file.size > IMAGE_MAX_BYTES) {
      setUploadError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Choose an image within the 12 MB limit.`);
      return;
    }
    const previousUrl = profileUrl;
    const localPreviewUrl = URL.createObjectURL(file);
    setProfileUrl(localPreviewUrl);
    setUploading("profile");
    setUploadProgress({ loaded: 0, total: file.size, phase: "uploading" });
    try {
      const result = await uploadImageWithProgress(
        file,
        "profile-photo",
        { replacedPath: profilePath ?? "" },
        setUploadProgress
      );
      if (result.ok && result.url) {
        setProfilePath(result.path ?? profilePath);
        setProfileUrl(result.url);
        setMessage({ ok: true, text: "Profile photo updated." });
        router.refresh();
      } else {
        setProfileUrl(previousUrl);
        setUploadError(result.error ?? "The photo could not be uploaded.");
      }
    } catch (error) {
      setProfileUrl(previousUrl);
      setUploadError(error instanceof Error ? error.message : "The photo upload failed.");
    } finally {
      URL.revokeObjectURL(localPreviewUrl);
      setUploading(null);
      setUploadProgress(null);
    }
  }

  async function handleArtworkUpload(file: File) {
    setUploadError(null);
    if (file.size > IMAGE_MAX_BYTES) {
      setUploadError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Choose an image within the 12 MB limit.`);
      return;
    }
    const previousUrl = artworkUrl;
    const localPreviewUrl = URL.createObjectURL(file);
    setArtworkUrl(localPreviewUrl);
    setUploading("artwork");
    setUploadProgress({ loaded: 0, total: file.size, phase: "uploading" });
    try {
      const result = await uploadImageWithProgress(
        file,
        "home-artwork",
        { replacedPath: artworkPath ?? "" },
        setUploadProgress
      );
      if (result.ok && result.url) {
        setArtworkPath(result.path ?? artworkPath);
        setArtworkUrl(result.url);
        setMessage({ ok: true, text: "Home artwork updated." });
        router.refresh();
      } else {
        setArtworkUrl(previousUrl);
        setUploadError(result.error ?? "The artwork could not be uploaded.");
      }
    } catch (error) {
      setArtworkUrl(previousUrl);
      setUploadError(error instanceof Error ? error.message : "The artwork upload failed.");
    } finally {
      URL.revokeObjectURL(localPreviewUrl);
      setUploading(null);
      setUploadProgress(null);
    }
  }

  return (
    <form onSubmit={handleTextSave}>
      {message ? (
        <p className={`notice ${message.ok ? "notice-success" : "notice-error"}`} role="status">
          {message.text}
        </p>
      ) : null}
      {uploadError ? <p className="notice notice-error" role="alert">{uploadError}</p> : null}

      <div className="admin-card">
        <h2>Profile photo</h2>
        <p className="admin-card-sub">
          Square photo of the adviser (1:1). Used on the homepage hero and About page.
          Automatically cropped and converted to WebP.
        </p>
        <div className="upload-box admin-media-upload settings-upload-box">
          {profileUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img key={profileUrl} className="upload-preview upload-preview-square settings-preview" src={profileUrl} alt="Profile photo preview" />
          ) : (
            <div
              className="upload-preview upload-preview-square"
              style={{ display: "grid", placeItems: "center", color: "#8a8574", fontSize: ".8rem" }}
            >
              No photo yet
            </div>
          )}
          <div className="settings-upload-controls">
            <label className="button button-secondary button-small" htmlFor="profile-photo-file">
              {uploading === "profile" ? "Uploading photo…" : "Choose photo"}
            </label>
            <input
            id="profile-photo-file"
            className="settings-file-input"
            type="file"
            accept={IMAGE_ACCEPT}
            disabled={uploading !== null}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleProfileUpload(file);
              e.currentTarget.value = "";
            }}
            />
            <small>JPG, PNG, WebP or AVIF · Up to 12 MB. The preview updates as soon as you select an image.</small>
            {uploading === "profile" && uploadProgress ? (
              <UploadProgress progress={uploadProgress} item="profile photo" />
            ) : null}
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Home artwork</h2>
        <p className="admin-card-sub">
          The portrait-format illustration next to “Why protection comes first” on the
          homepage (5:6). Any replacement is resized automatically.
        </p>
        <div className="upload-box admin-media-upload settings-upload-box">
          {artworkUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img key={artworkUrl} className="upload-preview settings-preview" src={artworkUrl} alt="Artwork preview" style={{ aspectRatio: "5 / 6" }} />
          ) : (
            <div
              className="upload-preview"
              style={{ display: "grid", placeItems: "center", color: "#8a8574", fontSize: ".8rem", aspectRatio: "5 / 6" }}
            >
              No artwork yet
            </div>
          )}
          <div className="settings-upload-controls">
            <label className="button button-secondary button-small" htmlFor="home-artwork-file">
              {uploading === "artwork" ? "Uploading artwork…" : "Choose artwork"}
            </label>
            <input
            id="home-artwork-file"
            className="settings-file-input"
            type="file"
            accept={IMAGE_ACCEPT}
            disabled={uploading !== null}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleArtworkUpload(file);
              e.currentTarget.value = "";
            }}
            />
            <small>JPG, PNG, WebP or AVIF · Up to 12 MB. The preview updates as soon as you select an image.</small>
            {uploading === "artwork" && uploadProgress ? (
              <UploadProgress progress={uploadProgress} item="home artwork" />
            ) : null}
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Contact details</h2>
        <p className="admin-card-sub">
          Shown in the header, footer, Book page and consultation emails.
        </p>
        <div className="admin-form-row">
          <div className="form-field">
            <label htmlFor="s-name">Adviser name</label>
            <input
              id="s-name"
              type="text"
              required
              maxLength={90}
              value={form.adviser_name}
              onChange={(e) => set("adviser_name", e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="s-role">Role / title</label>
            <input
              id="s-role"
              type="text"
              required
              maxLength={90}
              value={form.adviser_role}
              onChange={(e) => set("adviser_role", e.target.value)}
            />
          </div>
        </div>
        <div className="admin-form-row">
          <div className="form-field">
            <label htmlFor="s-phone">Phone number</label>
            <input
              id="s-phone"
              type="text"
              required
              maxLength={30}
              value={form.phone_number}
              onChange={(e) => set("phone_number", e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="s-email">Email address</label>
            <input
              id="s-email"
              type="email"
              required
              maxLength={150}
              value={form.email_address}
              onChange={(e) => set("email_address", e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="s-facebook">Facebook page URL</label>
          <input
            id="s-facebook"
            type="url"
            maxLength={200}
            value={form.facebook_url}
            onChange={(e) => set("facebook_url", e.target.value)}
          />
        </div>
      </div>

      <div className="admin-card">
        <h2>About page</h2>
        <p className="admin-card-sub">
          The heading and the two paragraphs at the top of the About page.
        </p>
        <div className="form-field">
          <label htmlFor="s-about-heading">About heading</label>
          <input
            id="s-about-heading"
            type="text"
            required
            maxLength={120}
            value={form.about_heading}
            onChange={(e) => set("about_heading", e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="s-about-1">Paragraph 1</label>
          <textarea
            id="s-about-1"
            rows={3}
            maxLength={600}
            value={form.about_paragraph_1}
            onChange={(e) => set("about_paragraph_1", e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="s-about-2">Paragraph 2</label>
          <textarea
            id="s-about-2"
            rows={3}
            maxLength={600}
            value={form.about_paragraph_2}
            onChange={(e) => set("about_paragraph_2", e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="s-tagline">Default key point tagline</label>
          <input
            id="s-tagline"
            type="text"
            maxLength={80}
            value={form.default_key_point_tagline}
            onChange={(e) => set("default_key_point_tagline", e.target.value)}
          />
          <small className="word-count">
            Used when a key point has no custom tagline of its own.
          </small>
        </div>
      </div>

      <div className="settings-save-bar">
        <span>Save contact and About page text when you finish editing.</span>
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? "Saving changes…" : "Save text settings"}
        </button>
      </div>
    </form>
  );
}
