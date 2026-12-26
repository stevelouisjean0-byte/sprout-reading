import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { load, render } from '../tools/build-audit.mjs';

const matrix = load();
const fields = ['id', 'feature', 'existing', 'status', 'evidence', 'files', 'gap', 'planned', 'priority', 'dependencies', 'test', 'acceptance'];
const rows = [...matrix.requirements, ...matrix.supplement, ...matrix.cells];
const two = (n: number) => String(n).padStart(2, '0');

test('the audit has one row for every requirement and every language capability', () => {
  assert.deepEqual(matrix.requirements.map((r: { id: string }) => r.id), Array.from({ length: 41 }, (_, i) => two(i + 1)));
  assert.deepEqual(matrix.supplement.map((r: { id: string }) => r.id), Array.from({ length: 27 }, (_, i) => 'S' + two(i + 1)));
  assert.equal(matrix.languages.length, 10);
  assert.equal(matrix.capabilities.length, 18);
  const wanted = matrix.languages.flatMap((l: { code: string }) => matrix.capabilities.map((c: { key: string }) => `L-${l.code}-${c.key}`));
  assert.deepEqual(matrix.cells.map((c: { id: string }) => c.id), wanted);
});

test('every row carries all twelve fields, a known status and a priority', () => {
  for (const row of rows) {
    for (const field of fields) assert.ok(typeof row[field] === 'string' && row[field].trim(), `${row.id} needs ${field}`);
    assert.ok(matrix.statuses.includes(row.status), `${row.id} has the status ${row.status}`);
    assert.match(row.priority, /^P[0-4]$/, row.id);
  }
});

test('a row is complete only with a met acceptance result, and never the other way round', () => {
  for (const row of rows) assert.equal(row.status === 'COMPLETE', /^Met/.test(row.acceptance), `${row.id}: ${row.status} with "${row.acceptance}"`);
});

test('every plan step has acceptance criteria and a way to verify them', () => {
  assert.equal(new Set(matrix.plan.map((s: { step: string }) => s.step)).size, matrix.plan.length);
  for (const step of matrix.plan) for (const field of ['work', 'requirements', 'needs', 'state', 'acceptance', 'verification'])
    assert.ok(step[field].trim(), `Step ${step.step} needs ${field}`);
});

test('scores stay inside the rubric and the scorecard uses the scored categories', () => {
  const names = new Set(matrix.categoryScores.map((c: { category: string }) => c.category));
  assert.equal(names.size, 14);
  for (const { category, score, evidence } of matrix.categoryScores) assert.ok(score >= 0 && score <= 10 && evidence.trim(), category);
  assert.equal(matrix.scorecard.length, 8);
  for (const { category, score, target, from } of matrix.scorecard) {
    assert.ok(score >= 0 && score <= target && target <= 10, category);
    for (const part of from.split('; ')) assert.ok(names.has(part), `${category} is built from ${part}`);
  }
  assert.equal(matrix.targets.length, 10);
});

test('the readable pages match the matrix they are built from', () => {
  for (const [name, text] of Object.entries(render(matrix)))
    assert.equal(fs.readFileSync(new URL('../docs/audit/' + name, import.meta.url), 'utf8'), text, `Run node tools/build-audit.mjs to rebuild ${name}.`);
});
