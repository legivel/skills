#!/usr/bin/env node
// Compares the marked lists in skills/legivel/references/*.md with the live
// legivel API: the OpenAPI document and the tool list of the MCP server.
// It also checks that every file of this repository states the same version.
//
//   node scripts/check-live.mjs [--base https://api.legivel.com]
//
// Both live sources answer without a credential. The check sends none.
//
// A marked list looks like this in a reference file:
//
//   <!-- check:mcp-tools -->
//   - `render_pdf`: ...
//   - `get_usage`: ...
//   <!-- /check -->
//
// The name of a list item is its first text in backticks.
//
// What is compared:
//   render-fields       the names, with the OpenAPI RenderRequest and the MCP render_pdf arguments
//   features            the names, with the OpenAPI RenderFeatures and the MCP render_pdf features
//   mcp-tools           the names, with the MCP tools/list
//   error-codes         the names, with the OpenAPI ErrorEnvelope code enum
//   mcp-tool-arguments  table rows: a tool in the first cell, its arguments in backticks in the second
//
// For render-fields and features, the check also reads the value that an item states:
//   a default   written as  default `true`  or  `"pdf"` (default)
//   the values  written as  `"pdf"`, `"json"` or `"upload"`
// Each must equal the `default` and the `enum` of the live OpenAPI property.
//
// Exit 0: every list equals its live source, and the versions are equal.
// Exit 1: a list differs from its live source, a list is missing or malformed, or a version differs.
// Exit 2: the check could not run (no answer, or an answer in another shape).
//
// Node 20 or later. No dependencies.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_BASE = "https://api.legivel.com";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REFERENCES = join(ROOT, "skills", "legivel", "references");
const LIST_NAMES = ["render-fields", "features", "mcp-tools", "error-codes", "mcp-tool-arguments"];
// render_pdf takes the render fields, which the render-fields list covers.
const TOOLS_WITHOUT_ARGUMENT_ROW = ["render_pdf"];
const TIMEOUT_MS = 20_000;

class CannotRun extends Error {}

function parseArguments(argv) {
  let base = DEFAULT_BASE;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log("Usage: node scripts/check-live.mjs [--base <url>]\nDefault base: " + DEFAULT_BASE);
      process.exit(0);
    } else if (arg === "--base") {
      base = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--base=")) {
      base = arg.slice("--base=".length);
    } else {
      throw new CannotRun("Unknown argument: " + arg);
    }
  }
  if (!base || !/^https?:\/\//.test(base)) throw new CannotRun("--base needs an http or https address.");
  return { base: base.replace(/\/+$/, "") };
}

function readText(...parts) {
  return readFileSync(join(ROOT, ...parts), "utf8");
}

// Reads the version that each file states. plugin.json is the reference.
function readVersions() {
  const found = [];
  const add = (file, version) => found.push({ file, version: version ?? null });
  const json = (file) => {
    try {
      return JSON.parse(readText(file)).version;
    } catch {
      return null;
    }
  };
  add("plugin.json", json("plugin.json"));
  add(".claude-plugin/plugin.json", json(".claude-plugin/plugin.json"));
  const skill = readText("skills", "legivel", "SKILL.md").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  add("skills/legivel/SKILL.md (metadata.version)", skill?.[1].match(/^\s+version:\s*"?([^"\s]+)"?\s*$/m)?.[1]);
  const script = readText("skills", "legivel", "scripts", "render.py");
  add("skills/legivel/scripts/render.py (USER_AGENT)", script.match(/^USER_AGENT = "legivel-skill-render\/([^"]+)"/m)?.[1]);

  const reference = found[0].version;
  const problems = [];
  if (!reference) problems.push("plugin.json has no version.");
  for (const { file, version } of found.slice(1)) {
    if (!version) problems.push(`${file}: no version found.`);
    else if (reference && version !== reference) problems.push(`${file} says version ${version}, plugin.json says ${reference}.`);
  }
  return { version: reference, files: found.length, problems };
}

// Reads every marked list from the reference files: its bullet items and its table rows.
function readLists() {
  const lists = new Map();
  const problems = [];
  const files = readdirSync(REFERENCES).filter((name) => name.endsWith(".md")).sort();
  const block = /<!--\s*check:([a-z0-9-]+)\s*-->([\s\S]*?)<!--\s*\/check\s*-->/g;
  for (const name of files) {
    const path = join(REFERENCES, name);
    const text = readFileSync(path, "utf8");
    for (const match of text.matchAll(block)) {
      const [, listName, body] = match;
      const shown = relative(ROOT, path);
      if (lists.has(listName)) {
        problems.push(`List "${listName}" is marked twice: in ${lists.get(listName).file} and in ${shown}.`);
        continue;
      }
      const names = [];
      const texts = new Map();
      const rows = new Map();
      for (const line of body.split("\n")) {
        if (/^\s*[-*]\s/.test(line)) {
          const item = line.match(/^\s*[-*]\s+`([^`]+)`/);
          if (item) {
            names.push(item[1]);
            texts.set(item[1], line);
          } else {
            problems.push(`${shown}, list "${listName}": this item does not start with a name in backticks: ${line.trim()}`);
          }
        } else if (/^\s*\|/.test(line)) {
          const cells = line.trim().split("|").slice(1, -1).map((cell) => cell.trim());
          const tool = cells[0]?.match(/^`([^`]+)`$/);
          if (!tool) continue; // the header row and the rule under it
          const argumentNames = [...(cells[1] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((value) => /^[a-z][a-z0-9_]*$/.test(value));
          if (rows.has(tool[1])) problems.push(`${shown}, list "${listName}": the row for ${tool[1]} is there twice.`);
          rows.set(tool[1], argumentNames);
        }
      }
      lists.set(listName, { file: shown, names, texts, rows });
    }
  }
  for (const listName of LIST_NAMES) {
    if (!lists.has(listName)) problems.push(`No list is marked <!-- check:${listName} --> in ${relative(ROOT, REFERENCES)}.`);
  }
  return { lists, problems };
}

async function request(url, options, what) {
  let response;
  try {
    response = await fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    throw new CannotRun(`${what}: no answer from ${url} (${error.cause?.code ?? error.cause?.message ?? error.name}).`);
  }
  if (!response.ok) throw new CannotRun(`${what}: ${url} answered ${response.status}.`);
  try {
    return await response.json();
  } catch {
    throw new CannotRun(`${what}: ${url} did not answer with JSON.`);
  }
}

async function fetchOpenApi(base) {
  const document = await request(base + "/v1/openapi.json", { headers: { Accept: "application/json" } }, "OpenAPI document");
  const schemas = document?.components?.schemas ?? {};
  const renderProperties = schemas.RenderRequest?.properties ?? {};
  const featureProperties = schemas.RenderFeatures?.properties ?? {};
  const errorCodes = schemas.ErrorEnvelope?.properties?.code?.enum ?? [];
  if (Object.keys(renderProperties).length === 0) throw new CannotRun("OpenAPI document: components.schemas.RenderRequest.properties is missing.");
  if (Object.keys(featureProperties).length === 0) throw new CannotRun("OpenAPI document: components.schemas.RenderFeatures.properties is missing.");
  if (errorCodes.length === 0) throw new CannotRun("OpenAPI document: components.schemas.ErrorEnvelope.properties.code.enum is missing.");
  return { renderProperties, featureProperties, errorCodes, version: document.info?.version };
}

async function rpc(base, id, method, params) {
  const body = { jsonrpc: "2.0", id, method, ...(params ? { params } : {}) };
  const answer = await request(
    base + "/mcp",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify(body),
    },
    "MCP " + method,
  );
  if (answer.error) throw new CannotRun(`MCP ${method}: error ${answer.error.code} ${answer.error.message ?? ""}`.trim());
  return answer.result;
}

async function fetchMcp(base, clientVersion) {
  const initialized = await rpc(base, 1, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "legivel-skill-check", version: clientVersion },
  });
  const listed = await rpc(base, 2, "tools/list");
  const tools = listed?.tools;
  if (!Array.isArray(tools) || tools.length === 0) throw new CannotRun("MCP tools/list: the answer has no tools.");
  const render = tools.find((tool) => tool.name === "render_pdf");
  const renderArguments = Object.keys(render?.inputSchema?.properties ?? {});
  const renderFeatures = Object.keys(render?.inputSchema?.properties?.features?.properties ?? {});
  const toolArguments = new Map(tools.map((tool) => [tool.name, Object.keys(tool.inputSchema?.properties ?? {})]));
  return { toolNames: tools.map((tool) => tool.name), renderArguments, renderFeatures, toolArguments, protocol: initialized?.protocolVersion };
}

// Returns the lines of a diff, or an empty array when the two sets are equal.
function diff(listed, live) {
  const lines = [];
  const seen = new Set();
  for (const name of listed) {
    if (seen.has(name)) lines.push(`  twice in the list:        ${name}`);
    seen.add(name);
  }
  const liveSet = new Set(live);
  for (const name of live) if (!seen.has(name)) lines.push(`  + live has, the list lacks: ${name}`);
  for (const name of seen) if (!liveSet.has(name)) lines.push(`  - the list has, live lacks: ${name}`);
  return lines;
}

// Compares the default and the values that each item states with the live OpenAPI properties.
function valueLines(list, properties) {
  const lines = [];
  for (const [name, schema] of Object.entries(properties)) {
    const text = list.texts.get(name);
    if (text === undefined) continue; // the name diff reports a missing item
    const stated = text.match(/default `([^`]+)`/)?.[1] ?? text.match(/`([^`]+)` \(default\)/)?.[1];
    const hasLiveDefault = schema.default !== undefined && (schema.default === null || typeof schema.default !== "object");
    if (hasLiveDefault) {
      const live = JSON.stringify(schema.default);
      if (stated === undefined) lines.push(`  ${name}: live has the default ${live}, the item states none`);
      else if (stated !== live) lines.push(`  ${name}: the item states the default ${stated}, live has ${live}`);
    } else if (stated !== undefined) {
      lines.push(`  ${name}: the item states the default ${stated}, live has none`);
    }
    if (Array.isArray(schema.enum)) {
      const written = [...text.matchAll(/`"([^"`]+)"`/g)].map((m) => m[1]);
      for (const line of diff(written, schema.enum.map(String))) lines.push(`  ${name}, values:${line.replace(/^\s+/, " ")}`);
    }
  }
  return lines;
}

async function main() {
  const { base } = parseArguments(process.argv.slice(2));
  const versions = readVersions();
  const { lists, problems } = readLists();
  const [openapi, mcp] = await Promise.all([fetchOpenApi(base), fetchMcp(base, versions.version ?? "0.0.0")]);

  console.log(`Live sources: ${base}/v1/openapi.json (API ${openapi.version ?? "?"}), ${base}/mcp (protocol ${mcp.protocol ?? "?"})`);

  let failed = false;
  const report = (label, lines, okText) => {
    if (lines.length === 0) {
      console.log(`ok    ${label}: ${okText}`);
    } else {
      failed = true;
      console.log(`FAIL  ${label}`);
      for (const line of lines) console.log(line);
    }
  };

  report("versions", versions.problems.map((problem) => "  " + problem), `${versions.version} in ${versions.files} files`);
  for (const problem of problems) {
    failed = true;
    console.log("FAIL  " + problem);
  }

  const names = (listName) => lists.get(listName)?.names;
  const comparisons = [
    ["render-fields", "OpenAPI RenderRequest properties", names("render-fields"), Object.keys(openapi.renderProperties)],
    // The MCP tool takes the REST fields and adds idempotency_key (REST: the Idempotency-Key header).
    ["render-fields", "MCP render_pdf arguments, without idempotency_key", names("render-fields"), mcp.renderArguments.filter((name) => name !== "idempotency_key")],
    ["features", "OpenAPI RenderFeatures properties", names("features"), Object.keys(openapi.featureProperties)],
    ["features", "MCP render_pdf features", names("features"), mcp.renderFeatures],
    ["mcp-tools", "MCP tools/list", names("mcp-tools"), mcp.toolNames],
    ["error-codes", "OpenAPI ErrorEnvelope code enum", names("error-codes"), openapi.errorCodes],
  ];
  for (const [listName, source, listed, live] of comparisons) {
    if (!listed) continue;
    const lines = diff(listed, live);
    const label = `${listName} (${lists.get(listName).file}) against ${source}`;
    if (lines.length > 0) lines.unshift(`  the list has ${new Set(listed).size} names, live has ${live.length}`);
    report(label, lines, `${live.length} names`);
  }

  for (const [listName, properties, source] of [
    ["render-fields", openapi.renderProperties, "OpenAPI RenderRequest"],
    ["features", openapi.featureProperties, "OpenAPI RenderFeatures"],
  ]) {
    const list = lists.get(listName);
    if (!list) continue;
    const checked = Object.values(properties).filter((schema) => Array.isArray(schema.enum) || (schema.default !== undefined && typeof schema.default !== "object")).length;
    report(`${listName} (${list.file}) defaults and values against ${source}`, valueLines(list, properties), `${checked} properties with a default or values`);
  }

  const argumentRows = lists.get("mcp-tool-arguments");
  if (argumentRows) {
    const lines = [];
    const expected = mcp.toolNames.filter((name) => !TOOLS_WITHOUT_ARGUMENT_ROW.includes(name));
    for (const line of diff([...argumentRows.rows.keys()], expected)) lines.push(line.replace("the list", "the table"));
    for (const [tool, written] of argumentRows.rows) {
      const live = mcp.toolArguments.get(tool);
      if (!live) continue;
      for (const line of diff(written, live)) lines.push(`  ${tool}:${line.replace(/^\s+/, " ").replace("the list", "the row")}`);
    }
    report(`mcp-tool-arguments (${argumentRows.file}) against MCP tools/list`, lines, `${expected.length} tools`);
  }

  if (failed) {
    console.log("\nThe skill disagrees with the live API, or its files disagree. Update the files, then run the check again.");
    process.exit(1);
  }
  console.log("\nThe skill agrees with the live API.");
}

main().catch((error) => {
  if (error instanceof CannotRun) {
    console.error("The check could not run. " + error.message);
    process.exit(2);
  }
  console.error(error);
  process.exit(2);
});
