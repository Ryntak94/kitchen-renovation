// glTF 2.0 export: the contract between this modeller and the Godot app.
//
// Godot renders; Node still owns the geometry. So nothing here invents a shape
// -- every triangle comes out of solid.mjs's own boundary extraction, and every
// number a shop would read (part label, note, explode vector, sheet face vs
// sawn edge, grain direction, size in inches) rides along in node extras so the
// app can show it without recomputing it.
//
// Axes line up already: the model is X across, Y up, Z from the back forward,
// which is glTF's Y-up right-handed convention. Only the unit changes --
// inches to metres -- because an engine's lighting, shadow bias and camera
// near/far planes are all tuned for metres.

import { surface, creases, corners, normal, bounds } from './solid.mjs';
import { EXPLODE_FRACTION } from './parts3d.mjs';

export const IN_TO_M = 0.0254;

const MAGIC = 0x46546c67, JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;
const FLOAT = 5126, UINT = 5125;
const TRIANGLES = 4, LINES = 1;

// glTF baseColorFactor is linear; the renderer's palette is sRGB.
const toLinear = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

// In-plane axes of a rect, matching solid.mjs's cyclic convention.
const U = [1, 2, 0], V = [2, 0, 1];

/**
 * The axis the grain runs along, or null where the cut list does not pin it.
 *
 * The cut list owns grain, so this reads its verdict rather than working one
 * out: `grain: 'length'` means pinned and the row's `length` IS the grain
 * direction, so the axis is whichever of the part's dimensions that length
 * matches. `grain: 'any'` means the nester may rotate the part, and a drawing
 * that claimed a direction for it would be inventing one -- on this kitchen
 * that is the bottoms, the tops, the stretchers, the rails, the slide cleats
 * and the toe kicks, which is most of a carcass.
 *
 * Null also where no cut-list row was found, for the same reason: no claim is
 * better than a guess that looks like a fact.
 */
export function grainAxis(part) {
  if (part.grain !== 'length') return null;
  const b = bounds(part.solid);
  const size = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0];
  const thickness = part.edgeAxis !== undefined
    ? part.edgeAxis
    : size.indexOf(Math.min(...size));
  const candidates = [0, 1, 2].filter((a) => a !== thickness);
  // The row's length, matched against the part as drawn. A housed part is cut
  // to its housed length, which is the figure the row carries, so this hits.
  if (part.grainLength != null) {
    const hit = candidates.find((a) => Math.abs(size[a] - part.grainLength) < 0.01);
    if (hit !== undefined) return hit;
  }
  // Cropped for a joint close-up, so the length no longer measures: fall back
  // to the long way, which is what the row meant on the uncropped part.
  return candidates.reduce((best, a) => (size[a] > size[best] ? a : best), candidates[0]);
}

// ---- buffer assembly -----------------------------------------------------

class Buf {
  constructor() { this.parts = []; this.length = 0; }
  // Everything written here is 4 bytes wide, so views stay naturally aligned.
  add(typed) {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
    const offset = this.length;
    this.parts.push(bytes);
    this.length += bytes.byteLength;
    return offset;
  }
  concat() {
    const out = new Uint8Array(this.length);
    let at = 0;
    for (const p of this.parts) { out.set(p, at); at += p.byteLength; }
    return out;
  }
}

/**
 * One model -> one GLB. Every part is its own node, so the app can hide,
 * ghost or explode any one of them without touching the others.
 */
export function exportModel(model) {
  const json = {
    asset: { version: '2.0', generator: 'kitchen-renovation/scripts/lib/gltf.mjs' },
    scene: 0,
    scenes: [{ nodes: [], extras: {} }],
    nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [],
  };
  const buf = new Buf();
  const materialIndex = new Map();

  // One line material for every part. Unlit black-ish: in the app it is
  // replaced with an unshaded material so the line work keeps its weight when
  // a part is ghosted -- which is the whole point of drawing it.
  const lineMaterial = () => {
    if (materialIndex.has('line')) return materialIndex.get('line');
    const i = json.materials.length;
    json.materials.push({
      name: 'line',
      pbrMetallicRoughness: { baseColorFactor: [0.09, 0.075, 0.06, 1], metallicFactor: 0, roughnessFactor: 1 },
      doubleSided: true,
    });
    materialIndex.set('line', i);
    return i;
  };

  const material = (part, kind) => {
    const key = `${part.mat}-${kind}`;
    if (materialIndex.has(key)) return materialIndex.get(key);
    const rgb = kind === 'face' ? part.color : part.edge;
    const i = json.materials.length;
    json.materials.push({
      name: key,
      pbrMetallicRoughness: {
        baseColorFactor: [...rgb.map(toLinear), 1],
        metallicFactor: 0,
        roughnessFactor: kind === 'face' ? 0.62 : 0.78,
      },
      doubleSided: false,
    });
    materialIndex.set(key, i);
    return i;
  };

  const accessor = (typed, type, componentType, count, extra = {}) => {
    const byteOffset = buf.add(typed);
    const view = json.bufferViews.length;
    json.bufferViews.push({ buffer: 0, byteOffset, byteLength: typed.byteLength, ...(extra.target ? { target: extra.target } : {}) });
    const i = json.accessors.length;
    json.accessors.push({ bufferView: view, componentType, count, type, ...(extra.min ? { min: extra.min, max: extra.max } : {}) });
    return i;
  };

  for (const part of model.parts) {
    const rects = surface(part.solid);
    const gAxis = grainAxis(part);

    // Faces perpendicular to the thickness axis are the sheet's two faces;
    // every other face is a sawn edge and reads darker. Same rule the software
    // renderer used, so a part looks the same in both.
    const groups = new Map();
    for (const r of rects) {
      const kind = part.edgeAxis !== undefined && r.axis !== part.edgeAxis ? 'edge' : 'face';
      if (!groups.has(kind)) groups.set(kind, []);
      groups.get(kind).push(r);
    }

    const primitives = [];
    for (const [kind, list] of groups) {
      const pos = new Float32Array(list.length * 12);
      const nrm = new Float32Array(list.length * 12);
      const uv = new Float32Array(list.length * 8);
      const idx = new Uint32Array(list.length * 6);
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];

      list.forEach((r, i) => {
        const quad = corners(r);
        const n = normal(r);
        // Grain runs along gAxis where that axis lies in this face's plane;
        // on an end-grain face it does not, so fall back to the plane's own
        // first axis and let the app draw end grain there.
        const inPlane = [U[r.axis], V[r.axis]];
        const uAxis = inPlane.includes(gAxis) ? gAxis : inPlane[0];
        const vAxis = inPlane[0] === uAxis ? inPlane[1] : inPlane[0];
        quad.forEach((p, k) => {
          const o = (i * 4 + k) * 3;
          for (let a = 0; a < 3; a++) {
            const m = p[a] * IN_TO_M;
            pos[o + a] = m;
            if (m < min[a]) min[a] = m;
            if (m > max[a]) max[a] = m;
            nrm[o + a] = n[a];
          }
          // UVs in inches, so a grain texture's scale is a real spacing.
          uv[(i * 4 + k) * 2] = p[uAxis];
          uv[(i * 4 + k) * 2 + 1] = p[vAxis];
        });
        const base = i * 4;
        idx.set([base, base + 1, base + 2, base, base + 2, base + 3], i * 6);
      });

      primitives.push({
        mode: TRIANGLES,
        attributes: {
          POSITION: accessor(pos, 'VEC3', FLOAT, list.length * 4, { min, max, target: 34962 }),
          NORMAL: accessor(nrm, 'VEC3', FLOAT, list.length * 4, { target: 34962 }),
          TEXCOORD_0: accessor(uv, 'VEC2', FLOAT, list.length * 4, { target: 34962 }),
        },
        indices: accessor(idx, 'SCALAR', UINT, list.length * 6, { target: 34963 }),
        material: material(part, kind),
      });
    }

    // The line work: every silhouette and every crease, and nothing else.
    //
    // Without this a shelf inside a cabinet is invisible. It is the same
    // material and the same colour as the sides around it, flat-shaded, with
    // no shadow -- so its top face and the box interior come out the same
    // tone and there is no edge to say where one stops. The software renderer
    // drew these with hidden-line removal and that is most of what made a
    // housing readable; the solid alone is not a drawing.
    const segs = creases(rects);
    if (segs.length) {
      const lpos = new Float32Array(segs.length * 6);
      const lidx = new Uint32Array(segs.length * 2);
      const lmin = [Infinity, Infinity, Infinity], lmax = [-Infinity, -Infinity, -Infinity];
      segs.forEach(([a, b], i) => {
        [a, b].forEach((pt, k) => {
          const o = (i * 2 + k) * 3;
          for (let ax = 0; ax < 3; ax++) {
            const m = pt[ax] * IN_TO_M;
            lpos[o + ax] = m;
            if (m < lmin[ax]) lmin[ax] = m;
            if (m > lmax[ax]) lmax[ax] = m;
          }
        });
        lidx.set([i * 2, i * 2 + 1], i * 2);
      });
      primitives.push({
        mode: LINES,
        attributes: { POSITION: accessor(lpos, 'VEC3', FLOAT, segs.length * 2, { min: lmin, max: lmax, target: 34962 }) },
        indices: accessor(lidx, 'SCALAR', UINT, segs.length * 2, { target: 34963 }),
        material: lineMaterial(),
      });
    }

    const mesh = json.meshes.length;
    json.meshes.push({ name: part.label, primitives });
    const node = json.nodes.length;
    json.nodes.push({ name: part.label, mesh, extras: partExtras(part) });
    json.scenes[0].nodes.push(node);
  }

  json.scenes[0].name = model.id;
  json.scenes[0].extras = modelExtras(model);

  const bin = buf.concat();
  json.buffers.push({ byteLength: bin.byteLength });
  return glb(json, bin);
}

/** Header, JSON chunk, BIN chunk -- each padded to a 4-byte boundary. */
function glb(json, bin) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (jsonBytes.byteLength % 4)) % 4;
  const binPad = (4 - (bin.byteLength % 4)) % 4;
  const total = 12 + 8 + jsonBytes.byteLength + jsonPad + (bin.byteLength ? 8 + bin.byteLength + binPad : 0);

  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, MAGIC, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);

  let at = 12;
  dv.setUint32(at, jsonBytes.byteLength + jsonPad, true);
  dv.setUint32(at + 4, JSON_CHUNK, true);
  out.set(jsonBytes, at + 8);
  out.fill(0x20, at + 8 + jsonBytes.byteLength, at + 8 + jsonBytes.byteLength + jsonPad);
  at += 8 + jsonBytes.byteLength + jsonPad;

  if (bin.byteLength) {
    dv.setUint32(at, bin.byteLength + binPad, true);
    dv.setUint32(at + 4, BIN_CHUNK, true);
    out.set(bin, at + 8);
  }
  return out;
}

/** Filename for a model id. Ids are already slugs, so this only adds the suffix. */
export const fileFor = (id) => `${id}.glb`;
export const metaFor = (id) => `${id}.json`;

/**
 * What the app needs about the model as a whole. One definition, used by both
 * the GLB's scene extras and the sidecar, because two copies of
 * `0.55 * longest dimension` would be two chances to disagree with
 * parts3d.mjs's explode().
 */
export function modelExtras(model) {
  const all = bounds(model.parts.flatMap((p) => p.solid));
  return {
    id: model.id,
    label: model.label,
    subtitle: model.subtitle || null,
    kind: model.kind || null,
    unit: 'metre',
    // offset = explode * explodeUnit * amount, which is explode() exactly.
    explodeUnit: EXPLODE_FRACTION * Math.max(all.x1 - all.x0, all.y1 - all.y0, all.z1 - all.z0) * IN_TO_M,
    explodeDefault: model.explodeDefault ?? 0,
    view: model.view || { azimuth: 35, elevation: 25 },
    boundsInches: all,
  };
}

/** What the app needs about one part. */
export function partExtras(part) {
  const b = bounds(part.solid);
  return {
    id: part.id,
    label: part.label,
    material: part.mat,
    explode: part.explode || [0, 0, 0],
    edgeAxis: part.edgeAxis ?? null,
    grain: part.grain ?? null,
    grainAxis: grainAxis(part),
    sizeInches: [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0],
    qty: part.qty ?? null,
    note: part.note || null,
    context: part.context === true,
  };
}

/**
 * The same per-part information the GLB carries in node extras, as a sidecar.
 *
 * The GLB keeps its extras because that is where another tool would look for
 * them. The app reads this instead, in the same order as the GLB's nodes, so
 * it never depends on how a given engine version chooses to surface glTF
 * extras -- an assumption that would be invisible here and break on upgrade.
 */
export function exportMeta(model) {
  return { ...modelExtras(model), parts: model.parts.map(partExtras) };
}
