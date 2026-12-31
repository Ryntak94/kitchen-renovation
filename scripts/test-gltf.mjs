#!/usr/bin/env node
// Unit test for the glTF exporter.
//
// The exporter is the contract between the Node modeller and the Godot app, so
// this test parses the GLB back out and checks the geometry against the solid
// it came from, rather than trusting the writer's own bookkeeping.

import fs from 'node:fs';
import path from 'node:path';
import { compute } from './lib/compute.mjs';
import { buildModel, catalog } from './lib/parts3d.mjs';
import { surface, creases, bounds } from './lib/solid.mjs';
import { exportModel, exportMeta, IN_TO_M } from './lib/gltf.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const payload = compute(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kitchen.json'), 'utf8')));

let failures = 0;
const fail = (what, why) => { console.error(`  FAIL  ${what}: ${why}`); failures++; };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

// ---- a GLB reader, so the test does not trust the writer ------------------

function parseGlb(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('bad magic');
  if (dv.getUint32(4, true) !== 2) throw new Error('bad version');
  if (dv.getUint32(8, true) !== buf.byteLength) throw new Error('length field disagrees with the file');
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
    else if (type === 0x004e4942) bin = body;
    if (len % 4 !== 0) throw new Error(`chunk at ${off} is not 4-byte aligned`);
    off += 8 + len;
  }
  if (!json) throw new Error('no JSON chunk');
  return { json, bin };
}

const COMPONENT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function readAccessor(gltf, bin, index) {
  const acc = gltf.json.accessors[index];
  const view = gltf.json.bufferViews[acc.bufferView];
  const Ctor = COMPONENT[acc.componentType];
  const n = COUNT[acc.type];
  const start = (view.byteOffset || 0) + (acc.byteOffset || 0);
  return new Ctor(bin.buffer, bin.byteOffset + start, acc.count * n);
}

// ---- the checks ----------------------------------------------------------

const ids = catalog(payload).flatMap((g) => g.items.map((i) => i.id));
const sample = ['B1-carcass', 'joint-locking-rabbet', 'joint-wall-back-groove'];
for (const id of sample) if (!ids.includes(id)) fail('fixture', `catalog has no "${id}"`);

let totalNodes = 0, totalTris = 0, totalLines = 0;

for (const id of ids) {
  const model = buildModel(payload, id);
  let gltf;
  try { gltf = parseGlb(exportModel(model)); } catch (e) { fail(id, `GLB will not parse: ${e.message}`); continue; }
  const { json, bin } = gltf;

  // One node per part, named, in the one scene.
  const nodes = json.nodes || [];
  if (nodes.length !== model.parts.length) fail(id, `${nodes.length} nodes for ${model.parts.length} parts`);
  const scene = json.scenes?.[json.scene ?? 0];
  if (!scene) { fail(id, 'no scene'); continue; }
  if (scene.nodes.length !== nodes.length) fail(id, 'not every node is in the scene');
  totalNodes += nodes.length;

  for (const [i, part] of model.parts.entries()) {
    const node = nodes[i];
    if (node.name !== part.label) fail(id, `node ${i} named "${node.name}", part is "${part.label}"`);
    const ex = node.extras || {};
    for (const k of ['id', 'label', 'explode', 'edgeAxis', 'grain', 'grainAxis', 'sizeInches']) {
      if (ex[k] === undefined) fail(id, `node "${node.name}" extras missing ${k}`);
    }
    if (ex.id !== part.id) fail(id, `node "${node.name}" extras.id is ${ex.id}, part id is ${part.id}`);
    // Grain is the cut list's call, not the exporter's. A part the nest may
    // rotate must carry NO direction -- claiming one would be the exporter
    // inventing a fact the plan deliberately left open.
    if (ex.grain === 'length') {
      if (ex.grainAxis === null) fail(id, `node "${node.name}" is pinned grain but exports no axis`);
      else if (ex.grainAxis === part.edgeAxis) fail(id, `node "${node.name}" grain runs through the sheet's thickness`);
    } else if (ex.grainAxis !== null) {
      fail(id, `node "${node.name}" has grain "${ex.grain}" but exports axis ${ex.grainAxis}`);
    }
    if (part.note && ex.note !== part.note) fail(id, `node "${node.name}" lost its note`);

    // Geometry: triangles match the solid's surface, in metres, in place.
    const mesh = json.meshes[node.mesh];
    if (!mesh) { fail(id, `node "${node.name}" has no mesh`); continue; }
    const rects = surface(part.solid);
    let tris = 0, lineSegs = 0, lineSurfaces = 0;
    const box = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
    for (const prim of mesh.primitives) {
      const idx = readAccessor(gltf, bin, prim.indices);
      const pos = readAccessor(gltf, bin, prim.attributes.POSITION);
      // The line work is its own primitive: 2 vertices a segment, no normals
      // and no UVs, so it is counted and checked separately.
      if (prim.mode === 1) {
        lineSurfaces++;
        if (idx.length % 2) fail(id, `${node.name} line primitive has ${idx.length} indices`);
        lineSegs += idx.length / 2;
        if (json.materials[prim.material]?.name !== 'line') fail(id, `${node.name} line primitive is not on the line material`);
        for (let v = 0; v < pos.length; v++) if (!Number.isFinite(pos[v])) { fail(id, `${node.name} has a non-finite line vertex`); break; }
        continue;
      }
      const nrm = readAccessor(gltf, bin, prim.attributes.NORMAL);
      if (prim.attributes.TEXCOORD_0 === undefined) fail(id, `${node.name} primitive has no UVs, so grain cannot be drawn`);
      if (idx.length % 3) fail(id, `${node.name} index count ${idx.length} is not a multiple of 3`);
      tris += idx.length / 3;
      if (json.materials[prim.material] === undefined) fail(id, `${node.name} primitive has no material`);
      for (let v = 0; v < pos.length; v += 3) {
        box.x0 = Math.min(box.x0, pos[v]); box.x1 = Math.max(box.x1, pos[v]);
        box.y0 = Math.min(box.y0, pos[v + 1]); box.y1 = Math.max(box.y1, pos[v + 1]);
        box.z0 = Math.min(box.z0, pos[v + 2]); box.z1 = Math.max(box.z1, pos[v + 2]);
      }
      for (let v = 0; v < nrm.length; v += 3) {
        const len = Math.hypot(nrm[v], nrm[v + 1], nrm[v + 2]);
        if (!near(len, 1, 1e-4)) { fail(id, `${node.name} has a normal of length ${len.toFixed(4)}`); break; }
      }
      for (let i2 = 0; i2 < idx.length; i2++) {
        if (idx[i2] * 3 >= pos.length) { fail(id, `${node.name} index ${idx[i2]} is out of range`); break; }
      }
    }
    if (tris !== rects.length * 2) fail(id, `${node.name}: ${tris} triangles for ${rects.length} surface rects`);
    const wantSegs = creases(rects).length;
    if (wantSegs && lineSurfaces !== 1) fail(id, `${node.name} has ${lineSurfaces} line primitives, wanted 1`);
    if (lineSegs !== wantSegs) fail(id, `${node.name}: ${lineSegs} line segments for ${wantSegs} creases`);

    const want = bounds(part.solid);
    for (const k of ['x0', 'y0', 'z0', 'x1', 'y1', 'z1']) {
      if (!near(box[k], want[k] * IN_TO_M, 1e-5)) {
        fail(id, `${node.name} ${k} is ${box[k].toFixed(6)} m, expected ${(want[k] * IN_TO_M).toFixed(6)} m`);
        break;
      }
    }
    totalTris += tris;
    totalLines += lineSegs;

    // POSITION accessors must carry min/max -- Godot and every validator want them.
    for (const prim of mesh.primitives) {
      const acc = json.accessors[prim.attributes.POSITION];
      if (!acc.min || !acc.max) { fail(id, `${node.name} POSITION accessor has no min/max`); break; }
    }
  }

  // The sidecar the app actually reads has to agree with the GLB node for
  // node, in order -- the app pairs them by index, so a drift here would
  // label the wrong part and nothing would look broken.
  const meta = exportMeta(model);
  if (meta.parts.length !== nodes.length) fail(id, `sidecar lists ${meta.parts.length} parts, GLB has ${nodes.length} nodes`);
  meta.parts.forEach((mp, i) => {
    if (nodes[i] && nodes[i].name !== mp.label) fail(id, `sidecar part ${i} is "${mp.label}", GLB node ${i} is "${nodes[i].name}"`);
    const ex = nodes[i]?.extras || {};
    if (ex.id !== mp.id) fail(id, `sidecar part ${i} id ${mp.id} does not match node extras id ${ex.id}`);
    if (String(ex.grainAxis) !== String(mp.grainAxis)) fail(id, `sidecar grainAxis disagrees with node extras on "${mp.label}"`);
  });

  // Model-level extras: enough for Godot to reproduce explode() exactly.
  const sx = scene.extras || {};
  for (const k of ['id', 'label', 'explodeUnit', 'view', 'unit']) {
    if (sx[k] === undefined) fail(id, `scene extras missing ${k}`);
  }
  const b = bounds(model.parts.flatMap((p) => p.solid));
  const unit = 0.55 * Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) * IN_TO_M;
  if (!near(sx.explodeUnit, unit, 1e-9)) fail(id, `explodeUnit ${sx.explodeUnit} should be ${unit}`);
  if (sx.unit !== 'metre') fail(id, `scene extras.unit is "${sx.unit}"`);
}

console.log(`${ids.length} models exported, ${totalNodes} nodes, ${totalTris} triangles, ${totalLines} line segments`);

if (failures) { console.error(`\n${failures} failure(s).`); process.exit(1); }
console.log('glTF export OK.');
