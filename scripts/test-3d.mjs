#!/usr/bin/env node
// Checks the 3D viewer without a browser, in two passes.
//
//   1. Every model in the catalogue builds, has geometry, and that geometry
//      is finite, closed-looking and the right size.
//   2. Every model renders from all eight corner views and actually puts ink
//      on the canvas -- a camera pointing the wrong way draws nothing, and a
//      drawing nobody can see is the failure mode that matters here.
//   3. site/viewer.js is loaded against a DOM shim, so a typo in the wiring
//      fails here rather than in front of you.

import fs from 'node:fs';
import path from 'node:path';
import { compute } from './lib/compute.mjs';
import { catalog, buildModel, explode } from './lib/parts3d.mjs';
import { surface, creases, bounds } from './lib/solid.mjs';
import { target, clear, frame, render } from './lib/raster.mjs';
import { CORNERS } from './lib/views3d.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const payload = compute(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kitchen.json'), 'utf8')));

let failures = 0;
const fail = (what, why) => { console.error(`  FAIL  ${what}: ${why}`); failures++; };
const finite = (n) => Number.isFinite(n);

// ---- 1 + 2: geometry and ink ---------------------------------------------

const ids = catalog(payload).flatMap((g) => g.items.map((i) => i.id));
let rects = 0, lines = 0;

for (const id of ids) {
  const model = buildModel(payload, id);
  if (!model) { fail(id, 'buildModel returned nothing'); continue; }
  if (!model.parts.length) { fail(id, 'no parts'); continue; }

  for (const p of model.parts) {
    if (!p.solid.length) { fail(id, `part "${p.label}" has no geometry`); continue; }
    for (const b of p.solid) {
      if (![b.x0, b.y0, b.z0, b.x1, b.y1, b.z1].every(finite)) fail(id, `part "${p.label}" has a non-finite corner`);
      if (b.x1 <= b.x0 || b.y1 <= b.y0 || b.z1 <= b.z0) fail(id, `part "${p.label}" has an inverted box`);
    }
    const s = surface(p.solid);
    if (!s.length) fail(id, `part "${p.label}" has no surface`);
    rects += s.length;
    lines += creases(s).length;
  }

  // Exploding must move parts without losing any.
  const apart = explode(model, 0.6);
  if (apart.length !== model.parts.length) fail(id, 'explode changed the part count');
  const b0 = bounds(model.parts.flatMap((p) => p.solid));
  const b1 = bounds(apart.flatMap((p) => p.solid));
  const grew = (b1.x1 - b1.x0) >= (b0.x1 - b0.x0) - 1e-6
    && (b1.y1 - b1.y0) >= (b0.y1 - b0.y0) - 1e-6
    && (b1.z1 - b1.z0) >= (b0.z1 - b0.z0) - 1e-6;
  if (!grew) fail(id, 'exploding made the model smaller');

  // Render every corner view small and count ink.
  const W = 160, H = 130;
  for (const v of CORNERS) {
    const t = target(W, H);
    clear(t, [250, 248, 245]);
    const cam = frame(model.parts, { azimuth: v.azimuth, elevation: v.elevation }, W, H);
    render(t, model.parts, cam);
    let ink = 0, edge = 0;
    for (let i = 0; i < W * H; i++) {
      const r = t.color[i * 4], g = t.color[i * 4 + 1], bl = t.color[i * 4 + 2];
      if (r !== 250 || g !== 248 || bl !== 245) ink++;
      const x = i % W, y = (i / W) | 0;
      if ((x < 2 || y < 2 || x > W - 3 || y > H - 3) && (r !== 250 || g !== 248 || bl !== 245)) edge++;
    }
    if (ink < W * H * 0.02) fail(`${id} @ ${v.label}`, `only ${ink} px drawn`);
    if (edge > 0) fail(`${id} @ ${v.label}`, `${edge} px touch the frame edge -- the model does not fit`);
    for (const p of model.parts) { p._rects = undefined; p._lines = undefined; }
  }
}

console.log(`${ids.length} models, ${rects} surface rects, ${lines} drawn edges, ${ids.length * 8} renders`);

// ---- 3: the viewer page, against a DOM shim ------------------------------

const made = new Map();
class El {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.style = {};
    this.textContent = ''; this.innerHTML = ''; this.value = ''; this.checked = false;
    this.clientWidth = 900; this.clientHeight = 700; this.width = 0; this.height = 0;
    this._cls = new Set(); this._on = {};
    this.classList = {
      add: (c) => this._cls.add(c), remove: (c) => this._cls.delete(c),
      toggle: (c, on) => (on === undefined ? (this._cls.has(c) ? this._cls.delete(c) : this._cls.add(c)) : on ? this._cls.add(c) : this._cls.delete(c)),
      contains: (c) => this._cls.has(c),
    };
    this.parentElement = this;
  }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._cls].join(' '); }
  appendChild(c) { this.children.push(c); c.parentElement = this; return c; }
  append(...c) { c.forEach((x) => this.appendChild(x)); }
  addEventListener(k, fn) { (this._on[k] ||= []).push(fn); }
  removeEventListener() {}
  setAttribute() {} getAttribute() { return null; } removeAttribute() {}
  querySelector(sel) { return this.children.find((c) => sel.includes(c.tagName.toLowerCase())) || new El('input'); }
  querySelectorAll() { return []; }
  getContext() { return { putImageData: (img) => { this._painted = img; } }; }
  toDataURL() { return 'data:,'; }
  setPointerCapture() {}
  click() {}
  fire(k, ev = {}) { (this._on[k] || []).forEach((f) => f({ preventDefault() {}, stopPropagation() {}, target: this, ...ev })); }
}
const byId = (id) => { if (!made.has(id)) made.set(id, new El()); return made.get(id); };

globalThis.ImageData = class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } };
globalThis.requestAnimationFrame = (fn) => { fn(); return 1; };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
globalThis.location = { hash: '' };
globalThis.document = {
  getElementById: byId,
  createElement: (tag) => new El(tag),
  documentElement: new El('html'),
  addEventListener() {},
};
globalThis.window = globalThis;
globalThis.window.KITCHEN = payload;
globalThis.window.addEventListener = () => {};
globalThis.devicePixelRatio = 1;

try {
  await import(path.join(ROOT, 'site', 'viewer.js'));
  const picker = byId('v-model');
  const options = picker.children.reduce((a, g) => a + g.children.length, 0);
  if (options !== ids.length) fail('viewer.js', `picker lists ${options} models, catalogue has ${ids.length}`);
  if (!byId('v-corners').children.length) fail('viewer.js', 'no corner-view buttons were built');
  if (!byId('v-parts').children.length) fail('viewer.js', 'no parts were listed');
  if (!byId('v-subtitle').textContent) fail('viewer.js', 'no model loaded');

  // The canvas has to actually have been painted, with real colours. A NaN
  // channel from a missing CSS variable would get this far and draw nothing.
  const img = byId('v-canvas')._painted;
  if (!img) fail('viewer.js', 'nothing was ever put on the canvas');
  else {
    let ink = 0, bad = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      if (!Number.isFinite(img.data[i])) bad++;
      if (img.data[i] !== img.data[0] || img.data[i + 1] !== img.data[1] || img.data[i + 2] !== img.data[2]) ink++;
    }
    if (bad) fail('viewer.js', `${bad} non-finite pixels`);
    if (ink < img.width * img.height * 0.02) fail('viewer.js', `canvas is ${ink} px of ink -- effectively blank`);
    else console.log(`viewer.js loaded: "${byId('v-subtitle').textContent}", ${byId('v-parts').children.length} parts listed, ${img.width}x${img.height} canvas painted (${Math.round(100 * ink / (img.width * img.height))}% ink)`);
  }
} catch (e) {
  fail('viewer.js', `${e.message}\n${e.stack.split('\n').slice(1, 4).join('\n')}`);
}

if (failures) { console.error(`\n${failures} failure(s).`); process.exit(1); }
console.log('3D viewer OK.');
