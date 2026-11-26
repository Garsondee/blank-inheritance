// The QC bot against the real repo (tier 2): every report and decision on disk is well-formed, the files the bot writes
// round-trip byte for byte, and the focus names a real episode.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DECISIONS_DIR, FOCUS_FILE, REPORTS_DIR, ROOT, fullPath, readJson } from "../../tools/qc-bot/lib.mjs";
import { listReports, readDecisions } from "../../tools/qc-bot/decisions.mjs";
import { lintReport, proposalFingerprint, reportPath } from "../../tools/qc-bot/proposals.mjs";
import { renderReport } from "../../tools/qc-bot/report.mjs";
import { loadModel } from "../../tools/qc-bot/model.mjs";

const reports = listReports(ROOT);

test("the focus is a list of real plan episodes", () => {
  const focus = readJson(ROOT, FOCUS_FILE);
  assert.ok(Array.isArray(focus.episodes) && focus.episodes.length > 0);
  const model = loadModel(ROOT);
  const headings = new Set(model.plan.map((r) => r.episode));
  for (const e of focus.episodes) assert.ok(headings.has(e), `${e} is not an episode heading in canon/plan/`);
});

test("every report has its Markdown copy, and the copy is the report as it is now", () => {
  for (const { file, report } of reports) {
    const md = file.replace(/\.json$/, ".md");
    assert.ok(fs.existsSync(fullPath(ROOT, md)), `${md} is missing (run qc render)`);
    assert.equal(fs.readFileSync(fullPath(ROOT, md), "utf8").replace(/\r\n/g, "\n"), renderReport(report), `${md} is out of date (run qc render)`);
  }
});

test("every decision is about a proposal that exists, carries its fingerprint, and keeps Ingram's note", () => {
  const byId = new Map(reports.flatMap(({ report }) => report.proposals.map((p) => [p.id, { p, report }])));
  for (const [id, d] of readDecisions(ROOT)) {
    assert.ok(byId.has(id), `${DECISIONS_DIR}/${id}.json is about a proposal no report holds`);
    const { p, report } = byId.get(id);
    assert.equal(d.reportId, report.id);
    assert.equal(d.scene, report.scene);
    assert.equal(d.fingerprint, p.fingerprint);
    assert.ok(["accept", "decline", "discuss"].includes(d.decision));
    assert.equal(typeof d.note, "string");
    if (p.kind === "question" && d.decision === "accept") assert.ok(p.options.some((o) => o.label === d.choice), `${id}: the chosen option is not one of the question's options`);
  }
});

// 3 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is quarantine/tests/qc-bot/corpus.test.mjs.
