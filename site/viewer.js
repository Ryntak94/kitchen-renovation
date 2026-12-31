// The 3D viewer. Geometry, camera and rasteriser are the same modules
// scripts/render3d.mjs uses, so what you spin here is what prints there.

import { catalog, buildModel, explode } from '../scripts/lib/parts3d.mjs';
import { target, clear, frame, render } from '../scripts/lib/raster.mjs';
import { CORNERS, FACES } from '../scripts/lib/views3d.mjs';
import { bounds } from '../scripts/lib/solid.mjs';
import { fmtIn } from '../scripts/lib/frac.mjs';

const payload = window.KITCHEN;
const $ = (id) => document.getElementById(id);
const canvas = $('v-canvas'), ctx = canvas.getContext('2d', { alpha: false });

const state = {
  id: null, model: null, shown: [], hidden: new Set(), selected: null,
  azimuth: -32, elevation: 22, zoom: 1, panX: 0, panY: 0,
  exploded: 0, perspective: false, lines: true, dragging: false,
};

// ---- palette: the site's own wood colours, light or dark ------------------

// A missing or non-hex custom property has to fall back, not produce NaN:
// one NaN channel paints the whole model transparent and the canvas reads
// as "nothing rendered".
const hex = (s) => {
  const h = String(s || '').trim().replace('#', '');
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(h)) return null;
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
};
let palette = {};
function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, dflt) => hex(cs.getPropertyValue(name)) || dflt;
  palette = {
    bg: v('--bg', [250, 248, 245]),
    line: v('--text', [40, 34, 28]),
    accent: v('--accent', [138, 90, 43]),
    ply: { color: v('--ply', [234, 210, 173]), edge: v('--ply-edge', [196, 155, 100]) },
    plyThin: { color: v('--ply', [238, 217, 184]), edge: v('--ply-edge', [202, 163, 110]) },
    hardwood: { color: v('--hardwood', [220, 174, 114]), edge: v('--ply-edge', [188, 138, 80]) },
  };
  // 1/2" and 1/4" stock reads a shade lighter than the 3/4", so two sheets in
  // one drawing can be told apart without inventing a colour for either.
  palette.plyThin = {
    color: palette.ply.color.map((c) => Math.min(255, c * 1.07)),
    edge: palette.ply.edge.map((c) => Math.min(255, c * 1.07)),
  };
}

const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

function paint(parts) {
  for (const p of parts) {
    const m = palette[p.mat] || palette.ply;
    const sel = p.id === state.selected;
    p.color = sel ? mix(m.color, palette.accent, 0.42) : m.color;
    p.edge = sel ? mix(m.edge, palette.accent, 0.42) : m.edge;
    p.lineColor = palette.line;
  }
}

// ---- model picker ---------------------------------------------------------

const groups = catalog(payload);
const flat = groups.flatMap((g) => g.items.map((it) => it.id));

function buildPicker() {
  const sel = $('v-model');
  sel.innerHTML = '';
  for (const g of groups) {
    const og = document.createElement('optgroup');
    og.label = g.group;
    for (const it of g.items) {
      const o = document.createElement('option');
      o.value = it.id; o.textContent = it.label;
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  sel.addEventListener('change', () => load(sel.value));
}

function load(id) {
  const model = buildModel(payload, id);
  if (!model) return;
  state.id = id;
  state.model = model;
  state.hidden = new Set();
  state.selected = null;
  state.exploded = model.explodeDefault || 0;
  state.zoom = 1; state.panX = 0; state.panY = 0;
  if (model.view) { state.azimuth = model.view.azimuth; state.elevation = model.view.elevation; }
  $('v-model').value = id;
  $('v-subtitle').textContent = `${model.label} — ${model.subtitle}`;
  $('v-model-note').textContent = model.note || '';
  $('v-explode').value = Math.round(state.exploded * 100);
  $('v-zoom').value = 100;
  $('v-part-note').textContent = 'Click a part in the list.';
  buildPartList();
  rebuild();
  location.hash = id;
}

function partDims(p) {
  const b = bounds(p.solid);
  return [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].map((n) => fmtIn(n)).join(' × ');
}

function buildPartList() {
  const ul = $('v-parts');
  ul.innerHTML = '';
  for (const p of state.model.parts) {
    const li = document.createElement('li');
    li.dataset.id = p.id;
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = true;
    cb.addEventListener('click', (e) => {
      e.stopPropagation();
      if (cb.checked) state.hidden.delete(p.id); else state.hidden.add(p.id);
      li.classList.toggle('off', !cb.checked);
      rebuild();
    });
    const name = document.createElement('span');
    name.className = 'v-pname';
    name.textContent = p.label + (p.qty ? ` ×${p.qty}` : '');
    const dim = document.createElement('span');
    dim.className = 'v-pdim';
    dim.textContent = partDims(p);
    li.append(cb, name, dim);
    li.addEventListener('click', () => select(p.id));
    ul.appendChild(li);
  }
}

function select(id) {
  state.selected = state.selected === id ? null : id;
  for (const li of $('v-parts').children) li.classList.toggle('on', li.dataset.id === state.selected);
  const p = state.model.parts.find((x) => x.id === state.selected);
  $('v-part-note').textContent = p ? `${p.label} — ${partDims(p)}\n\n${p.note}` : 'Click a part in the list.';
  paint(state.shown);
  dirty();
}

/** Rebuild the geometry actually drawn. Only visibility and explode change
 *  it, so orbiting never pays for the surface extraction again. */
function rebuild() {
  state.shown = explode(state.model, state.exploded).filter((p) => !state.hidden.has(p.id));
  paint(state.shown);
  dirty();
}

// ---- drawing --------------------------------------------------------------

let buf = null;
let pending = false;

function dirty() { if (!pending) { pending = true; requestAnimationFrame(draw); } }

function draw() {
  pending = false;
  const stage = canvas.parentElement;
  const cssW = Math.max(1, stage.clientWidth), cssH = Math.max(1, stage.clientHeight);
  // Always 2x and downscaled by the browser -- the whole kitchen renders in
  // about 11 ms at 1800x1400, so there is no reason to drop quality while
  // spinning. Only an unusually large window falls back to 1x.
  const ss = cssW * cssH * 4 > 4.5e6 ? 1 : 2;
  const W = Math.round(cssW * ss), H = Math.round(cssH * ss);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; buf = null; }
  if (!buf || buf.w !== W || buf.h !== H) buf = target(W, H);
  clear(buf, palette.bg);
  if (state.shown.length) {
    const cam = frame(state.shown, {
      azimuth: state.azimuth, elevation: state.elevation,
      zoom: state.zoom, perspective: state.perspective ? 1 : 0,
    }, W, H);
    const k = (W / cssW) / cam.scale;
    cam.centre = cam.centre.map((c, i) => c - cam.right[i] * state.panX * k + cam.up[i] * state.panY * k);
    render(buf, state.shown, cam, { lines: state.lines });
  }
  ctx.putImageData(new ImageData(buf.color, W, H), 0, 0);
  const b = state.shown.length ? bounds(state.shown.flatMap((p) => p.solid)) : null;
  $('v-hud').textContent = b
    ? `az ${Math.round(norm180(state.azimuth))}°  el ${Math.round(state.elevation)}°\n`
      + `${fmtIn(b.x1 - b.x0)} w × ${fmtIn(b.y1 - b.y0)} h × ${fmtIn(b.z1 - b.z0)} d`
    : '';
  markActiveView();
}

const norm180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

// ---- view presets ---------------------------------------------------------

function buildViews() {
  CORNERS.forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'btn'; b.textContent = `${i + 1}. ${v.label}`;
    b.dataset.az = v.azimuth; b.dataset.el = v.elevation;
    b.addEventListener('click', () => setView(v));
    $('v-corners').appendChild(b);
  });
  FACES.forEach((v) => {
    const b = document.createElement('button');
    b.className = 'btn'; b.textContent = `${v.hint} ${v.label}`;
    b.dataset.az = v.azimuth; b.dataset.el = v.elevation;
    b.addEventListener('click', () => setView(v));
    $('v-faces').appendChild(b);
  });
}

function setView(v) {
  state.azimuth = v.azimuth; state.elevation = v.elevation;
  dirty();
}

function markActiveView() {
  for (const b of [...$('v-corners').children, ...$('v-faces').children]) {
    const on = Math.abs(norm180(Number(b.dataset.az) - state.azimuth)) < 0.6
      && Math.abs(Number(b.dataset.el) - state.elevation) < 0.6;
    b.classList.toggle('on', on);
  }
}

// ---- input ----------------------------------------------------------------

let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 1 || e.button === 2 };
  state.dragging = true;
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.pan) { state.panX += dx; state.panY += dy; }
  else {
    state.azimuth = norm180(state.azimuth - dx * 0.5);
    state.elevation = Math.max(-89.9, Math.min(89.9, state.elevation + dy * 0.5));
  }
  dirty();
});
const endDrag = () => { if (!drag) return; drag = null; state.dragging = false; canvas.classList.remove('dragging'); dirty(); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  state.zoom = Math.max(0.3, Math.min(8, state.zoom * (e.deltaY > 0 ? 0.9 : 1.1)));
  $('v-zoom').value = Math.round(state.zoom * 100);
  dirty();
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
  const n = Number(e.key);
  if (n >= 1 && n <= 8) { setView(CORNERS[n - 1]); return; }
  const f = FACES.find((v) => v.hint.toLowerCase() === e.key.toLowerCase());
  if (f) { setView(f); return; }
  if (e.key === '[') step(-1);
  if (e.key === ']') step(1);
});

function step(d) {
  const i = flat.indexOf(state.id);
  load(flat[(i + d + flat.length) % flat.length]);
}

// ---- controls -------------------------------------------------------------

$('v-prev').addEventListener('click', () => step(-1));
$('v-next').addEventListener('click', () => step(1));
$('v-explode').addEventListener('input', (e) => {
  state.exploded = Number(e.target.value) / 100;
  $('v-explode-val').textContent = state.exploded ? `${e.target.value}%` : '';
  rebuild();
});
$('v-zoom').addEventListener('input', (e) => { state.zoom = Number(e.target.value) / 100; dirty(); });
$('v-fit').addEventListener('click', () => {
  state.zoom = 1; state.panX = 0; state.panY = 0; $('v-zoom').value = 100; dirty();
});
$('v-persp').addEventListener('click', (e) => {
  state.perspective = !state.perspective;
  e.target.textContent = `Perspective: ${state.perspective ? 'on' : 'off'}`;
  dirty();
});
$('v-lines').addEventListener('click', (e) => {
  state.lines = !state.lines;
  e.target.textContent = `Edges: ${state.lines ? 'on' : 'off'}`;
  dirty();
});
$('v-all').addEventListener('click', () => {
  state.hidden.clear();
  for (const li of $('v-parts').children) { li.querySelector('input').checked = true; li.classList.remove('off'); }
  rebuild();
});
$('v-isolate').addEventListener('click', () => {
  if (!state.selected) return;
  state.hidden = new Set(state.model.parts.filter((p) => p.id !== state.selected).map((p) => p.id));
  for (const li of $('v-parts').children) {
    const on = li.dataset.id === state.selected;
    li.querySelector('input').checked = on;
    li.classList.toggle('off', !on);
  }
  rebuild();
});
$('v-png').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = `${state.id}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
});
$('v-theme').addEventListener('click', () => {
  const now = document.documentElement.getAttribute('data-theme');
  const next = now === 'dark' ? 'light' : now === 'light' ? '' : 'dark';
  if (next) document.documentElement.setAttribute('data-theme', next);
  else document.documentElement.removeAttribute('data-theme');
  try { localStorage.setItem('kitchen-theme', next); } catch { /* private mode */ }
  readPalette(); paint(state.shown); dirty();
});

// ---- go -------------------------------------------------------------------

try {
  const saved = localStorage.getItem('kitchen-theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
} catch { /* private mode */ }

readPalette();
buildPicker();
buildViews();
window.addEventListener('resize', dirty);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readPalette(); paint(state.shown); dirty(); });
load(flat.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'joint-locking-rabbet');
