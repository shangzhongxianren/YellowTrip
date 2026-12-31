import { createServer } from "node:http";
import {
  createReadStream,
  createWriteStream,
  statSync,
  readFileSync,
  existsSync,
  unlinkSync,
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
  low: [360, 25, 700, 96],
  high: [720, 22, 2300, 128],
  fhd: [1080, 21, 4800, 160],
};
const result = {};
let state = "empty";
// A lost supervisor cannot leave a billable instance behind indefinitely.
const idle = setTimeout(() => process.exit(1), 180000).unref();
let attempt;
let encoding;
let received = 0;
// FFmpeg renames each .ts atomically. Keep metadata after R2 acknowledges
// a segment, so long movies never need space for all three outputs on disk.
const files = [];
const tracks = {};
let released = 0;
let pendingBytes = 0;
// Commit a group only when every output has closed the same segment.
function collect(finished = false) {
  const tiers = Object.keys(tracks);
  for (;;) {
    const i = tracks.low.sizes.length;
    if (
      !tiers.every(
        (tier) =>
          existsSync(tier + "/" + i + ".ts") &&
          (finished || existsSync(tier + "/" + (i + 1) + ".ts")),
      )
    )
      return;
    for (const tier of tiers) {
      const name = tier + "/" + i + ".ts";
      const bytes = statSync(name).size;
      tracks[tier].sizes.push(bytes);
      pendingBytes += bytes;
      files.push(name);
    }
  }
}
function release(count) {
  if (!Number.isInteger(count) || count < released || count > files.length)
    throw Error("Invalid cursor");
  while (released < count) {
    const name = files[released++];
    // The first segment is needed to probe the actual coded dimensions.
    if (!name.endsWith("/0.ts")) {
      pendingBytes -= statSync(name).size;
      unlinkSync(name);
    }
  }
}

async function encode(mark, streaming) {
  const probe = JSON.parse(
    (
      await run(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration:stream=codec_type,width,height,duration:stream_disposition=attached_pic",
          "-of",
          "json",
          ...source,
        ],
        { timeout: 15000 },
      )
    ).stdout,
  );

  const audio = probe.streams.some((s) => s.codec_type === "audio");
  const video = probe.streams.find(
    (s) => s.codec_type === "video" && !s.disposition?.attached_pic,
  );
  if (!video?.width || !video.height) throw Error("video dimensions");
  // Audio can outlast the video. Use the actual video timeline for aligned HLS.
  const duration =
    Number(video.duration) > 0
      ? Number(video.duration)
      : Number(probe.format.duration);
  if (!(duration > 0 && Number.isFinite(duration))) throw Error("duration");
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
  // Map one decoded input into multiple independent HLS muxers.
  const args = [
    ...base,
    ...(audio ? [] : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]),
  ];
  encoding = {
    duration,
    edges: outputs.map(([, [edge]]) => Math.min(shortEdge, edge)),
  };
  for (const [tier, [short, crf, peak, rate]] of outputs) {
    mkdirSync(tier);
    tracks[tier] = { sizes: [], key: randomBytes(16).toString("hex") };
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
    args.push(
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
      "superfast",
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
    );
  }
  const task = run("ffmpeg", args, {
    ...options,
    timeout: Math.min(
      2147483647,
      Math.max(600000, Math.ceil(duration * outputs.length * 4000)),
    ),
  });
  // Reserve space for the 10 GiB source even if object storage slows down.
  let paused = false;
  const monitor =
    streaming &&
    process.platform === "linux" &&
    setInterval(() => {
      try {
        collect();
        if (!paused && pendingBytes > 256 * 1024 ** 2) {
          task.child.kill("SIGSTOP");
          paused = true;
        } else if (paused && pendingBytes < 128 * 1024 ** 2) {
          task.child.kill("SIGCONT");
          paused = false;
        }
      } catch {
        task.child.kill("SIGKILL");
      }
    }, 2000);
  try {
    await task;
  } finally {
    if (monitor) clearInterval(monitor);
  }
  collect(true);
  for (const [tier, [, , peak, rate]] of outputs) {
    const list = readFileSync(tier + "/index.m3u8", "utf8");
    const durations = Array.from(list.matchAll(/#EXTINF:([\d.]+),/g), (m) =>
      Number(m[1]),
    );
    if (
      !durations.length ||
      tracks[tier].sizes.length !== durations.length ||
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
    const { sizes, key } = tracks[tier];
    const bandwidth = durations.reduce(
      (max, seconds, i) =>
        seconds >= 1
          ? Math.max(max, Math.ceil(((sizes[i] + 16) * 8) / seconds))
          : max,
      (peak + rate) * 1100,
    );
    const average = Math.ceil(
      (sizes.reduce((sum, n) => sum + (Math.floor(n / 16) + 1) * 16, 0) * 8) /
        duration,
    );
    result[tier] = {
      average,
      width,
      height,
      bandwidth,
      durations,
      key,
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
    if (
      req.method === "PUT" &&
      name === "source" &&
      (state === "empty" || state === "partial")
    ) {
      const offset = Number(req.headers["x-offset"] ?? 0);
      if (
        offset !== received ||
        (received && attempt !== req.headers["x-attempt"])
      )
        return end(409);
      attempt = req.headers["x-attempt"];
      state = "receiving";
      let size = received;
      await pipeline(
        req,
        async function* (body) {
          for await (const part of body) {
            idle.refresh();
            size += part.length;
            if (size > 10 * 1024 ** 3) throw Error("size");
            yield part;
          }
        },
        createWriteStream("source.mp4", { flags: received ? "a" : "w" }),
      );
      if (size <= received) throw Error("empty batch");
      received = size;
      state = req.headers["x-more"] === "1" ? "partial" : "idle";
      return end(204);
    }
    if (req.method === "POST" && name === "encode" && state === "idle") {
      const mark = decodeURIComponent(req.headers["x-mark"] || "");
      if (mark.length > 64) return end(400);
      attempt = req.headers["x-attempt"];
      state = "busy";
      encode(mark, req.headers["x-stream"] === "1").then(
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
    if (name === "result") {
      res.setHeader("x-layout", "interleaved");
      release(Number(req.headers["x-saved"] ?? 0));
    }
    if (state === "busy" && name === "result") {
      if (encoding) {
        const { duration, edges } = encoding;
        // VOD playlists may not appear until FFmpeg exits. Count closed segments only.
        collect();
        const seconds = 3 * tracks.low.sizes.length;
        res.setHeader(
          "x-segments",
          JSON.stringify(
            Object.fromEntries(
              Object.entries(tracks).map(([t, v]) => [t, v.sizes.length]),
            ),
          ),
        );
        res.setHeader(
          "x-progress",
          JSON.stringify({
            edges,
            percent: Math.min(99, Math.floor((100 * seconds) / duration)),
          }),
        );
      }
      return end(202);
    }
    if (!["busy", "done"].includes(state) || req.method !== "GET")
      return end(409);
    if (name === "result") return res.end(JSON.stringify(result));
    const match = /^(low|high|fhd)\/(\d+)\.ts$/.exec(name);
    if (!match || !tracks[match[1]]?.sizes[Number(match[2])]) return end(404);
    const iv = Buffer.alloc(16);
    iv.writeUInt32BE(Number(match[2]), 12);
    const cipher = createCipheriv(
      "aes-128-cbc",
      Buffer.from(tracks[match[1]].key, "hex"),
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
