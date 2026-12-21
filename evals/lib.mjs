// Shared helpers for the eval runners: scratch projects and headless agent runs.
import { cpSync, mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const EVALS_DIR = dirname(fileURLToPath(import.meta.url));
export const REPO_DIR = resolve(EVALS_DIR, "..");
export const SKILL_DIR = join(REPO_DIR, "skills", "legivel");

export function parseArgs(argv, defaults) {
  const out = { ...defaults };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

// A one-page PDF with a few lines of text, for queries that name an existing PDF.
export function tinyPdf(lines) {
  const esc = (s) => s.replace(/[\\()]/g, (c) => "\\" + c);
  const text = lines.map((l, i) => `BT /F1 12 Tf 72 ${760 - i * 18} Td (${esc(l)}) Tj ET`).join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}

const PDF_FIXTURES = {
  "statement.pdf": ["Account statement, November 2026", "Date        Description          Amount", "03.11.2026  Rent                 -950.00", "15.11.2026  Salary              3200.00"],
  "application.pdf": ["Application form", "Name: ____________", "Address: ____________"],
  "cover.pdf": ["Cover page", "Annual report 2026"],
  "report.pdf": ["Annual report 2026", "Page 1", "Page 2", "Page 3"],
  "contract.pdf": ["Service contract", "Clause 9: either party may end this contract with 60 days written notice."],
  "scan.pdf": ["Scanned document"],
};

// A scratch project: a git repository with the fixture files and, for with-skill runs, the skill in the agent's
// project skill folder. pdfFixtures adds the small PDFs that the trigger queries name.
export function makeWorkdir(dir, { withSkill, skillFolder = ".claude/skills", files = [], pdfFixtures = false }) {
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const f of files) cpSync(join(EVALS_DIR, f), join(dir, f.split("/").pop()));
  if (pdfFixtures) for (const [name, lines] of Object.entries(PDF_FIXTURES)) writeFileSync(join(dir, name), tinyPdf(lines));
  if (withSkill) cpSync(SKILL_DIR, join(dir, skillFolder, "legivel"), { recursive: true });
  spawnSync("git", ["init", "-q"], { cwd: dir });
  return dir;
}

// One headless Claude Code run. Project settings only, no MCP servers, no saved session. Calls onEvent for every
// stream-json event; onEvent may return "stop" to end the run early.
export function runClaude({ cwd, prompt, env = process.env, maxTurns = 40, allowedTools, permissionMode, settings,
  model, timeoutMs = 15 * 60 * 1000, onEvent = () => {} }) {
  const args = ["-p", prompt, "--output-format", "stream-json", "--verbose", "--setting-sources", "project",
    "--strict-mcp-config", "--no-session-persistence", "--max-turns", String(maxTurns)];
  if (allowedTools) args.push("--allowedTools", allowedTools);
  if (permissionMode) args.push("--permission-mode", permissionMode);
  if (settings) args.push("--settings", settings);
  if (model) args.push("--model", model);
  return new Promise((done) => {
    const started = Date.now();
    // Own process group, so a stop or a timeout also ends the commands the agent started.
    const child = spawn("claude", args, { cwd, env, stdio: ["ignore", "pipe", "pipe"], detached: true });
    const stop = () => { try { process.kill(-child.pid, "SIGTERM"); } catch { child.kill("SIGTERM"); } };
    const events = [];
    let buf = "", stderr = "", stopped = false, timedOut = false;
    const timer = setTimeout(() => { timedOut = true; stop(); }, timeoutMs);
    const take = (line) => {
      line = line.trim();
      if (!line) return;
      let ev;
      try { ev = JSON.parse(line); } catch { return; }
      events.push(ev);
      if (!stopped && onEvent(ev) === "stop") { stopped = true; stop(); }
    };
    child.stdout.on("data", (chunk) => {
      buf += chunk;
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) { take(buf.slice(0, nl)); buf = buf.slice(nl + 1); }
    });
    child.stderr.on("data", (c) => { stderr += c; });
    child.on("close", (code) => {
      take(buf);
      clearTimeout(timer);
      done({ events, code, stopped, timedOut, stderr: stderr.slice(-2000), duration_ms: Date.now() - started });
    });
  });
}

// Tool calls of a Claude Code stream-json run, in order.
export function toolCalls(events) {
  const calls = [];
  for (const ev of events) {
    if (ev.type !== "assistant") continue;
    for (const c of ev.message?.content ?? []) if (c.type === "tool_use") calls.push({ name: c.name, input: c.input });
  }
  return calls;
}

export function isSkillUse(call, name = "legivel") {
  if (call.name === "Skill") return String(call.input?.skill ?? call.input?.command ?? "").replace(/^\//, "").split(":").pop() === name;
  if (call.name === "Read") return /skills\/legivel\/SKILL\.md$/.test(String(call.input?.file_path ?? ""));
  return false;
}

export async function pool(items, size, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function lane() { while (next < items.length) { const i = next++; results[i] = await worker(items[i], i); } }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, lane));
  return results;
}
