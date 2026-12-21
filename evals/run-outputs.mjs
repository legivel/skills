// Output evals: each task of evals.json runs with the skill and without it, in fresh scratch projects
// (https://agentskills.io/skill-creation/evaluating-skills.md). Grade the results with evals/grade.py.
//
//   node evals/run-outputs.mjs --out <dir> [--iteration 1] [--only 1,3] [--configs with_skill,without_skill]
//                              [--model <id>] [--settings <file>] [--work <dir>]
//
// Tasks with "key": true need LEGIVEL_API_KEY in the environment: the with-skill run renders for real and uses one
// document of that account. At most one with-skill run and one baseline run go at the same time, so the account's
// one-render-at-a-time limit is not hit by the runner itself.
//
// Writes <out>/iteration-<n>/eval-<name>/<config>/: outputs/ (the files the agent made), transcript.jsonl,
// final.txt (the agent's last message) and timing.json.
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { EVALS_DIR, parseArgs, makeWorkdir, runClaude, pool } from "./lib.mjs";

const opt = parseArgs(process.argv.slice(2), { iteration: "1", configs: "with_skill,without_skill", settings: join(EVALS_DIR, "eval-settings.json") });
if (!opt.out) { console.error("usage: node evals/run-outputs.mjs --out <dir> [--iteration 1] [--only 1,3]"); process.exit(2); }
const out = resolve(opt.out, `iteration-${opt.iteration}`);
const work = resolve(opt.work || join(tmpdir(), "legivel-skill-evals", `outputs-${opt.iteration}`));
const spec = JSON.parse(readFileSync(join(EVALS_DIR, "evals.json"), "utf8"));
const only = opt.only ? new Set(String(opt.only).split(",").map(Number)) : null;
const evals = spec.evals.filter((e) => !only || only.has(e.id));
const configs = String(opt.configs).split(",");
const hasKey = Boolean(process.env.LEGIVEL_API_KEY);
if (evals.some((e) => e.key) && !hasKey) { console.error("LEGIVEL_API_KEY is not set; tasks with \"key\": true need it"); process.exit(2); }

const FIXTURES = new Set(["statement.pdf", "application.pdf", "cover.pdf", "report.pdf", "contract.pdf", "scan.pdf", ".git", ".claude", ".venv", "venv", "node_modules", "__pycache__"]);
const TOOLS = "Bash,Read,Write,Edit,Glob,Grep,WebFetch,WebSearch,Skill";

async function runOne({ ev, config }) {
  const dir = join(out, `eval-${ev.name}`, config);
  const cwd = makeWorkdir(join(work, ev.name, config), { withSkill: config === "with_skill", files: ev.files ?? [] });
  mkdirSync(join(dir, "outputs"), { recursive: true });
  const env = { ...process.env, PIP_REQUIRE_VIRTUALENV: "1", npm_config_prefix: join(cwd, ".npm-global") };
  if (!ev.key) delete env.LEGIVEL_API_KEY;
  console.log(`start ${ev.name} ${config}`);
  const res = await runClaude({ cwd, prompt: ev.prompt, env, maxTurns: 40, allowedTools: TOOLS, permissionMode: "acceptEdits",
    settings: opt.settings, model: opt.model, timeoutMs: 15 * 60 * 1000 });
  writeFileSync(join(dir, "transcript.jsonl"), res.events.map((e) => JSON.stringify(e)).join("\n") + "\n");
  const result = res.events.findLast((e) => e.type === "result");
  writeFileSync(join(dir, "final.txt"), String(result?.result ?? "") + "\n");
  for (const name of readdirSync(cwd)) {
    if (FIXTURES.has(name)) continue;
    const p = join(cwd, name);
    if (statSync(p).isFile()) cpSync(p, join(dir, "outputs", name));
  }
  const u = result?.usage ?? {};
  const timing = { duration_ms: res.duration_ms, total_tokens: (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
    output_tokens: u.output_tokens ?? null, num_turns: result?.num_turns ?? null, cost_usd: result?.total_cost_usd ?? null,
    model: res.events.find((e) => e.type === "system" && e.subtype === "init")?.model ?? null, exit: res.code, timed_out: res.timedOut,
    result_subtype: result?.subtype ?? null };
  writeFileSync(join(dir, "timing.json"), JSON.stringify(timing, null, 2) + "\n");
  console.log(`done  ${ev.name} ${config}: ${Math.round(res.duration_ms / 1000)} s, ${timing.num_turns} turns, ${result?.subtype ?? "no result"}`);
}

const jobs = (config) => evals.map((ev) => ({ ev, config }));
await Promise.all(configs.map((c) => pool(jobs(c), 1, runOne)));
console.log(`results in ${out}`);
