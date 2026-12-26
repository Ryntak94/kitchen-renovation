#!/usr/bin/env node
// Checks the collected layout and prints anything that looks wrong.
// Exits non-zero if there are errors, so you can wire it into a pre-build step.

import fs from 'node:fs';
import path from 'node:path';
import { compute } from './lib/compute.mjs';
import { style, heading, note } from './lib/ask.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'kitchen.json');

if (!fs.existsSync(DATA_FILE)) {
  console.error(style.red(`No data at ${path.relative(ROOT, DATA_FILE)}. Run: node scripts/collect.mjs`));
  process.exit(1);
}

const kitchen = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const payload = compute(kitchen);

const icon = { error: style.red('✗'), warning: style.yellow('!'), info: style.blue('i') };
const order = { error: 0, warning: 1, info: 2 };

heading(`${payload.generatedFor} — ${payload.issues.length} item(s)`);
if (!payload.issues.length) {
  console.log(style.green('  Nothing flagged.'));
} else {
  const sorted = [...payload.issues].sort((a, b) => order[a.severity] - order[b.severity]);
  for (const i of sorted) {
    console.log(`  ${icon[i.severity]} ${style.bold(i.scope || '')} ${i.message}`);
    if (i.fix) console.log(style.dim(`      → ${i.fix}`));
  }
}

heading('Totals');
const t = payload.totals;
note(`${t.cabinets} cabinets (${t.base} base, ${t.wall} wall, ${t.tall} tall) — ${t.doors} doors, ${t.drawers} drawers`);
note(`${t.partCount} parts, ${t.sheets} sheets of plywood nested`);
note(`${t.counterLinearFt} lf of butcher block, ${t.backsplashSqFt} sq ft of backsplash`);
note(`Estimate $${t.grandTotal.toLocaleString()} — ${t.shopHours} shop hours over ~${t.elapsedDays} elapsed days`);
note(`Backsplash $${payload.backsplash.total} against the $${payload.backsplash.cap} cap` +
  (payload.backsplash.overBudget ? style.red('  OVER') : style.green(`  $${payload.backsplash.headroom} headroom`)));

const { warning } = payload.issueCounts;
const errors = payload.issues.filter((i) => i.severity === 'error');
const blocking = errors.filter((i) => i.blocking !== false);
const budget = errors.filter((i) => i.blocking === false);

console.log('');
if (budget.length) {
  console.log(style.yellow(`${budget.length} budget issue(s) — over a cap you set, but nothing that stops you building.`));
}
if (blocking.length) {
  console.log(style.red(`${blocking.length} error(s) and ${warning || 0} warning(s). Fix the errors before cutting anything.`));
  process.exit(1);
}
console.log(style.green(`No buildability errors. ${warning || 0} warning(s) worth a look.`));
