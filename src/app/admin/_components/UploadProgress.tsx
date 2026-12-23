import type { UploadProgressState } from "@/lib/browser-uploads";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadProgress({
  progress,
  item,
}: {
  progress: UploadProgressState;
  item: string;
}) {
  const percentage = progress.total > 0
    ? Math.round((progress.loaded / progress.total) * 100)
    : 0;
  const remaining = Math.max(0, progress.total - progress.loaded);

  return (
    <div className="upload-progress">
      <div className="upload-progress-heading">
        <span aria-live="polite">
          {progress.phase === "uploading" ? `Uploading ${item}` : `Processing ${item}`}
        </span>
        <strong>{percentage}%</strong>
      </div>
      <div
        className="upload-progress-track"
        role="progressbar"
        aria-label={`${item} upload progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <span style={{ width: `${percentage}%` }} />
      </div>
      <div className="upload-progress-details">
        <span>{formatBytes(progress.loaded)} of {formatBytes(progress.total)}</span>
        <span>
          {progress.phase === "uploading"
            ? `${formatBytes(remaining)} remaining`
            : "Optimizing and saving"}
        </span>
      </div>
    </div>
  );
}