// Freeze the rendition for this player to prevent restarts during handover.
export function selectVideo(url: string, wifi: boolean) {
  if (
    !/^https:\/\/media-dev\.mewpupu\.com\/(sample|trip-media\/[a-f0-9-]{36})\.mp4$/.test(
      url,
    )
  )
    return url;
  return url.slice(0, -4) + (wifi ? ".v1.wifi.mp4" : ".v1.mobile.mp4");
}

export function videoAspect(
  size: { width: number; height: number } | null | undefined,
  fallback: number,
) {
  if (
    size &&
    size.width > 0 &&
    size.height > 0 &&
    Number.isFinite(size.width / size.height)
  )
    return size.width / size.height;
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 16 / 9;
}

export function videoFrame(
  width: number,
  available: number,
  aspect: number,
  inset: number,
) {
  const fitHeight = Math.min(available, width / aspect);
  const endScale = Math.min(1, Math.max(1, available - inset) / fitHeight);
  const rotate = aspect > 1 && available > width;
  const fullScale = rotate ? Math.min(available / width, width / fitHeight) : 1;
  return { fitHeight, endScale, rotate, fullScale };
}

export function stablePath(path: string, manifest: string) {
  const lines = manifest.split(/\r?\n/);
  // Only use known sibling playlists from this ticket, including its midroll.
  for (const file of ["high.m3u8", "low.m3u8"]) {
    if (lines.includes(file))
      return path.replace(/\/master\.m3u8$/, "/" + file);
  }
  return path;
}
