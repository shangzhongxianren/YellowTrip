import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { changedPaths, classify } from "./changes.mjs";

const env = process.env;
const targets = ["admin", "backend", "android", "ios"];
const task = "yellow-trip-dev";
async function github(path, body) {
  const res = await fetch(
    env.GITHUB_API_URL + "/repos/" + env.GITHUB_REPOSITORY + path,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + env.GH_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw Error("GitHub " + path + " HTTP " + res.status);
  return res.json();
}
const [action, target] = process.argv.slice(2);
if (env.GITHUB_REF !== "refs/heads/dev") throw Error("Only dev can deploy");
if (action === "plan") {
  const head = await github("/git/ref/heads/dev");
  if (head.object.sha !== env.GITHUB_SHA)
    throw Error("Outdated run. Use latest dev commit.");
  const matrix = [];
  const deployAll = execFileSync("git", ["log", "-1", "--format=%s"], {
    encoding: "utf8",
  }).includes("[deploy all]");
  if (deployAll) console.log("Full dev deployment requested");
  for (const name of targets) {
    if (name === "ios" && env.ENABLE_IOS_RELEASE !== "true") {
      console.log("iOS releases are paused");
      continue;
    }
    const [last] = await github(
      "/deployments?task=" + task + "&environment=dev-" + name + "&per_page=1",
    );
    const { deploy, native } = classify(name, changedPaths(last?.sha));
    console.log(name, last?.sha ?? "initial", { deploy, native });
    if (!deploy && !deployAll) continue;
    const previous =
      typeof last?.payload === "string"
        ? JSON.parse(last.payload)
        : last?.payload;
    matrix.push({
      target: name,
      runner: name === "ios" ? "macos-15" : "ubuntu-latest",
      native,
      previous: previous ?? {},
    });
  }
  for (const group of ["web", "mobile"]) {
    const include = matrix.filter(
      ({ target }) =>
        (group === "mobile") === ["android", "ios"].includes(target),
    );
    appendFileSync(
      env.GITHUB_OUTPUT,
      group + "=" + JSON.stringify(include) + "\n",
    );
  }
} else if (action === "record" && targets.includes(target)) {
  // Only create a checkpoint after the external release has succeeded.
  const deployment = await github("/deployments", {
    ref: env.GITHUB_SHA,
    task,
    environment: "dev-" + target,
    auto_merge: false,
    required_contexts: [],
    production_environment: false,
    payload: JSON.parse(env.RELEASE_STATE || "{}"),
  });
  if (!deployment.id) throw Error("Missing deployment ID");
  await github("/deployments/" + deployment.id + "/statuses", {
    state: "success",
    log_url:
      env.GITHUB_SERVER_URL +
      "/" +
      env.GITHUB_REPOSITORY +
      "/actions/runs/" +
      env.GITHUB_RUN_ID,
  });
} else throw Error("Unknown CI command");
