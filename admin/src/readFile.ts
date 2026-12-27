import type { Block } from "./Article";
import { businessError } from "@yellow-trip/contract/schemas";
export function readFile(file: File): Promise<Block & { poster?: Blob }> {
  const video = file.type.startsWith("video/");
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const el = document.createElement(video ? "video" : "img");
    function fail(message: string) {
      URL.revokeObjectURL(url);
      reject(new Error(message));
    }
    el.onerror = () => fail(businessError("READ_FILE"));
    if (el instanceof HTMLVideoElement) {
      el.preload = "auto";
      el.muted = true;
      el.playsInline = true;
      el.onloadeddata = () => {
        if (!Number.isFinite(el.duration) || el.duration <= 0)
          return fail(businessError("DURATION"));
        if (el.duration > 900) return fail(businessError("TOO_LONG"));
        const canvas = document.createElement("canvas");
        const scale = Math.min(
          1,
          1280 / Math.max(el.videoWidth, el.videoHeight),
        );
        canvas.width = Math.max(1, Math.round(el.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(el.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) return fail(businessError("READ_FILE"));
        context.drawImage(el, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (poster) =>
            poster
              ? resolve({
                  poster,
                  type: "video",
                  value: url,
                  width: el.videoWidth,
                  height: el.videoHeight,
                  durationMs: Math.round(el.duration * 1000),
                })
              : fail(businessError("READ_FILE")),
          "image/jpeg",
          0.85,
        );
      };
    } else
      el.onload = () =>
        resolve({
          type: "image",
          value: url,
          width: el.naturalWidth,
          height: el.naturalHeight,
        });
    el.src = url;
  });
}
