export function releaseLaunchOverlay() {}

// Web and unconfigured builds never make OTA requests.
export function syncUpdates() {
  return undefined;
}
