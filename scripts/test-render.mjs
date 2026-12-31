#!/usr/bin/env node
// Renders every tab of the site in a DOM shim and reports failures.
// Catches template bugs without needing a browser.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const dataJs = fs.readFileSync(path.join(ROOT, 'site', 'data.js'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'site', 'app.js'), 'utf8');

const made = [];
const stubEl = () => {
  const e = {
    innerHTML: '', textContent: '', style: {}, dataset: {}, value: '',
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {}, getAttribute() { return null; },
    addEventListener() {}, appendChild() {}, closest: () => null,
    querySelectorAll: () => [], querySelector: () => stubEl(),
    get content() { return { firstElementChild: stubEl() }; },
    set onclick(v) { this._onclick = v; }, get onclick() { return this._onclick; },
  };
  made.push(e);
  return e;
};

const ctx = {
  console,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  location: { hash: '' },
  document: {
    getElementById: () => stubEl(),
    querySelectorAll: () => [],
    createElement: () => stubEl(),
    documentElement: { setAttribute() {}, removeAttribute() {} },
    addEventListener() {},
  },
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.createContext(ctx);
vm.runInContext(dataJs, ctx, { filename: 'data.js' });
vm.runInContext(appJs, ctx, { filename: 'app.js' });

const names = vm.runInContext('TABS.map(t => t.id)', ctx);
let failures = 0;
let totalBytes = 0;

for (const id of names) {
  try {
    const html = vm.runInContext(`TABS.find(t => t.id === ${JSON.stringify(id)}).render()`, ctx);
    if (typeof html !== 'string' || html.length < 50) throw new Error(`produced ${html?.length ?? 0} chars`);
    if (/undefined|NaN|\[object Object\]/.test(html)) {
      const m = html.match(/.{0,70}(undefined|NaN|\[object Object\]).{0,70}/);
      throw new Error(`suspicious output: …${m[0]}…`);
    }
    const svgCount = (html.match(/<svg/g) || []).length;
    const tableCount = (html.match(/<table/g) || []).length;
    totalBytes += html.length;
    console.log(`  ok  ${id.padEnd(12)} ${String(Math.round(html.length / 1024) + ' KB').padStart(7)}  ${svgCount} svg, ${tableCount} tables`);
  } catch (e) {
    failures++;
    console.log(`  FAIL ${id.padEnd(12)} ${e.message}`);
  }
}

// --- every issue link must resolve to a real tab and a real anchor --------
const issues = vm.runInContext('K.issues', ctx);
const rendered = {};
const renderTab = (id) => {
  if (!(id in rendered)) {
    try { rendered[id] = vm.runInContext(`TABS.find(t => t.id === ${JSON.stringify(id)})?.render() ?? null`, ctx); }
    catch (_) { rendered[id] = null; }
  }
  return rendered[id];
};

let linkCount = 0;
let linkFailures = 0;
for (const issue of issues) {
  for (const link of issue.links || []) {
    linkCount++;
    const [tab, anchor] = String(link.href).split('/');
    const html = renderTab(tab);
    if (html == null) {
      linkFailures++;
      console.log(`  FAIL link "${link.label}" -> #${link.href} : no such tab "${tab}"`);
      continue;
    }
    if (anchor && !html.includes(`id="${anchor}"`)) {
      linkFailures++;
      console.log(`  FAIL link "${link.label}" -> #${link.href} : "${tab}" has no anchor "${anchor}"`);
    }
  }
}
if (linkCount && !linkFailures) console.log(`  ok  ${linkCount} issue links all resolve`);
if (!linkCount) console.log('  --  no issue links to check');

// --- hash parsing round-trips -------------------------------------------
const hashCases = [
  ['', 'overview', null, null],
  ['#cabinets', 'cabinets', null, null],
  ['#cabinets/cab-B1', 'cabinets', null, 'cab-B1'],
  ['#elevations/wall-W2', 'elevations', null, 'wall-W2'],
  // Written before the prototype was split: the anchor has to find its sub.
  ['#prototype/proto-checks', 'prototype', 'build', 'proto-checks'],
  ['#prototype/proto-boards', 'prototype', 'material', 'proto-boards'],
  ['#prototype', 'prototype', null, null],
  ['#prototype/material', 'prototype', 'material', null],
  ['#prototype/material/proto-onhand', 'prototype', 'material', 'proto-onhand'],
];
let hashFailures = 0;
for (const [hash, wantTab, wantSub, wantAnchor] of hashCases) {
  ctx.location.hash = hash;
  const got = vm.runInContext('parseHash()', ctx);
  if (got.tab !== wantTab || (got.sub ?? null) !== wantSub || (got.anchor ?? null) !== wantAnchor) {
    hashFailures++;
    console.log(`  FAIL hash "${hash}" -> ${JSON.stringify(got)}, wanted {tab:"${wantTab}",sub:${JSON.stringify(wantSub)},anchor:${JSON.stringify(wantAnchor)}}`);
  }
}
if (!hashFailures) console.log(`  ok  ${hashCases.length} hash routes parse correctly`);
ctx.location.hash = '';

// --- every sub-tab renders, and owns the anchors it claims ----------------
// A claimed anchor the sub does not render is only a bug if the tab renders it
// somewhere — then the router would send that deep link to the wrong sub. If
// nobody renders it, the section is simply switched off in this data (sample
// doors, the facade), and the claim is waiting for data that turns it back on.
let subFailures = 0;
let subCount = 0;
for (const tabId of names) {
  const subs = vm.runInContext(
    `(TABS.find(t => t.id === ${JSON.stringify(tabId)}).subs?.() ?? []).map(s => ({ id: s.id, label: s.label, anchors: s.anchors || [] }))`, ctx);
  for (const [i, s] of subs.entries()) {
    subCount++;
    let html;
    try {
      html = vm.runInContext(`TABS.find(t => t.id === ${JSON.stringify(tabId)}).subs()[${i}].render()`, ctx);
      if (typeof html !== 'string' || html.length < 50) throw new Error(`produced ${html?.length ?? 0} chars`);
    } catch (e) {
      subFailures++;
      console.log(`  FAIL ${tabId}/${s.id} : ${e.message}`);
      continue;
    }
    const absent = s.anchors.filter((a) => !html.includes(`id="${a}"`));
    const stolen = absent.filter((a) => renderTab(tabId)?.includes(`id="${a}"`));
    if (stolen.length) {
      subFailures++;
      console.log(`  FAIL ${tabId}/${s.id} : claims ${stolen.map((a) => `"${a}"`).join(', ')}, but another sub renders ${stolen.length === 1 ? 'it' : 'them'}`);
      continue;
    }
    const off = absent.length ? ` ${absent.length} off` : '';
    console.log(`  ok  ${(tabId + '/' + s.id).padEnd(24)} ${String(Math.round(html.length / 1024) + ' KB').padStart(7)}  ${s.anchors.length - absent.length} anchors${off}`);
  }
}
if (subCount && !subFailures) console.log(`  ok  ${subCount} sub-tabs render and own their anchors`);

// --- every 3D deep link points at a model the viewer can actually open ----
// The plan links into the viewer at a specific cabinet, front, drawer box or
// joint. Those ids are built in app.js from labels, and the catalogue builds
// them in parts3d.mjs from the same labels -- two places, so this is where
// they are made to agree. A link to a model that does not exist would open the
// viewer on an error, at the bench.
const { catalog } = await import('./lib/parts3d.mjs');
const known = new Set(catalog(vm.runInContext('K', ctx)).flatMap((g) => g.items.map((i) => i.id)));
const linked = new Set();
for (const tabId of names) {
  const html = renderTab(tabId) || '';
  for (const m of html.matchAll(/viewer\/\?model=([^"'&]+)/g)) linked.add(decodeURIComponent(m[1]));
}
let deepFailures = 0;
for (const id of linked) {
  if (!known.has(id)) {
    deepFailures++;
    console.log(`  FAIL 3D link -> "${id}" : the catalogue has no such model`);
  }
}
if (!linked.size) console.log('  --  no 3D deep links rendered');
else if (!deepFailures) console.log(`  ok  ${linked.size} 3D deep links all resolve`);

console.log(`\n${names.length - failures}/${names.length} tabs rendered, ${Math.round(totalBytes / 1024)} KB total`);
process.exit(failures + linkFailures + hashFailures + subFailures + deepFailures ? 1 : 0);
