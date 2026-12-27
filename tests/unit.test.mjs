import test from 'node:test';
import assert from 'node:assert/strict';
import { apiBase } from '../src/config-util.js';
import { cell, csv } from '../src/export.js';
import { ticks } from '../src/charts.js';
import { chem, fmt, inr, sig } from '../src/util.js';
import { key } from '../src/state.js';

test('API origin: trailing slash removed, bad protocols and credentials refused', () => {
  assert.equal(apiBase('https://api.example.com/'), 'https://api.example.com');
  for (const bad of ['javascript:alert(1)', 'ftp://x', 'not a url', 'https://u:p@x.com']) assert.throws(() => apiBase(bad));
});
test('CSV: formula injection neutralised, quotes escaped, numbers untouched, BOM present', () => {
  for (const s of ['=1+1', '+A1', '-A1', '@SUM(A1)']) assert.ok(cell(s).startsWith("'"));
  assert.equal(cell(-5.2), '-5.2'); assert.equal(cell('a,"b"'), '"a,""b"""'); assert.ok(csv(['a'], [[1]]).startsWith('\ufeff'));
});
test('Axis ticks are round, ordered and inside the range', () => { const t = ticks(1287, 1622); assert.ok(t.length >= 3 && t.every((v, i) => v >= 1287 && v <= 1622.001 && (!i || v > t[i - 1]))); assert.ok(ticks(5, 5).length); });
test('Formatting: missing values, negative zero, Indian grouping, subscripts', () => { assert.equal(fmt(null), 'n/a'); assert.equal(fmt(-0.0001, 2), '0.00'); assert.equal(inr(210825), '₹2,10,825'); assert.equal(chem('Al2O3'), 'Al₂O₃'); assert.equal(sig(NaN), 'n/a'); });
test('Input key ignores blanks and order', () => { assert.equal(key({ a: 1, b: null }), key({ b: '', a: 1 })); assert.notEqual(key({ a: 1 }), key({ a: 2 })); });
