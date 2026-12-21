import { spawnSync } from "node:child_process";
import fs from "node:fs";

const [label, cmd, ...args] = process.argv.slice(2);
const t0 = performance.now();
const res = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
const ms = Math.round(performance.now() - t0);
try {
  fs.appendFileSync(".bench-timings.jsonl", JSON.stringify({ label, ms, code: res.status ?? 1, ts: Date.now() }) + "\n");
} catch {}
process.exit(res.status ?? 1);
