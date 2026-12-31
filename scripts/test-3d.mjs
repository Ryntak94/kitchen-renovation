#!/usr/bin/env node
// Checks the 3D models without a browser.
//
// The point of this file after the move to Godot is that it tests GEOMETRY,
// not pixels. The old version rendered every model from eight angles and
// counted ink, which was only ever a proxy for "is the geometry right". These
// checks say so directly: they name the part and the housing that moved,
// they need no renderer, and they run in milliseconds.
//
//   1. Every model builds, and every part is finite, solid and non-overlapping
//      -- the invariant solid.mjs's boundary extraction depends on.
//   2. Every carcass part matches the cut list that prices and nests the job,
//      by count and by thickness. This is the property the whole project rests
//      on: the drawing and the cut list are the same numbers.
//   3. Housings land where STANDARDS says, and nothing escapes the box.
//   4. Exploding moves parts without losing them.
//   5. Every model exports to a GLB that parses. (scripts/test-gltf.mjs goes
//      further and checks the triangles against the solid.)

import fs from 'node:fs';
import path from 'node:path';
import { compute } from './lib/compute.mjs';
import { catalog, buildModel, explode, rowBase, prototypeCab, JOINTS } from './lib/parts3d.mjs';
import { surface, bounds } from './lib/solid.mjs';
import { STANDARDS } from './lib/defaults.mjs';
import { exportModel } from './lib/gltf.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const payload = compute(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kitchen.json'), 'utf8')));

let failures = 0;
const fail = (what, why) => { console.error(`  FAIL  ${what}: ${why}`); failures++; };
const finite = (n) => Number.isFinite(n);
const EPS = 1e-6;

const ids = catalog(payload).flatMap((g) => g.items.map((i) => i.id));

// ---- 1: every part is a real, non-overlapping solid ----------------------

let rects = 0, parts = 0;
const models = new Map();

for (const id of ids) {
  const model = buildModel(payload, id);
  if (!model) { fail(id, 'buildModel returned nothing'); continue; }
  if (!model.parts.length) { fail(id, 'no parts'); continue; }
  models.set(id, model);

  for (const p of model.parts) {
    parts++;
    if (!p.solid.length) { fail(id, `part "${p.label}" has no geometry`); continue; }
    for (const b of p.solid) {
      if (![b.x0, b.y0, b.z0, b.x1, b.y1, b.z1].every(finite)) fail(id, `part "${p.label}" has a non-finite corner`);
      if (b.x1 <= b.x0 || b.y1 <= b.y0 || b.z1 <= b.z0) fail(id, `part "${p.label}" has an inverted box`);
    }
    // solid.mjs cancels coincident opposite faces to find the true boundary.
    // That is only correct while the boxes do not overlap, so this is the
    // invariant the clean line work depends on -- not a style preference.
    for (let i = 0; i < p.solid.length; i++) {
      for (let j = i + 1; j < p.solid.length; j++) {
        const a = p.solid[i], b = p.solid[j];
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (ox > EPS && oy > EPS && oz > EPS) {
          fail(id, `part "${p.label}" boxes ${i} and ${j} overlap by ${(ox * oy * oz).toFixed(4)} cu in`);
        }
      }
    }
    const s = surface(p.solid);
    if (!s.length) fail(id, `part "${p.label}" has no surface`);
    rects += s.length;
  }
}

// ---- 2: the model IS the cut list ---------------------------------------
//
// Carcass rows are everything that is not a door or a drawer -- those are
// modelled as their own pieces. One alias: the cut list calls the slide
// mounting cleats by one name and the model names them per drawer and hand.

// The prototype is held to exactly the same standard as the nineteen it
// rehearses -- same construction, same row names, so the same checks apply. It
// is not in payload.cabinets, so it is paired with its model id by hand.
const CARCASSES = [
  ...(payload.cabinets || []).filter((c) => !c.box.type.diagonal).map((cab) => ({ cab, id: `${cab.id}-carcass` })),
  ...(prototypeCab(payload) ? [{ cab: prototypeCab(payload), id: 'proto-carcass' }] : []),
];

const ALIAS = { 'Slide cleat': 'Slide mounting cleat' };
const isCarcassRow = (name) => !/^(Door|Drawer)\b/.test(name);
// rowBase is parts3d's own label -> cut-list-row reduction, imported rather
// than restated so this test cannot drift from the mapping it is checking.
const baseName = (label) => ALIAS[rowBase(label)] || rowBase(label);

for (const { cab, id: modelId } of CARCASSES) {
  const model = models.get(modelId);
  if (!model) continue;

  const want = new Map();
  for (const row of cab.parts || []) {
    if (!isCarcassRow(row.part)) continue;
    const key = rowBase(row.part);
    want.set(key, (want.get(key) || 0) + row.qty);
  }
  const got = new Map();
  for (const p of model.parts) got.set(baseName(p.label), (got.get(baseName(p.label)) || 0) + 1);

  for (const [name, n] of want) {
    const have = got.get(name) || 0;
    if (have !== n) fail(`${cab.id} carcass`, `cut list has ${n} x "${name}", the model draws ${have}`);
  }
  for (const [name, n] of got) {
    if (!want.has(name)) fail(`${cab.id} carcass`, `the model draws ${n} x "${name}" and the cut list has none`);
  }

  // Thickness is the one dimension a housing is cut to, so a part drawn at
  // the wrong thickness is a dado cut to the wrong width.
  for (const p of model.parts) {
    const row = (cab.parts || []).find((r) => rowBase(r.part) === baseName(p.label));
    if (!row) continue;
    const b = bounds(p.solid);
    const size = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0];
    const t = p.edgeAxis !== undefined ? size[p.edgeAxis] : Math.min(...size);
    if (Math.abs(t - row.thickness) > 0.002) {
      fail(`${cab.id} carcass`, `"${p.label}" is ${t.toFixed(3)}" through the sheet, cut list says ${row.thickness}"`);
    }
  }
}

// ---- 3: housings land where STANDARDS says ------------------------------

const HOUSED = new Set(['Bottom', 'Bottom doubler', 'Top', 'Top stretcher', 'Hanging rail', 'Shelf', 'Centre partition']);

for (const { cab, id: modelId } of CARCASSES) {
  const model = models.get(modelId);
  if (!model) continue;
  const { width: W, height: H, depth: D, type } = cab.box;
  const t = STANDARDS.caseThickness, dd = STANDARDS.dadoDepth;
  const inset = type.rearScheme === 'inset';

  for (const p of model.parts) {
    const b = bounds(p.solid);
    // Nothing escapes the box it is in. The toe kick skin is the one part
    // that legitimately hangs below it, in the void the levelers leave: the
    // box height is measured from the sides' bottom edges, and the kick
    // closes the gap under them.
    const floor = baseName(p.label) === 'Toe kick skin' ? -STANDARDS.toeKickHeight : 0;
    if (b.x0 < -EPS || b.x1 > W + EPS || b.y0 < floor - EPS || b.y1 > H + EPS || b.z0 < -EPS || b.z1 > D + EPS) {
      fail(`${cab.id} carcass`, `"${p.label}" escapes the ${W}x${H}x${D} envelope: ${JSON.stringify(b)}`);
    }
    // And it has to fill that void exactly, set back from the front so a
    // toe has somewhere to go.
    if (baseName(p.label) === 'Toe kick skin') {
      if (Math.abs(b.y0 + STANDARDS.toeKickHeight) > EPS || Math.abs(b.y1) > EPS) {
        fail(`${cab.id} carcass`, `toe kick runs y ${b.y0.toFixed(3)}..${b.y1.toFixed(3)}, the void is ${-STANDARDS.toeKickHeight}..0`);
      }
      if (Math.abs(b.z1 - (D - STANDARDS.toeKickSetback)) > EPS) {
        fail(`${cab.id} carcass`, `toe kick face is at z=${b.z1.toFixed(3)}, a ${STANDARDS.toeKickSetback}" setback on a ${D}" box wants ${(D - STANDARDS.toeKickSetback).toFixed(3)}`);
      }
    }
    // A housed part has to actually reach into the housing in both sides,
    // or it is resting on nothing.
    if (HOUSED.has(baseName(p.label))) {
      if (Math.abs(b.x0 - (t - dd)) > EPS || Math.abs(b.x1 - (W - t + dd)) > EPS) {
        fail(`${cab.id} carcass`, `"${p.label}" runs ${b.x0.toFixed(3)}..${b.x1.toFixed(3)}, a ${dd}" housing in each side wants ${(t - dd).toFixed(3)}..${(W - t + dd).toFixed(3)}`);
      }
    }
    // The back is the one place base and wall boxes differ.
    if (baseName(p.label) === 'Back') {
      const want = inset ? t : 0;
      if (Math.abs(b.z0 - want) > EPS) {
        fail(`${cab.id} carcass`, `back sits at z=${b.z0.toFixed(3)}; a ${inset ? 'grooved wall' : 'rabbeted base'} back belongs at ${want}`);
      }
      if (Math.abs((b.z1 - b.z0) - STANDARDS.backThickness) > 0.002) {
        fail(`${cab.id} carcass`, `back is ${(b.z1 - b.z0).toFixed(3)}" thick, STANDARDS says ${STANDARDS.backThickness}"`);
      }
    }
    // The bottom panel is rabbeted so its underside finishes level with the
    // sides' bottom edges -- the whole reason the toe kick has no slot along
    // its top, and the plane that lands on the ledger.
    if (baseName(p.label) === 'Bottom' && !inset && Math.abs(b.y0) > EPS) {
      fail(`${cab.id} carcass`, `bottom's underside is ${b.y0.toFixed(3)}" up; it must finish level with the sides' bottom edges`);
    }
  }
}

// ---- 3b: every joint close-up actually crops something ------------------
//
// A joint is the real assembly clipped to a box. Move a housing and a crop can
// fall outside the part it was aimed at, leaving an empty scene -- which looks
// like a working viewer showing nothing, the one failure you would not notice.

for (const j of JOINTS) {
  const model = models.get(j.id);
  if (!model) { fail(j.id, 'the catalogue lists this joint but it did not build'); continue; }
  if (!model.parts.length) { fail(j.id, 'crops to nothing -- no part survives the clip box'); continue; }
  if (model.parts.length < 2) {
    fail(j.id, `crops to a single part ("${model.parts[0].label}") -- a joint is where two parts meet`);
  }
  const vol = model.parts.reduce((a, p) => a + p.solid.reduce((v, b) =>
    v + (b.x1 - b.x0) * (b.y1 - b.y0) * (b.z1 - b.z0), 0), 0);
  if (vol < 0.01) fail(j.id, `crops to ${vol.toFixed(5)} cu in -- effectively empty`);
}

// ---- 4: exploding ---------------------------------------------------------

for (const [id, model] of models) {
  const apart = explode(model, 0.6);
  if (apart.length !== model.parts.length) fail(id, 'explode changed the part count');
  const b0 = bounds(model.parts.flatMap((p) => p.solid));
  const b1 = bounds(apart.flatMap((p) => p.solid));
  const grew = (b1.x1 - b1.x0) >= (b0.x1 - b0.x0) - EPS
    && (b1.y1 - b1.y0) >= (b0.y1 - b0.y0) - EPS
    && (b1.z1 - b1.z0) >= (b0.z1 - b0.z0) - EPS;
  if (!grew) fail(id, 'exploding made the model smaller');
}

// ---- 5: every model exports ----------------------------------------------

let bytes = 0;
for (const [id, model] of models) {
  let glb;
  try { glb = exportModel(model); } catch (e) { fail(id, `export threw: ${e.message}`); continue; }
  const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) fail(id, 'exported GLB has the wrong magic');
  if (dv.getUint32(8, true) !== glb.byteLength) fail(id, 'exported GLB length field disagrees with the file');
  bytes += glb.byteLength;
}

console.log(`${models.size} models · ${parts} parts · ${rects} surface rects · ${Math.round(bytes / 1024)} KB of GLB`);

if (failures) { console.error(`\n${failures} failure(s).`); process.exit(1); }
console.log('3D geometry OK.');
