#!/usr/bin/env node
// Write every model in the catalogue to site/models/ as a GLB, plus the
// index the Godot app reads to build its picker.
//
//   node scripts/export3d.mjs
//   node scripts/export3d.mjs --only joint-locking-rabbet
//
// Called by scripts/build.mjs, so a rebuild refreshes the models with the
// plan. The output is generated, and gitignored for the same reason
// site/data.js is.

import fs from 'node:fs';
import path from 'node:path';
import { compute } from './lib/compute.mjs';
import { catalog, buildModel, JOINTS } from './lib/parts3d.mjs';
import { exportModel, exportMeta, fileFor, metaFor } from './lib/gltf.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

/** Every model written out, and the index describing them. Returns totals. */
export function exportAll(payload, outDir, only = null) {
  fs.mkdirSync(outDir, { recursive: true });

  // Stale models from a previous build would still be served and still load,
  // so a cabinet deleted from the plan would linger in the picker.
  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith('.glb') || f.endsWith('.json')) fs.unlinkSync(path.join(outDir, f));
  }

  const noteFor = new Map(JOINTS.map((j) => [j.id, j.note]));
  const groups = [];
  let files = 0, bytes = 0, nodes = 0;

  for (const g of catalog(payload)) {
    const items = [];
    for (const it of g.items) {
      if (only && it.id !== only) continue;
      const model = buildModel(payload, it.id);
      if (!model) throw new Error(`catalog lists "${it.id}" but buildModel returns nothing`);
      const glb = exportModel(model);
      fs.writeFileSync(path.join(outDir, fileFor(it.id)), glb);
      fs.writeFileSync(path.join(outDir, metaFor(it.id)), JSON.stringify(exportMeta(model)));
      files++; bytes += glb.byteLength; nodes += model.parts.length;
      items.push({
        id: it.id,
        label: it.label,
        file: fileFor(it.id),
        meta: metaFor(it.id),
        parts: model.parts.length,
        bytes: glb.byteLength,
        note: it.note || noteFor.get(it.id) || model.subtitle || null,
        view: model.view || null,
      });
    }
    if (items.length) groups.push({ group: g.group, items });
  }

  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({
    builtAt: payload.builtAt || new Date().toISOString(),
    unit: 'metre',
    groups,
  }, null, 1));

  return { files, bytes, nodes, groups: groups.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--only');
  const only = i >= 0 ? argv[i + 1] : null;
  const payload = compute(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'kitchen.json'), 'utf8')));
  const out = path.join(ROOT, 'site', 'models');
  const t = exportAll(payload, out, only);
  console.log(`${t.files} models, ${t.nodes} parts, ${Math.round(t.bytes / 1024)} KB -> site/models/`);
}
