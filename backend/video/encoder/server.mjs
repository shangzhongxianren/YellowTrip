import { createServer } from "node:http";
import {
  createReadStream,
  createWriteStream,
  statSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { pipeline } from "node:stream/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createCipheriv, randomBytes } from "node:crypto";

const run = promisify(execFile);
const source = ["-protocol_whitelist", "file", "-f", "mov", "-i", "source.mp4"];
const options = { timeout: 600000, killSignal: "SIGKILL" };
const profiles = {
  low: [540, 25, 1100, 96],
  high: [720, 22, 2300, 128],
  fhd: [1080, 21, 4800, 160],
  qhd: [1440, 20, 8500, 192],
};
const result = {};
let state = "empty";
// A lost supervisor cannot leave a billable instance behind indefinitely.
const idle = setTimeout(() => process.exit(1), 180000).unref();
let attempt;
let encoding;

async function encode(mark) {
  const probe = JSON.parse(
    (
      await run(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration:stream=codec_type,width,height:stream_disposition=attached_pic",
          "-of",
          "json",
          ...source,
        ],
        { timeout: 15000 },
      )
    ).stdout,
  );
  const duration = Number(probe.format.duration);
  if (!(duration > 0 && Number.isFinite(duration))) throw Error("duration");
  const audio = probe.streams.some((s) => s.codec_type === "audio");
  const video = probe.streams.find(
    (s) => s.codec_type === "video" && !s.disposition?.attached_pic,
  );
  if (!video?.width || !video.height) throw Error("video dimensions");
  const shortEdge = Math.min(video.width, video.height);
  writeFileSync("mark.txt", mark);
  const base = ["-nostdin", "-loglevel", "error", "-y", ...source];
  await run(
    "ffmpeg",
    [
      ...base,
      "-map",
      "0:V:0",
      "-frames:v",
      "1",
      "-vf",
      "scale=720:-2",
      "-q:v",
      "2",
      "poster.jpg",
    ],
    options,
  );
  const outputs = Object.entries(profiles).filter(
    ([name, [edge]]) => name === "low" || shortEdge >= edge,
  );
  for (const [tier, [short, crf, peak, rate]] of outputs) {
    encoding = {
      tier,
      duration,
      edge: Math.min(shortEdge, short),
      step: Object.keys(result).length + 1,
      total: outputs.length,
    };
    mkdirSync(tier);
    const filters = [
      "fps=30",
      "scale=w='if(gt(iw,ih),-2,min(iw," +
        short +
        "))':h='if(gt(iw,ih),min(ih," +
        short +
        "),-2)'",
      "pad=ceil(iw/2)*2:ceil(ih/2)*2",
      "setsar=1",
    ];
    if (mark)
      filters.push(
        "drawtext=fontfile=font.ttc:textfile=mark.txt:expansion=none:fontsize=min(h/24\\,w/" +
          Math.max(12, Array.from(mark).length + 2) +
          "):fontcolor=white@0.85:box=1:boxcolor=black@0.4:boxborderw=4:x=w-tw-12:y=h-th-12",
      );
    await run(
      "ffmpeg",
      [
        ...base,
        ...(audio ? [] : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]),
        "-map",
        "0:V:0",
        "-map",
        audio ? "0:a:0" : "1:a:0",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-t",
        String(duration),
        "-vf",
        filters.join(","),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        String(crf),
        "-maxrate",
        peak + "k",
        "-bufsize",
        2 * peak + "k",
        "-pix_fmt",
        "yuv420p",
        "-g",
        "90",
        "-sc_threshold",
        "0",
        "-flags",
        "+cgop",
        "-af",
        "apad",
        "-c:a",
        "aac",
        "-b:a",
        rate + "k",
        "-ac",
        "2",
        "-ar",
        "48000",
        "-f",
        "hls",
        "-hls_flags",
        "temp_file",
        "-hls_time",
        "3",
        "-hls_playlist_type",
        "vod",
        "-hls_segment_filename",
        tier + "/%d.ts",
        tier + "/index.m3u8",
      ],
      {
        ...options,
        timeout: Math.min(
          3600000,
          Math.max(600000, Math.ceil(duration * 2000)),
        ),
      },
    );
    const list = readFileSync(tier + "/index.m3u8", "utf8");
    const durations = Array.from(list.matchAll(/#EXTINF:([\d.]+),/g), (m) =>
      Number(m[1]),
    );
    if (
      !durations.length ||
      Math.abs(durations.reduce((a, b) => a + b, 0) - duration) > 1 ||
      durations.some((n) => !(n > 0 && n <= 4))
    )
      throw Error("segments");
    // Read encoded sizes after autorotation and even-dimension scaling.
    const { stdout } = await run(
      "ffprobe",
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height",
        "-of",
        "json",
        tier + "/0.ts",
      ],
      { timeout: 15000 },
    );
    const { width, height } = JSON.parse(stdout).streams[0];
    const bandwidth = Math.max(
      (peak + rate) * 1100,
      ...durations.map((seconds, i) =>
        seconds >= 1
          ? Math.ceil((statSync(tier + "/" + i + ".ts").size * 8) / seconds)
          : 0,
      ),
    );
    result[tier] = {
      width,
      height,
      bandwidth,
      durations,
      key: randomBytes(16).toString("hex"),
    };
  }
  if (
    Object.values(result).some(
      (v) =>
        JSON.stringify(v.durations) !== JSON.stringify(result.low.durations),
    )
  )
    throw Error("unaligned variants");
}
createServer(async (req, res) => {
  idle.refresh();
  const end = (code) => res.writeHead(code).end();
  const name = req.url.slice(1);
  try {
    if (name === "ready") return end(204);
    if (req.method === "PUT" && name === "source" && state === "empty") {
      state = "receiving";
      let size = 0;
      await pipeline(
        req,
        async function* (body) {
          for await (const part of body) {
            idle.refresh();
            size += part.length;
            if (size > 1073741824) throw Error("size");
            yield part;
          }
        },
        createWriteStream("source.mp4"),
      );
      state = "idle";
      return end(204);
    }
    if (req.method === "POST" && name === "encode" && state === "idle") {
      const mark = decodeURIComponent(req.headers["x-mark"] || "");
      if (mark.length > 64) return end(400);
      attempt = req.headers["x-attempt"];
      state = "busy";
      encode(mark).then(
        () => {
          state = "done";
        },
        (e) => {
          console.error("encode failed", e.code, e.stderr?.slice(-512));
          state = "failed";
        },
      );
      return end(202);
    }
    if (attempt !== req.headers["x-attempt"]) return end(409);
    if (name === "poster.jpg" && req.method === "GET" && encoding) {
      res.writeHead(200, { "Content-Length": statSync(name).size });
      return await pipeline(createReadStream(name), res);
    }
    if (state === "busy") {
      if (encoding) {
        const { tier, duration, edge, step, total } = encoding;
        // VOD playlists may not appear until FFmpeg exits. Count closed segments only.
        const seconds =
          3 * readdirSync(tier).filter((name) => name.endsWith(".ts")).length;
        res.setHeader(
          "x-progress",
          JSON.stringify({
            edge,
            step,
            total,
            percent: Math.min(99, Math.floor((100 * seconds) / duration)),
          }),
        );
      }
      return end(202);
    }
    if (state !== "done" || req.method !== "GET") return end(409);
    if (name === "result") return res.end(JSON.stringify(result));
    const match = /^(low|high|fhd|qhd)\/(\d+)\.ts$/.exec(name);
    if (!match || !result[match[1]]?.durations[Number(match[2])])
      return end(404);
    const iv = Buffer.alloc(16);
    iv.writeUInt32BE(Number(match[2]), 12);
    const cipher = createCipheriv(
      "aes-128-cbc",
      Buffer.from(result[match[1]].key, "hex"),
      iv,
    );
    res.writeHead(200, {
      "Content-Length": (Math.floor(statSync(name).size / 16) + 1) * 16,
    });
    await pipeline(createReadStream(name), cipher, res);
  } catch {
    if (!res.headersSent) end(500);
    else res.destroy();
  }
}).listen(Number(process.env.PORT || 8080), process.env.HOST || "0.0.0.0");
