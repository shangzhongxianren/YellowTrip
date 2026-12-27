import { createServer } from "node:http";
import { createReadStream, createWriteStream, statSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const source = ["-protocol_whitelist", "file", "-f", "mov", "-i", "source.mp4"];
const profiles = {
  "poster.jpg": [720],
  "mobile.mp4": [360, 27, 460, 64],
  "wifi.mp4": [720, 22, 1800, 128],
};
const options = { timeout: 600000, killSignal: "SIGKILL" };
let state = "empty";
// One isolated process per source. Bound cost even if the Worker disconnects.
setTimeout(() => process.exit(1), 780000).unref();
async function encode(name) {
  const [short, crf, peak, audio] = profiles[name];
  const scale =
    "scale=w='if(gt(iw,ih),-2,min(iw," +
    short +
    "))':h='if(gt(iw,ih),min(ih," +
    short +
    "),-2)',pad=ceil(iw/2)*2:ceil(ih/2)*2";
  const args = [
    "-nostdin",
    "-loglevel",
    "error",
    "-y",
    ...source,
    "-map",
    "0:V:0",
    "-map_metadata",
    "-1",
    "-map_chapters",
    "-1",
    "-vf",
    scale,
  ];
  if (!crf) args.push("-frames:v", "1", "-q:v", "2");
  else {
    const { stdout } = await run(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        ...source,
      ],
      { timeout: 15000 },
    );
    const duration = Number(stdout);
    if (!(duration > 0 && duration <= 901)) throw Error("duration");
    const rate = Math.min(peak, Math.floor(380000 / duration) - audio);
    args.push(
      "-map",
      "0:a:0?",
      "-t",
      "900",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      String(crf),
      "-maxrate",
      rate + "k",
      "-bufsize",
      2 * rate + "k",
      "-pix_fmt",
      "yuv420p",
      "-force_key_frames",
      "expr:gte(t,n_forced*2)",
      "-c:a",
      "aac",
      "-b:a",
      audio + "k",
      "-ac",
      "2",
      "-movflags",
      "+faststart",
    );
  }
  await run("ffmpeg", [...args, name], options);
}
createServer(async (req, res) => {
  const end = (status) => res.writeHead(status).end();
  const name = req.url.slice(1);
  try {
    if (name === "ready") return end(204);
    if (req.method === "PUT" && name === "source" && state === "empty") {
      const size = Number(req.headers["content-length"]);
      if (!(size >= 16 && size <= 52428800)) return end(413);
      state = "receiving";
      await pipeline(req, createWriteStream("source.mp4"));
      state = "idle";
      return end(204);
    }
    if (!Object.hasOwn(profiles, name)) return end(404);
    if (req.method === "POST" && state === "idle") {
      state = "busy";
      encode(name).then(
        () => {
          state = name;
        },
        () => {
          state = "failed";
        },
      );
      return end(202);
    }
    if (state === "busy") return end(202);
    if (state !== name || req.method !== "GET") return end(409);
    const size = statSync(name).size;
    if (size < 16 || size > 52428800) return end(413);
    res.writeHead(200, { "Content-Length": size });
    state = "idle";
    await pipeline(createReadStream(name), res);
  } catch {
    if (!res.headersSent) end(500);
    else res.destroy();
  }
}).listen(8080, "0.0.0.0");
