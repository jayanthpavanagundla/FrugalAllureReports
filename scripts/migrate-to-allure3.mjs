// Replaces an Allure 2 report in public/<folder> with an Allure 3 report built
// from the same data.
//
//   node scripts/migrate-to-allure3.mjs <folder> "<report name>"
//
// 1. Rebuilds allure-results from the Allure 2 report (allure2-to-results.mjs).
// 2. Generates an Allure 3 report from them.
// 3. Keeps the Allure 2 JSON the hub reads (card stats + PDF export) under
//    public/<folder>/allure2-data/. Point the report's `dataPath` in src/main.jsx there.
// 4. Swaps the new report into public/<folder>.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [folder, reportName = folder] = process.argv.slice(2);
if (!folder) {
  console.error('usage: node scripts/migrate-to-allure3.mjs <folder> "<report name>"');
  process.exit(1);
}

const src = path.resolve("public", folder);
if (!fs.existsSync(path.join(src, "data", "test-cases"))) {
  console.error(`${src} is not an Allure 2 report (no data/test-cases). Already migrated?`);
  process.exit(1);
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), "allure3-"));
const results = path.join(work, "results");
const report = path.join(work, "report");
const node = process.execPath;

execFileSync(node, ["scripts/allure2-to-results.mjs", src, results], { stdio: "inherit" });
execFileSync(
  node,
  ["node_modules/allure/cli.js", "generate", results, "--output", report, "--name", reportName, "--clean"],
  { stdio: "inherit" },
);
if (!fs.existsSync(path.join(report, "index.html"))) throw new Error("Allure 3 did not produce index.html");

// The Allure 2 files src/main.jsx and src/reportPdf.js fetch. No attachments.
const keep = [
  "widgets/summary.json",
  "widgets/suites.json",
  "widgets/history-trend.json",
  "widgets/categories.json",
  "widgets/executors.json",
  "widgets/environment.json",
  "widgets/severity.json",
  "data/suites.json",
  "data/test-cases",
];
for (const rel of keep) {
  const from = path.join(src, rel);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(report, "allure2-data", rel), { recursive: true });
}

fs.rmSync(src, { recursive: true, force: true });
fs.cpSync(report, src, { recursive: true });
fs.rmSync(work, { recursive: true, force: true });
console.log(`public/${folder} is now an Allure 3 report.`);
