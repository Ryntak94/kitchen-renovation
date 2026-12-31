#!/usr/bin/env node
// Render a 3D model to a PNG from the command line.
//
//   node scripts/render3d.mjs B1-carcass --out /tmp/b1.png --az 35 --el 25
//   node scripts/render3d.mjs --list
//   node scripts/render3d.mjs joint-locking-rabbet --sheet   (all 8 corner views)
//
// Same modules the browser viewer uses, so this is the drawing, not a
// different drawing of the same thing.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { compute } from './lib/compute.mjs';
import { catalog, buildModel, explode } from './lib/parts3d.mjs';
import { target, clear, frame, render } from './lib/raster.mjs';
import { CORNERS } from './lib/views3d.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : dflt;
};
const has = (name) => argv.includes(`--${name}`);

const kitchen = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kitchen.json'), 'utf8'));
const payload = compute(kitchen);

if (has('list') || !argv.length || argv[0].startsWith('--')) {
  for (const g of catalog(payload)) {
    console.log(`\n${g.group}`);
    for (const it of g.items) console.log(`  ${it.id.padEnd(34)} ${it.label}`);
  }
  if (!has('list')) console.log('\nRender one:  node scripts/render3d.mjs <id> --out out.png');
  process.exit(0);
}

const id = argv[0];
const model = buildModel(payload, id);
if (!model) { console.error(`No model "${id}". Try --list.`); process.exit(1); }

const W = Number(flag('w', 900)), H = Number(flag('h', 700));
const SS = Number(flag('ss', 2));                       // supersample factor
const out = flag('out', path.join(ROOT, `${id}.png`));
const views = has('sheet')
  ? CORNERS
  : [{ label: 'view', azimuth: Number(flag('az', model.view?.azimuth ?? 35)), elevation: Number(flag('el', model.view?.elevation ?? 25)) }];

const ex = Number(flag('ex', model.explodeDefault ?? 0));
const shown = explode(model, ex);

const tiles = views.map((v) => {
  const t = target(W * SS, H * SS);
  clear(t);
  const cam = frame(shown, { azimuth: v.azimuth, elevation: v.elevation, perspective: has('persp') ? 1 : 0 }, W * SS, H * SS);
  render(t, shown, cam);
  return downsample(t, SS);
});

const grid = views.length > 1 ? { cols: 4, rows: Math.ceil(views.length / 4) } : { cols: 1, rows: 1 };
writePng(out, compose(tiles, grid, W, H));
console.log(`${model.label}\n${views.length} view(s) -> ${out}`);

// ---- helpers -------------------------------------------------------------

function downsample(t, k) {
  if (k === 1) return t;
  const w = t.w / k, h = t.h / k;
  const o = { w, h, color: new Uint8ClampedArray(w * h * 4) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) {
      const i = ((y * k + dy) * t.w + x * k + dx) * 4;
      r += t.color[i]; g += t.color[i + 1]; b += t.color[i + 2];
    }
    const n = k * k, j = (y * w + x) * 4;
    o.color[j] = r / n; o.color[j + 1] = g / n; o.color[j + 2] = b / n; o.color[j + 3] = 255;
  }
  return o;
}

function compose(tiles, grid, w, h) {
  if (tiles.length === 1) return tiles[0];
  const W2 = grid.cols * w, H2 = grid.rows * h;
  const o = { w: W2, h: H2, color: new Uint8ClampedArray(W2 * H2 * 4) };
  o.color.fill(255);
  tiles.forEach((t, i) => {
    const ox = (i % grid.cols) * w, oy = Math.floor(i / grid.cols) * h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4, d = ((oy + y) * W2 + ox + x) * 4;
      o.color[d] = t.color[s]; o.color[d + 1] = t.color[s + 1]; o.color[d + 2] = t.color[s + 2]; o.color[d + 3] = 255;
    }
  });
  return o;
}

function writePng(file, img) {
  const raw = Buffer.alloc((img.w * 4 + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (img.w * 4 + 1)] = 0;
    Buffer.from(img.color.buffer, y * img.w * 4, img.w * 4).copy(raw, y * (img.w * 4 + 1) + 1);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0); ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}

var CRC = null;
function crc32(buf) {
  if (!CRC) {
    CRC = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c ^ -1;
}
