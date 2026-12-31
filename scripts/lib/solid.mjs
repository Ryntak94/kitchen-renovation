// Axis-aligned solid modelling, sized for shop geometry.
//
// A SOLID is an array of non-overlapping axis-aligned boxes. Every cut on this
// job -- dado, rabbet, notch, groove, corner notch -- is a box taken out of a
// box, so box arithmetic is the whole modeller and there is no general CSG to
// get wrong.
//
// The payoff comes at the end. Because the boxes never overlap, the solid's
// true boundary falls out of cancelling coincident opposite faces: where two
// remainder boxes meet, one box's +x face and the other's -x face sit on the
// same plane facing opposite ways, and deleting that overlap leaves exactly
// the surface you could touch. That is what keeps the line drawing clean --
// no partition lines across the middle of a part where the modeller happened
// to split it.
//
// Axes, held to everywhere: X runs left to right across a cabinet's width,
// Y runs up, Z runs from the BACK of the box (z = 0) forward toward the room.

export const bx = (x0, y0, z0, x1, y1, z1) => ({ x0, y0, z0, x1, y1, z1 });

/** Box from a corner plus sizes -- how a cut list reads. */
export const at = (x, y, z, w, h, d) => bx(x, y, z, x + w, y + h, z + d);

const EPS = 1e-7;

/** One box minus one box -> up to six boxes. */
function boxMinus(a, c) {
  const ox0 = Math.max(a.x0, c.x0), ox1 = Math.min(a.x1, c.x1);
  const oy0 = Math.max(a.y0, c.y0), oy1 = Math.min(a.y1, c.y1);
  const oz0 = Math.max(a.z0, c.z0), oz1 = Math.min(a.z1, c.z1);
  if (ox1 - ox0 <= EPS || oy1 - oy0 <= EPS || oz1 - oz0 <= EPS) return [a];
  const out = [];
  if (a.x0 < ox0 - EPS) out.push(bx(a.x0, a.y0, a.z0, ox0, a.y1, a.z1));
  if (a.x1 > ox1 + EPS) out.push(bx(ox1, a.y0, a.z0, a.x1, a.y1, a.z1));
  if (a.y0 < oy0 - EPS) out.push(bx(ox0, a.y0, a.z0, ox1, oy0, a.z1));
  if (a.y1 > oy1 + EPS) out.push(bx(ox0, oy1, a.z0, ox1, a.y1, a.z1));
  if (a.z0 < oz0 - EPS) out.push(bx(ox0, oy0, a.z0, ox1, oy1, oz0));
  if (a.z1 > oz1 + EPS) out.push(bx(ox0, oy0, oz1, ox1, oy1, a.z1));
  return out;
}

/** Solid minus one or more cut boxes. */
export function cut(solid, ...cuts) {
  let out = Array.isArray(solid) ? solid : [solid];
  for (const c of cuts) {
    if (!c) continue;
    const next = [];
    for (const b of out) next.push(...boxMinus(b, c));
    out = next;
  }
  return out;
}

/** Solids joined. Overlaps are removed from the earlier solid, so the result
 *  stays non-overlapping and the boundary logic below still holds. */
export function join(...solids) {
  const out = [];
  for (const s of solids) {
    const add = Array.isArray(s) ? s : [s];
    for (let i = 0; i < out.length; i++) {
      let pieces = [out[i]];
      for (const a of add) pieces = pieces.flatMap((p) => boxMinus(p, a));
      out.splice(i, 1, ...pieces);
      i += pieces.length - 1;
    }
    out.push(...add);
  }
  return out;
}

/** Move a solid. */
export const move = (solid, dx = 0, dy = 0, dz = 0) =>
  solid.map((b) => bx(b.x0 + dx, b.y0 + dy, b.z0 + dz, b.x1 + dx, b.y1 + dy, b.z1 + dz));

export function bounds(solid) {
  const r = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
  for (const b of solid) {
    r.x0 = Math.min(r.x0, b.x0); r.y0 = Math.min(r.y0, b.y0); r.z0 = Math.min(r.z0, b.z0);
    r.x1 = Math.max(r.x1, b.x1); r.y1 = Math.max(r.y1, b.y1); r.z1 = Math.max(r.z1, b.z1);
  }
  return r;
}

// ---- boundary extraction -------------------------------------------------
//
// A face RECT lives in the plane (axis, c) and faces along +axis or -axis.
// Its in-plane coordinates (u, v) are the cyclic successors of axis, so that
// u x v points along +axis for every axis and one winding rule works for all
// three: axis 0 -> (y, z), axis 1 -> (z, x), axis 2 -> (x, y).

const LO = ['x0', 'y0', 'z0'], HI = ['x1', 'y1', 'z1'];
const U = [1, 2, 0], V = [2, 0, 1];

const rect = (axis, sign, c, u0, u1, v0, v1) => ({ axis, sign, c, u0, u1, v0, v1 });

function boxRects(b) {
  const out = [];
  for (let axis = 0; axis < 3; axis++) {
    const u = U[axis], v = V[axis];
    const u0 = b[LO[u]], u1 = b[HI[u]], v0 = b[LO[v]], v1 = b[HI[v]];
    out.push(rect(axis, -1, b[LO[axis]], u0, u1, v0, v1));
    out.push(rect(axis, +1, b[HI[axis]], u0, u1, v0, v1));
  }
  return out;
}

/** 2D rect minus 2D rect in the same plane -> up to four rects. */
function rectMinus(a, b) {
  const u0 = Math.max(a.u0, b.u0), u1 = Math.min(a.u1, b.u1);
  const v0 = Math.max(a.v0, b.v0), v1 = Math.min(a.v1, b.v1);
  if (u1 - u0 <= EPS || v1 - v0 <= EPS) return [a];
  const out = [];
  if (a.u0 < u0 - EPS) out.push(rect(a.axis, a.sign, a.c, a.u0, u0, a.v0, a.v1));
  if (a.u1 > u1 + EPS) out.push(rect(a.axis, a.sign, a.c, u1, a.u1, a.v0, a.v1));
  if (a.v0 < v0 - EPS) out.push(rect(a.axis, a.sign, a.c, u0, u1, a.v0, v0));
  if (a.v1 > v1 + EPS) out.push(rect(a.axis, a.sign, a.c, u0, u1, v1, a.v1));
  return out;
}

const key = (r) => `${r.axis}:${r.c.toFixed(5)}`;

/**
 * The solid's real surface: every box face, with coincident opposite-facing
 * overlaps removed. What is left is what you could put a finger on.
 */
export function surface(solid) {
  const all = solid.flatMap(boxRects);
  const planes = new Map();
  for (const r of all) {
    const k = key(r);
    if (!planes.has(k)) planes.set(k, []);
    planes.get(k).push(r);
  }
  const out = [];
  for (const group of planes.values()) {
    const pos = group.filter((r) => r.sign > 0);
    const neg = group.filter((r) => r.sign < 0);
    const trim = (list, against) => {
      let keep = list;
      for (const b of against) keep = keep.flatMap((a) => rectMinus(a, b));
      return keep;
    };
    out.push(...trim(pos, neg), ...trim(neg, pos));
  }
  return out;
}

/** The four corners of a rect in 3D, wound counter-clockwise seen from outside. */
export function corners(r) {
  const u = U[r.axis], v = V[r.axis];
  const pt = (uu, vv) => {
    const p = [0, 0, 0];
    p[r.axis] = r.c; p[u] = uu; p[v] = vv;
    return p;
  };
  const q = [pt(r.u0, r.v0), pt(r.u1, r.v0), pt(r.u1, r.v1), pt(r.u0, r.v1)];
  return r.sign > 0 ? q : [q[0], q[3], q[2], q[1]];
}

export function normal(r) {
  const n = [0, 0, 0];
  n[r.axis] = r.sign;
  return n;
}

/**
 * The lines worth drawing: the boundary of each planar face region, which is
 * every silhouette and every crease and nothing else. An edge of a rect is
 * interior where another rect in the same plane, same facing, butts it.
 */
export function creases(rects) {
  const planes = new Map();
  for (const r of rects) {
    const k = `${r.axis}:${r.sign}:${r.c.toFixed(5)}`;
    if (!planes.has(k)) planes.set(k, []);
    planes.get(k).push(r);
  }
  const segs = [];
  for (const group of planes.values()) {
    for (const r of group) {
      // Each edge is a span along one in-plane axis at a fixed other coord.
      // `touching` finds neighbours flush against that edge from the far side.
      const edges = [
        { along: 'u', fixed: r.v0, lo: r.u0, hi: r.u1, side: 'v1' },
        { along: 'u', fixed: r.v1, lo: r.u0, hi: r.u1, side: 'v0' },
        { along: 'v', fixed: r.u0, lo: r.v0, hi: r.v1, side: 'u1' },
        { along: 'v', fixed: r.u1, lo: r.v0, hi: r.v1, side: 'u0' },
      ];
      for (const e of edges) {
        let spans = [[e.lo, e.hi]];
        for (const s of group) {
          if (s === r) continue;
          if (Math.abs(s[e.side] - e.fixed) > EPS) continue;
          const a = e.along === 'u' ? s.u0 : s.v0;
          const b = e.along === 'u' ? s.u1 : s.v1;
          spans = spans.flatMap(([lo, hi]) => {
            const o0 = Math.max(lo, a), o1 = Math.min(hi, b);
            if (o1 - o0 <= EPS) return [[lo, hi]];
            const kept = [];
            if (o0 - lo > EPS) kept.push([lo, o0]);
            if (hi - o1 > EPS) kept.push([o1, hi]);
            return kept;
          });
        }
        const u = U[r.axis], v = V[r.axis];
        for (const [lo, hi] of spans) {
          const pt = (t) => {
            const p = [0, 0, 0];
            p[r.axis] = r.c;
            if (e.along === 'u') { p[u] = t; p[v] = e.fixed; } else { p[v] = t; p[u] = e.fixed; }
            return p;
          };
          segs.push([pt(lo), pt(hi)]);
        }
      }
    }
  }
  return dedupe(segs);
}

/** Both faces meeting at a crease report it, so halve the line count. */
function dedupe(segs) {
  const seen = new Set();
  const out = [];
  const k = (p) => p.map((n) => n.toFixed(4)).join(',');
  for (const [a, b] of segs) {
    const ka = k(a), kb = k(b);
    const id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push([a, b]);
  }
  return out;
}

/** Keep only what is inside `box` -- how every joint close-up is made: the
 *  real assembly, cropped, rather than a second drawing of the same joint. */
export function clip(solid, box) {
  const B = 1e6;
  return cut(solid,
    bx(-B, -B, -B, box.x0, B, B), bx(box.x1, -B, -B, B, B, B),
    bx(-B, -B, -B, B, box.y0, B), bx(-B, box.y1, -B, B, B, B),
    bx(-B, -B, -B, B, B, box.z0), bx(-B, -B, box.z1, B, B, B));
}
