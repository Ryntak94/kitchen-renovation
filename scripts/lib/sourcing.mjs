// What to ask for, and who to ask — the plan's materials turned into a list
// you can read down a phone.
//
// The shopping list on the Costs tab answers "what does this cost". That is a
// different question from "what do I say at the counter", which needs the
// kitchen and the prototype added together (they are two trips to the same
// yard, not two projects), grouped by the kind of supplier that stocks each
// thing, and carrying the spec that has to be confirmed before money changes
// hands. A nominal thickness is marketing; several numbers in this plan only
// work if the sheet is really the thickness on the label.
//
// Everything here is derived. Add a material to MATERIALS with an `ask` array
// and it appears; change a quantity anywhere and these move with it.

import { MATERIALS } from './defaults.mjs';

const money = (v) => Math.round(v * 100) / 100;

// Supplier buckets, in the order you would actually work through them.
const GROUPS = [
  ['sheet goods', 'Plywood', 'A hardwood plywood dealer, not a big-box store — you want to know the core and the face grade, and to be told the real thickness without a shrug.'],
  ['hardwood', 'Hardwood lumber', 'A hardwood yard. Ask every one of them whether they surface, and what their minimum is; it is the difference between this plan needing a planer and not.'],
  ['softwood', 'Construction lumber and drywall', 'Anywhere, and it is all one trip — the ledger, the prototype facade and the rock for it. The only thing that matters is that the 2x4 is straight.'],
  ['butcher block', 'Butcher block', 'Slab suppliers and some hardwood yards. The longest slab they carry decides whether the counter has a seam.'],
];

/**
 * Merge the kitchen's and the prototype's lines into one buy per material.
 *
 * Quantities are kept apart as well as summed: they are bought months apart,
 * and the prototype's trip happens before the kitchen's cut list is trusted.
 */
export function sourcingList(estimateLines, prototype, countertop, materials = MATERIALS) {
  const byKey = new Map();
  const add = (line, which) => {
    if (!line.key) return;
    const cur = byKey.get(line.key) || { key: line.key, buys: [], total: 0 };
    // Quantities are kept as separate buys rather than summed. One material
    // can be bought two ways on the same trip — a board and an offcut by the
    // foot — and adding "1 board" to "3 lf" produces a number meaning nothing.
    // A zero-cost buy is material the plan already has coming from somewhere
    // else — an offcut, not a thing to order. It still belongs on the list so
    // the quantity is honest, but it is not something to ask for.
    cur.buys.push({ which, qty: line.qty, unit: line.unit, total: line.total, item: line.item,
                    free: line.total === 0 });
    cur.total = money(cur.total + line.total);
    byKey.set(line.key, cur);
  };
  for (const l of estimateLines || []) add(l, 'kitchen');
  for (const l of prototype?.lines || []) add(l, 'prototype');

  // Catalog lookup across every material family.
  const find = (key) => {
    for (const family of ['sheet', 'lumber', 'counter', 'consumables', 'construction']) {
      if (materials[family]?.[key]) return { family, entry: materials[family][key] };
    }
    return null;
  };

  const items = [];
  for (const row of byKey.values()) {
    const hit = find(row.key);
    if (!hit) continue;
    const e = hit.entry;
    const supplier = e.supplier || (hit.family === 'counter' ? 'butcher block' : null);
    if (!supplier) continue;                       // hardware, finish, consumables
    items.push({
      ...row,
      supplier,
      label: e.label,
      price: e.price,
      priceUnit: e.unit,
      placeholder: !!e.placeholder,
      quoted: e.quoted || null,
      critical: !!e.critical,
      contingent: e.contingent || null,
      ask: e.ask || [],
    });
  }

  // Materials nothing currently buys, but that a pending decision would —
  // worth a price while you are on the phone rather than after the decision.
  for (const [key, e] of Object.entries(materials.lumber || {})) {
    if (!e.contingent || byKey.has(key)) continue;
    items.push({
      key, buys: [], total: 0,
      supplier: e.supplier || 'hardwood', label: e.label, price: e.price, priceUnit: e.unit,
      placeholder: !!e.placeholder, quoted: e.quoted || null, critical: false,
      contingent: e.contingent, ask: e.ask || [],
    });
  }

  // Butcher block: slabs, from the counter plan's own purchase list.
  const slabs = (countertop?.purchases || []).map((s) => ({ ...s }));

  const groups = GROUPS.map(([supplier, title, who]) => ({
    supplier,
    title,
    who,
    items: items.filter((i) => i.supplier === supplier)
      .sort((a, b) => Number(b.critical) - Number(a.critical)
        || Number(!!a.contingent) - Number(!!b.contingent)
        || b.total - a.total),
    ask: supplier === 'butcher block' ? (materials.counterAsk || []) : [],
  })).filter((g) => g.items.length || g.ask.length);

  const bought = items.filter((i) => i.total > 0);
  return {
    groups,
    slabs,
    // What you are coming back with. "Unpriced" is a number this plan openly
    // invented; "unquoted" is the wider and more uncomfortable set — anything
    // being bought on a price nobody has actually been given.
    unpriced: bought.filter((i) => i.placeholder),
    unquoted: bought.filter((i) => !i.quoted),
    quoted: bought.filter((i) => i.quoted),
    contingent: items.filter((i) => i.contingent),
  };
}
