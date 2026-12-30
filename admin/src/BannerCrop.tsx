import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const width = 1200,
  height = 360;
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));
export function BannerCrop({
  file,
  onCancel,
  onDone,
}: {
  file: File;
  onCancel: () => void;
  onDone: (file: File) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [position, move] = useState({ x: 0, y: 0, scale: 1 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth,
        h = img.naturalHeight;
      if (w < width || h < height || w * h > 40000000) {
        setError(
          "原图为 " +
            w +
            " × " +
            h +
            " 像素，请选择宽至少 1200、高至少 360 且不超过 4000 万像素的图片。",
        );
        return;
      }
      const scale = Math.max(width / w, height / h);
      move({ scale, x: (w * scale - width) / 2, y: (h * scale - height) / 2 });
      setImage(img);
    };
    img.onerror = () => setError("无法读取这张图片，请更换文件");
    img.src = url;
    return () => {
      img.onload = img.onerror = null;
      URL.revokeObjectURL(url);
      el.close();
    };
  }, [file]);
  const { x, y, scale } = position;
  const w = image?.naturalWidth ?? width,
    h = image?.naturalHeight ?? height;
  const min = Math.max(width / w, height / h);
  useEffect(() => {
    if (!image) return;
    const ctx = canvas.current!.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, -x, -y, w * scale, h * scale);
  }, [image, x, y, w, h, scale]);
  function zoom(value: number) {
    move({
      x: clamp(
        ((x + width / 2) * value) / scale - width / 2,
        w * value - width,
      ),
      y: clamp(
        ((y + height / 2) * value) / scale - height / 2,
        h * value - height,
      ),
      scale: value,
    });
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onCancel();
      }}
      className="m-auto w-[min(92vw,800px)] rounded-2xl p-6 text-foreground bg-background backdrop:bg-black/50"
    >
      <h2 className="font-bold text-lg">裁剪横幅</h2>
      <p className="my-3 text-sm text-muted-foreground">
        拖动图片调整位置，输出 1200 × 360 像素。右下角会显示广告标记。
      </p>
      {image && (
        <>
          <div className="relative">
            <canvas
              width={width}
              height={height}
              ref={canvas}
              className="w-full rounded-xl cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const ratio =
                  width / e.currentTarget.getBoundingClientRect().width;
                drag.current = {
                  x: e.clientX * ratio + x,
                  y: e.clientY * ratio + y,
                };
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onPointerMove={(e) => {
                if (
                  !drag.current ||
                  !e.currentTarget.hasPointerCapture(e.pointerId)
                )
                  return;
                const ratio =
                  width / e.currentTarget.getBoundingClientRect().width;
                move({
                  scale,
                  x: clamp(
                    drag.current.x - e.clientX * ratio,
                    w * scale - width,
                  ),
                  y: clamp(
                    drag.current.y - e.clientY * ratio,
                    h * scale - height,
                  ),
                });
              }}
            />
            <span className="absolute bottom-[7%] right-[2%] rounded bg-black/60 text-white px-2 text-xs pointer-events-none">
              广告
            </span>
          </div>
          <div className="flex gap-4 items-center mt-4 text-sm">
            <label className="flex flex-1 gap-3">
              缩放
              <input
                className="flex-1 min-w-0"
                type="range"
                min={min}
                max={1}
                step="any"
                disabled={min === 1}
                value={scale}
                onChange={(e) => zoom(+e.target.value)}
              />
            </label>
            {Math.round((scale / min) * 100)}%
            <Button
              variant="outline"
              onClick={() =>
                move({
                  scale: min,
                  x: (w * min - width) / 2,
                  y: (h * min - height) / 2,
                })
              }
            >
              重置
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          取消
        </Button>
        <Button
          disabled={!image || saving}
          onClick={() => {
            setSaving(true);
            canvas.current!.toBlob(
              (blob) => {
                if (!blob) {
                  setSaving(false);
                  setError("裁剪失败，请重试");
                  return;
                }
                onDone(new File([blob], "banner.jpg", { type: "image/jpeg" }));
              },
              "image/jpeg",
              0.94,
            );
          }}
        >
          确认裁剪并上传
        </Button>
      </div>
    </dialog>
  );
}
