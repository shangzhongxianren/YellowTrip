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
