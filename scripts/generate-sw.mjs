// Generates public/sw.js from public/sw.template.js with a per-deploy
// version substituted into the cache name. Runs as part of `npm run build`
// (before `next build`) so every deployment ships a distinct service
// worker; browsers detect the byte change and fire `updatefound`.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const resolveVersion = () => {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12);
  if (sha) return sha;
  try {
    return execSync("git rev-parse --short=12 HEAD", {
      encoding: "utf8",
    }).trim();
  } catch {
    // No git available (tarball/vercel build without git metadata):
    // a build timestamp still guarantees a unique worker per deploy.
    return new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
  }
};

const version = resolveVersion();
const template = readFileSync("public/sw.template.js", "utf8");
const output = template.replaceAll("__SW_VERSION__", version);

writeFileSync("public/sw.js", output);
console.log(`[sw] generated public/sw.js (version ${version})`);
