"use client";

import { useEffect, useRef } from "react";
import type { SceneName } from ".";

/**
 * A HomeScan scene as a pre-recorded loop (public/scenes, made with /record-scenes and scripts/encode-scenes.mjs).
 * Plays only while on screen, and never under reduced motion, where the poster stays.
 * `sync` puts the video on the page clock, so the three process steps (one 20 s story) stay in step.
 */
export default function SceneVideo({ name, label, sync, className }: { name: SceneName; label?: string; sync?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const play = () => {
      if (sync && video.duration) video.currentTime = (performance.now() / 1000) % video.duration;
      video.play().catch(() => {}); // autoplay refused (e.g. power saving): the poster stays
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return video.pause();
      if (sync && !video.duration) video.addEventListener("loadedmetadata", play, { once: true });
      if (video.preload === "none") video.preload = "auto";
      play();
    }, { rootMargin: "200px 0px" });
    io.observe(video);
    return () => io.disconnect();
  }, [sync]);

  return (
    <video
      ref={ref}
      className={className}
      src={`/scenes/${name}.mp4`}
      poster={`/scenes/${name}.webp`}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
    />
  );
}
