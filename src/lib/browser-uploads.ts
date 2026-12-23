export type AdminImageUploadKind =
  | "blog-cover"
  | "blog-media"
  | "plan-hero"
  | "profile-photo"
  | "home-artwork";

export interface UploadProgressState {
  loaded: number;
  total: number;
  phase: "uploading" | "processing";
}

export interface ImageUploadResult {
  ok: boolean;
  path?: string;
  url?: string;
  error?: string;
}

export function uploadImageWithProgress(
  file: File,
  kind: AdminImageUploadKind,
  fields: Record<string, string>,
  onProgress: (progress: UploadProgressState) => void
): Promise<ImageUploadResult> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);
    for (const [key, value] of Object.entries(fields)) {
      formData.append(key, value);
    }

    request.open("POST", "/api/admin/media-upload");
    request.responseType = "json";
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress({
          loaded: Math.min(file.size, Math.round((event.loaded / event.total) * file.size)),
          total: file.size,
          phase: "uploading",
        });
      }
    });
    request.upload.addEventListener("load", () => {
      onProgress({ loaded: file.size, total: file.size, phase: "processing" });
    });
    request.addEventListener("load", () => {
      const result = request.response as ImageUploadResult | null;
      if (request.status >= 200 && request.status < 300 && result?.ok) {
        resolve(result);
      } else {
        reject(new Error(result?.error ?? `Image upload failed (HTTP ${request.status}).`));
      }
    });
    request.addEventListener("error", () => reject(new Error("The network connection was lost.")));
    request.addEventListener("abort", () => reject(new Error("The upload was cancelled.")));
    request.send(formData);
  });
}

export function uploadVideoWithProgress(
  signedUrl: string,
  file: File,
  onProgress: (progress: UploadProgressState) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", signedUrl);
    request.setRequestHeader("cache-control", "max-age=3600");
    request.setRequestHeader("content-type", file.type);
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress({ loaded: event.loaded, total: event.total, phase: "uploading" });
      }
    });
    request.upload.addEventListener("load", () => {
      onProgress({ loaded: file.size, total: file.size, phase: "processing" });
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