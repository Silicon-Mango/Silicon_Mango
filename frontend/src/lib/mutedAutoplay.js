/**
 * Ref callback for background videos (<video autoPlay loop muted playsInline>).
 * React sets `muted` as a DOM property but never writes the `muted` attribute, and some browsers
 * (notably iOS Safari) only allow inline autoplay when the attribute is present. This restores the
 * legacy markup's behaviour.
 */
export function mutedAutoplay(video) {
  if (!video) return;
  video.defaultMuted = true;
  video.muted = true;
  video.setAttribute("muted", "");
  const playing = video.play?.();
  if (playing && typeof playing.catch === "function") playing.catch(() => {});
}
