// Trigger evals: does the agent load the skill for a query? Each query runs --runs times in a fresh scratch project
// with the skill installed. A should-trigger query passes when its trigger rate is above 0.5; a should-not-trigger
// query passes when it is below 0.5 (https://agentskills.io/skill-creation/optimizing-descriptions.md).
//
//   node evals/run-triggers.mjs --out <dir> [--runs 3] [--parallel 4] [--set train|validation|all] [--model <id>]
//                               [--settings <file>] [--only t01,n02] [--work <dir>]
//   node evals/run-triggers.mjs --out <dir> --rescore    (scores the saved transcripts again)
//
// The runs get no LEGIVEL_API_KEY, so nothing is rendered. A run stops as soon as the skill is loaded, or after
// 4 agent turns. The scratch projects go to --work (default: a folder in the system temp folder), outside any
// project, so no other CLAUDE.md reaches the runs. Writes <out>/trigger-results.json and one transcript per run in <out>/transcripts/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { EVALS_DIR, parseArgs, makeWorkdir, runClaude, toolCalls, isSkillUse, pool } from "./lib.mjs";

const opt = parseArgs(process.argv.slice(2), { runs: "3", parallel: "4", set: "all", settings: join(EVALS_DIR, "eval-settings.json") });
if (!opt.out) { console.error("usage: node evals/run-triggers.mjs --out <dir> [--runs 3] [--parallel 4]"); process.exit(2); }
const out = resolve(opt.out);
const work = resolve(opt.work || join(tmpdir(), "legivel-skill-evals", "triggers"));
mkdirSync(join(out, "transcripts"), { recursive: true });
const spec = JSON.parse(readFileSync(join(EVALS_DIR, "trigger-queries.json"), "utf8"));
const only = opt.only ? new Set(String(opt.only).split(",")) : null;
const queries = spec.queries.filter((q) => (opt.set === "all" || q.set === opt.set) && (!only || only.has(q.id)));
const runs = opt.rescore ? null : Number(opt.runs);
const env = { ...process.env };
delete env.LEGIVEL_API_KEY;

const jobs = opt.rescore ? [] : queries.flatMap((q) => Array.from({ length: runs }, (_, r) => ({ q, r: r + 1 })));
if (!opt.rescore) console.log(`${jobs.length} runs: ${queries.length} queries x ${runs}`);

// Claude Code loads a skill with its Skill tool; that call is the trigger. A Read of SKILL.md is recorded apart: an
// agent may read the file as part of the folder it works on (seen on n05, «write a README for this repository»).
const isTrigger = (c) => c.name === "Skill" && isSkillUse(c);
const score = (events) => {
  const calls = toolCalls(events);
  return { triggered: calls.some(isTrigger), read_skill_file: calls.some((c) => c.name === "Read" && isSkillUse(c)),
    first_tools: calls.slice(0, 4).map((c) => c.name), other_skills: calls.filter((c) => c.name === "Skill" && !isSkillUse(c)).map((c) => c.input?.skill) };
};
const readEvents = (tag) => readFileSync(join(out, "transcripts", `${tag}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

const results = opt.rescore
  ? JSON.parse(readFileSync(join(out, "trigger-results.json"), "utf8")).runs.map((row) => ({ ...row, ...score(readEvents(`${row.id}-r${row.run}`)) }))
  : await pool(jobs, Number(opt.parallel), async ({ q, r }) => {
  const tag = `${q.id}-r${r}`;
  const cwd = makeWorkdir(join(work, tag), { withSkill: true, pdfFixtures: true, files: ["files/README.md", "files/sales.csv", "files/chapter1.md"] });
  const res = await runClaude({
    cwd, prompt: q.query, env, maxTurns: 4, settings: opt.settings, model: opt.model, timeoutMs: 4 * 60 * 1000,
    onEvent: (ev) => (ev.type === "assistant" && toolCalls([ev]).some(isTrigger) ? "stop" : undefined),
  });
  writeFileSync(join(out, "transcripts", `${tag}.jsonl`), res.events.map((e) => JSON.stringify(e)).join("\n") + "\n");
  const init = res.events.find((e) => e.type === "system" && e.subtype === "init");
  const row = { id: q.id, run: r, ...score(res.events), skills_listed: init?.skills ?? null, model: init?.model ?? null,
    duration_ms: res.duration_ms, timed_out: res.timedOut, exit: res.code, stderr: res.code && !res.stopped ? res.stderr : "" };
  console.log(`${tag} ${q.should_trigger ? "should" : "should-not"} -> ${row.triggered ? "TRIGGERED" : "not triggered"} (${Math.round(res.duration_ms / 1000)} s)`);
  return row;
});

const perQuery = queries.map((q) => {
  const rows = results.filter((x) => x.id === q.id);
  const triggers = rows.filter((x) => x.triggered).length;
  const rate = triggers / rows.length;
  const pass = q.should_trigger ? rate > 0.5 : rate < 0.5;
  const reads = rows.filter((x) => x.read_skill_file && !x.triggered).length;
  return { id: q.id, set: q.set, should_trigger: q.should_trigger, query: q.query, triggers, runs: rows.length, trigger_rate: rate, pass, skill_file_read_without_trigger: reads };
});
const sum = (f) => { const s = perQuery.filter(f); return { passed: s.filter((x) => x.pass).length, total: s.length }; };
const summary = {
  agent: "claude-code", model: results.find((x) => x.model)?.model ?? null, runs_per_query: Math.max(...perQuery.map((x) => x.runs)),
  should_trigger: sum((x) => x.should_trigger), should_not_trigger: sum((x) => !x.should_trigger),
  train: sum((x) => x.set === "train"), validation: sum((x) => x.set === "validation"), all: sum(() => true),
};
writeFileSync(join(out, "trigger-results.json"), JSON.stringify({ summary, queries: perQuery, runs: results }, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
