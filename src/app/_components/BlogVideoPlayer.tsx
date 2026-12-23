"use client";

import { useRef, useState } from "react";

export default function BlogVideoPlayer({
  src,
  type,
}: {
  src: string;
  type: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  async function playVideo() {
    try {
      await videoRef.current?.play();
    } catch {
      setIsPlaying(false);
    }
  }

  return (
    <div className="blog-video-wrap">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        controls
        controlsList="nodownload"
        preload="metadata"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      >
        <source src={src} type={type} />
        Your browser does not support the video tag.
      </video>
      {!isPlaying ? (
        <button
          type="button"
          className="blog-video-play"
          aria-label="Play video"
          onClick={() => void playVideo()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M8 5.5v13l10-6.5z" fill="currentColor" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
