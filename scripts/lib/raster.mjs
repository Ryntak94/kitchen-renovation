// A small software renderer: orthographic or perspective camera, z-buffered
// flat-shaded quads, and depth-tested lines for hidden-line removal.
//
// Software and not WebGL on purpose. It runs unchanged in the browser and in
// Node, which means the same pixels the viewer shows can be rendered to a PNG
// from the command line and looked at -- a drawing you cannot check is worth
// nothing.

import { surface, creases, corners, normal, bounds } from './solid.mjs';

export function target(w, h) {
  return { w, h, color: new Uint8ClampedArray(w * h * 4), depth: new Float32Array(w * h) };
}

export function clear(t, rgb = [250, 248, 245]) {
  const { color, depth } = t;
  for (let i = 0; i < depth.length; i++) {
    depth[i] = Infinity;
    color[i * 4] = rgb[0]; color[i * 4 + 1] = rgb[1]; color[i * 4 + 2] = rgb[2]; color[i * 4 + 3] = 255;
  }
}

// ---- camera --------------------------------------------------------------

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * azimuth: degrees around the vertical axis, 0 = looking at the cabinet front.
 * elevation: degrees above the horizon, +90 = plan view, -90 = from beneath.
 * The camera always keeps the room's up direction up, which is what makes two
 * views of the same joint comparable.
 */
export function camera({ azimuth = 35, elevation = 25, centre, radius, width, height, zoom = 1, perspective = 0 }) {
  const az = (azimuth * Math.PI) / 180, el = (elevation * Math.PI) / 180;
  const dir = norm([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]);
  const worldUp = Math.abs(dir[1]) > 0.999 ? [0, 0, -Math.sign(dir[1])] : [0, 1, 0];
  const right = norm(cross(worldUp, dir));
  const up = cross(dir, right);
  // Pixels per inch that just fits a sphere of `radius` into the short side.
  const scale = (Math.min(width, height) / (2.2 * radius)) * zoom;
  const eye = [centre[0] + dir[0] * radius * 4, centre[1] + dir[1] * radius * 4, centre[2] + dir[2] * radius * 4];
  return { dir, right, up, eye, centre, scale, width, height, radius, perspective };
}

/** World point -> {x, y in pixels, z in inches from the camera}. */
export function project(cam, p) {
  const d = sub(p, cam.centre);
  const u = dot(d, cam.right), v = dot(d, cam.up), z = -dot(d, cam.dir);
  if (cam.perspective > 0) {
    const f = cam.radius * 4;
    const k = f / Math.max(f + z, 0.01);
    const m = 1 - cam.perspective + cam.perspective * k;
    return { x: cam.width / 2 + u * cam.scale * m, y: cam.height / 2 - v * cam.scale * m, z: z + f };
  }
  return { x: cam.width / 2 + u * cam.scale, y: cam.height / 2 - v * cam.scale, z: z + cam.radius * 4 };
}

/** A camera framing a whole model, so every preset view fills the frame. */
export function frame(models, view, w, h) {
  let b = null;
  for (const m of models) {
    const mb = bounds(m.solid);
    b = b ? { x0: Math.min(b.x0, mb.x0), y0: Math.min(b.y0, mb.y0), z0: Math.min(b.z0, mb.z0),
              x1: Math.max(b.x1, mb.x1), y1: Math.max(b.y1, mb.y1), z1: Math.max(b.z1, mb.z1) } : mb;
  }
  if (!b) b = { x0: 0, y0: 0, z0: 0, x1: 1, y1: 1, z1: 1 };
  const centre = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
  const radius = Math.max(0.5, Math.hypot(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / 2);
  return camera({ ...view, centre, radius, width: w, height: h });
}

// ---- shading -------------------------------------------------------------

// Wrap lighting rather than plain Lambert: a face turned away from the light
// still has to be readable, because on a cabinet carcass half the faces you
// are trying to inspect are. Nothing here goes below 0.58.
const LIGHT = norm([0.38, 0.82, 0.43]);

const shade = (rgb, k) => [
  Math.max(0, Math.min(255, rgb[0] * k)),
  Math.max(0, Math.min(255, rgb[1] * k)),
  Math.max(0, Math.min(255, rgb[2] * k)),
];

/**
 * A rect's colour. `edgeAxis` is the axis through a sheet's thickness: faces
 * perpendicular to it are the sheet's two faces, everything else is a sawn
 * edge and gets the darker edge colour. Seeing face-grain and edge-grain apart
 * at a glance is most of what makes a joint readable.
 */
function faceColor(part, r) {
  const base = part.edgeAxis !== undefined && r.axis !== part.edgeAxis
    ? (part.edge || part.color) : part.color;
  const n = normal(r);
  const k = 0.58 + 0.42 * (0.5 + 0.5 * dot(n, LIGHT));
  return shade(base, k);
}

// ---- rasterising ---------------------------------------------------------

function tri(t, a, b, c, rgb) {
  const { w, h, color, depth } = t;
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
  const maxX = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
  if (minX > maxX || minY > maxY) return;
  const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
  if (Math.abs(area) < 1e-9) return;
  const inv = 1 / area;
  for (let y = minY; y <= maxY; y++) {
    const py = y + 0.5;
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      let w0 = ((b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y)) * inv;
      let w1 = ((px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y)) * inv;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = a.z * w2 + b.z * w1 + c.z * w0;
      const i = y * w + x;
      if (z >= depth[i]) continue;
      depth[i] = z;
      color[i * 4] = rgb[0]; color[i * 4 + 1] = rgb[1]; color[i * 4 + 2] = rgb[2]; color[i * 4 + 3] = 255;
    }
  }
}

function line(t, a, b, rgb, bias) {
  const { w, h, color, depth } = t;
  const dx = b.x - a.x, dy = b.y - a.y;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let s = 0; s <= steps; s++) {
    const f = s / steps;
    const x = Math.round(a.x + dx * f), y = Math.round(a.y + dy * f);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const z = a.z + (b.z - a.z) * f - bias;
    const i = y * w + x;
    if (z >= depth[i]) continue;
    depth[i] = z;
    color[i * 4] = rgb[0]; color[i * 4 + 1] = rgb[1]; color[i * 4 + 2] = rgb[2]; color[i * 4 + 3] = 255;
  }
}

/**
 * Render a list of parts. Each part is
 *   { solid, color:[r,g,b], edge?:[r,g,b], edgeAxis?:0|1|2, lineColor?, hidden? }
 * Geometry is cached on the part object, because spinning a model re-renders
 * the same surface sixty times a second.
 */
export function render(t, parts, cam, { lines = true } = {}) {
  const lineBias = Math.max(0.01, cam.radius * 0.004);
  for (const part of parts) {
    if (part.hidden) continue;
    if (!part._rects) { part._rects = surface(part.solid); }
    for (const r of part._rects) {
      const q = corners(r).map((p) => project(cam, p));
      // Backface cull: the solids are closed, so anything facing away is
      // interior and only costs fill.
      const facing = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[2].x - q[0].x) * (q[1].y - q[0].y);
      if (facing >= 0) continue;
      const rgb = faceColor(part, r);
      tri(t, q[0], q[1], q[2], rgb);
      tri(t, q[0], q[2], q[3], rgb);
    }
  }
  if (!lines) return t;
  for (const part of parts) {
    if (part.hidden) continue;
    if (!part._lines) { part._lines = creases(part._rects); }
    const rgb = part.lineColor || [60, 48, 34];
    for (const [a, b] of part._lines) line(t, project(cam, a), project(cam, b), rgb, lineBias);
  }
  return t;
}
