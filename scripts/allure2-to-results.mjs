// Rebuilds a raw `allure-results` folder from an already generated Allure 2 report,
// so the report can be regenerated with Allure 3 when the original results are gone.
//
//   node scripts/allure2-to-results.mjs <allure2-report-dir> <results-out-dir>
//
// Uses data/test-cases/*.json (one file per result, retries included) and
// data/attachments/*. Fixtures (before/after stages) become one container per test.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const [reportDir, outDir] = process.argv.slice(2);
if (!reportDir || !outDir) {
  console.error("usage: node scripts/allure2-to-results.mjs <allure2-report-dir> <results-out-dir>");
  process.exit(1);
}

const casesDir = path.join(reportDir, "data", "test-cases");
const attachDir = path.join(reportDir, "data", "attachments");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// Labels Allure 2 adds while generating; Allure 3 derives its own.
const DROP_LABELS = new Set(["resultFormat"]);

let missingAttachments = 0;
const copied = new Map(); // allure2 source -> results file name

function attachment(a) {
  if (!copied.has(a.source)) {
    const name = `${a.uid || path.parse(a.source).name}-attachment${path.extname(a.source)}`;
    const from = path.join(attachDir, a.source);
    if (fs.existsSync(from)) fs.copyFileSync(from, path.join(outDir, name));
    else missingAttachments++;
    copied.set(a.source, name);
  }
  return { name: a.name, source: copied.get(a.source), type: a.type };
}

function statusDetails(o) {
  const d = {};
  if (o.statusMessage) d.message = o.statusMessage;
  if (o.statusTrace) d.trace = o.statusTrace;
  if (o.flaky) d.flaky = true;
  return d;
}

function step(s) {
  return {
    name: s.name,
    status: s.status,
    statusDetails: statusDetails(s),
    stage: "finished",
    start: s.time?.start,
    stop: s.time?.stop,
    parameters: (s.parameters || []).map(({ name, value }) => ({ name, value })),
    attachments: (s.attachments || []).map(attachment),
    steps: (s.steps || []).map(step),
  };
}

// A fixture is a stage: same shape as a step.
const fixture = step;

const files = fs.readdirSync(casesDir).filter((f) => f.endsWith(".json"));
for (const file of files) {
  const tc = JSON.parse(fs.readFileSync(path.join(casesDir, file), "utf8"));
  const uuid = crypto.randomUUID();
  const stage = tc.testStage || {};

  const labels = (tc.labels || []).filter((l) => !DROP_LABELS.has(l.name));
  const has = (n) => labels.some((l) => l.name === n);
  if (tc.extra?.severity && !has("severity")) labels.push({ name: "severity", value: tc.extra.severity });
  for (const tag of tc.extra?.tags || []) {
    if (!labels.some((l) => l.name === "tag" && l.value === tag)) labels.push({ name: "tag", value: tag });
  }

  const result = {
    uuid,
    historyId: tc.historyId,
    testCaseId: tc.testId,
    name: tc.name,
    fullName: tc.fullName,
    status: tc.status,
    statusDetails: statusDetails(tc),
    stage: "finished",
    start: tc.time?.start,
    stop: tc.time?.stop,
    description: tc.description,
    descriptionHtml: tc.descriptionHtml,
    labels,
    links: (tc.links || []).map(({ name, url, type }) => ({ name, url, type })),
    parameters: (tc.parameters || []).map(({ name, value }) => ({ name, value })),
    attachments: (stage.attachments || []).map(attachment),
    steps: (stage.steps || []).map(step),
  };
  fs.writeFileSync(path.join(outDir, `${uuid}-result.json`), JSON.stringify(result));

  const befores = (tc.beforeStages || []).map(fixture);
  const afters = (tc.afterStages || []).map(fixture);
  if (befores.length || afters.length) {
    const cid = crypto.randomUUID();
    const container = { uuid: cid, children: [uuid], befores, afters };
    fs.writeFileSync(path.join(outDir, `${cid}-container.json`), JSON.stringify(container));
  }
}

console.log(
  `${reportDir}: ${files.length} results, ${copied.size} attachments` +
    (missingAttachments ? ` (${missingAttachments} missing)` : ""),
);
