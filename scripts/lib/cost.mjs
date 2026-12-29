// Cost rollup and shopping list. Sheet counts come from the real nesting
// layouts rather than a square-footage guess, so the plywood line is a buy
// quantity you can hand to a lumberyard.

import { STANDARDS, MATERIALS, DOOR_OPTIONS } from './defaults.mjs';
import { nestAll, lumberTally, isSheetMaterial } from './nest.mjs';

const money = (v) => Math.round(v * 100) / 100;

/** Shop-hour factors per door construction — time is part of this decision. */
export const BUILD_HOURS = {
  carcassPerCabinet: 2.5,
  // Housing the bottoms, tops and rails instead of butting them. The setup is
  // once for the job — calibrate the width off a calipered sheet, cut test
  // dados in offcuts until the real part slides in, set the stop block — and
  // after that it is handling: position the side, one pass, check. The notches
  // on the parts that reach the stopped end are in the per-joint figure.
  dadoSetup: 1.5,
  dadoPerJoint: 0.05,
  drawerBoxEach: 1.0,
  // The locking rabbet at the four corners, modelled the way the carcass
  // housings are: a setup once for the job and then handling. The setup is two
  // settings calibrated together in offcuts — the dado's width and the
  // rabbet's depth, which have to meet — and it is cheaper than the carcass
  // one because the dado's width comes off the cutter rather than off a
  // calipered sheet. Per box it is 4 dados and 4 rabbeted ends on small, light
  // parts, plus a dry corner before the glue.
  drawerJointSetup: 0.75,
  drawerJointPerBox: 0.3,
  doorHours: {
    'hw-frame-ply-panel': 1.3,   // mill stock, cope and stick, assemble
    'all-solid-hardwood': 2.3,   // + panel glue-ups, flattening
    'all-plywood': 0.9,          // no bit set, but every edge gets banded
  },
  // A flat back costs one extra operation and no extra setup: a rabbet round
  // the back of each thick panel, four passes on a flat workpiece. The frames
  // and the cope-and-stick setting are unchanged. Applied only where a panel
  // is actually rabbeted — the kitchen estimate does not move until that is
  // decided.
  rabbetedPanelExtraHours: 0.15,
  edgeBandPerLf: 0.04,
  finishPerSqFt: 0.12,
  installPerCabinet: 1.0,
  // The second pass, per part, when std.cutAllowance is non-zero. An allowance
  // on ALL FOUR sides means all four edges are saw-cut again: pick the part up,
  // reference an edge, four cuts with a fence change between the pair, set it
  // down. At roughly 30 seconds a cut including handling that is about 2
  // minutes a part — which over 481 parts is the real price of the allowance in
  // time, and it is larger than the price in plywood. Nothing else in this
  // model counts sheet breakdown separately; it is folded into
  // carcassPerCabinet, so this line is the second pass ONLY.
  trimPerPart: 0.04,
};

function priceOf(catalog, key) {
  for (const group of Object.values(catalog)) {
    if (group && typeof group === 'object' && group[key]) return group[key];
  }
  return null;
}

/**
 * Price every sheet material from its nesting result, applying a waste factor
 * on top of the computed layout (saw errors, a void in the wrong place, a
 * panel you cut backwards).
 */
export function sheetCosts(parts, materials = MATERIALS, std = STANDARDS) {
  const nested = nestAll(parts, std);
  const lines = [];
  for (const [key, result] of Object.entries(nested)) {
    const entry = materials.sheet[key];
    if (!entry) continue;
    const nestedCount = result.stats.sheetCount;
    const buyCount = Math.ceil(nestedCount * (1 + std.sheetWasteFactor));
    lines.push({
      category: 'Sheet goods',
      key,
      item: entry.label,
      nestedCount,
      qty: buyCount,
      unit: 'sheet',
      unitPrice: entry.price,
      total: money(buyCount * entry.price),
      utilization: result.stats.utilization,
      spare: buyCount - nestedCount,
      phase: 'Cabinet build',
      note: `${nestedCount} sheet${nestedCount === 1 ? '' : 's'} per the cutting diagrams at ${result.stats.utilization}% yield, +${buyCount - nestedCount} spare`,
    });
  }
  return { lines, nested };
}

export function lumberCosts(parts, materials = MATERIALS, std = STANDARDS) {
  const tally = lumberTally(parts, std, materials);
  const lines = [];
  for (const [key, v] of Object.entries(tally)) {
    const entry = materials.lumber[key];
    if (!entry) continue;
    lines.push({
      category: 'Lumber',
      key,
      item: entry.label,
      qty: v.purchaseBf,
      unit: entry.unit,
      unitPrice: entry.price,
      total: money(v.purchaseBf * entry.price),
      phase: 'Cabinet build',
      note: `${v.netBf} bf of finished parts, +${Math.round(v.wasteFactor * 100)}% for milling and defect`,
    });
  }
  return { lines, tally };
}

export function hardwareCosts(hardwareTally, materials = MATERIALS) {
  const lines = [];
  for (const [key, qty] of Object.entries(hardwareTally)) {
    const entry = priceOf({ h: materials.hardware }, key);
    if (!entry) continue;
    lines.push({
      category: 'Hardware',
      key,
      item: entry.label,
      qty,
      unit: entry.unit,
      unitPrice: entry.price,
      total: money(qty * entry.price),
      phase: key === 'leveler' ? 'Install' : 'Cabinet build',
    });
  }
  return lines;
}

// How many screws a box of each holds, so a joint count converts to a buy
// quantity. These track the labels in the catalog.
const BOX_COUNTS = {
  'screws-carcass': 100,
  'screws-panel': 100,
  'brads-18ga': 1000,
  'screws-mount': 50,
  'screws-mount-long': 50,
};

export function consumableCosts(ctx, materials = MATERIALS, std = STANDARDS) {
  const { edgeBandLf, frontSqFt, cabinetCount, painting, fasteners } = ctx;
  const lines = [];
  const push = (key, qty, phase, note) => {
    const entry = priceOf({ c: materials.consumables, f: materials.finish }, key);
    if (!entry || qty <= 0) return;
    const q = entry.unit === 'lf' ? Math.ceil(qty) : Math.ceil(qty);
    lines.push({ category: 'Consumables', key, item: entry.label, qty: q, unit: entry.unit, unitPrice: entry.price, total: money(q * entry.price), phase, note });
  };
  push('edgeband-lf', edgeBandLf * 1.15, 'Cabinet build', `${Math.ceil(edgeBandLf)} lf of banded edges, +15%`);
  push('glue-gal', Math.max(1, Math.ceil(cabinetCount / 12)), 'Cabinet build');
  // Fasteners come off the fastener plan, which counts actual joints, not off
  // a round number per cabinet. Each catalog entry says how many are in a box.
  for (const [key, count] of Object.entries(fasteners?.tally || {})) {
    const entry = materials.consumables?.[key];
    if (!entry || !count) continue;
    const per = BOX_COUNTS[key] || 100;
    const noun = /brad|pin|staple|nail/.test(key) ? 'brads' : 'screws';
    push(key, Math.ceil((count * 1.1) / per), 'Cabinet build',
      `${count} ${noun} by the joint count, +10% for the ones you drop and strip — ${per} to a box`);
  }
  push('sandpaper-lot', 1, 'Finishing');
  push('caulk-tube', Math.max(2, Math.ceil(cabinetCount / 5)), 'Install');
  if (painting) {
    // Two primer coats and two topcoats over both faces of every front.
    const coatSqFt = frontSqFt * 2;
    push('primer-gal', Math.ceil((coatSqFt * 2) / 300), 'Finishing', `${Math.round(coatSqFt)} sq ft of front faces x 2 primer coats`);
    push('paint-gal', Math.ceil((coatSqFt * 2) / 350), 'Finishing', `${Math.round(coatSqFt)} sq ft of front faces x 2 topcoats`);
  }
  return lines;
}

/** Shop-hours estimate for one door option. */
export function hoursEstimate(cabinetCount, doorCount, drawerCount, edgeBandLf, frontSqFt, optionKey, housings = 0, partCount = 0, std = STANDARDS) {
  const h = BUILD_HOURS;
  const doors = (doorCount + drawerCount) * (h.doorHours[optionKey] ?? 1.3);
  const dados = housings ? h.dadoSetup + housings * h.dadoPerJoint : 0;
  const trimming = std.cutAllowance > 0 ? partCount * h.trimPerPart : 0;
  // Box assembly plus its corner joinery. One line, because a drawer box is
  // one job: the locking rabbets are cut on the same four parts in the same
  // session, and splitting them out would imply they can be scheduled apart.
  const drawerBoxes = drawerCount
    ? drawerCount * h.drawerBoxEach + h.drawerJointSetup + drawerCount * h.drawerJointPerBox
    : 0;
  const total =
    cabinetCount * h.carcassPerCabinet +
    dados +
    trimming +
    drawerBoxes +
    doors +
    edgeBandLf * h.edgeBandPerLf +
    frontSqFt * h.finishPerSqFt +
    cabinetCount * h.installPerCabinet;
  return {
    carcasses: Math.round(cabinetCount * h.carcassPerCabinet),
    dados: Math.round(dados * 10) / 10,
    trimming: Math.round(trimming * 10) / 10,
    drawerBoxes: Math.round(drawerBoxes),
    fronts: Math.round(doors),
    edgeBanding: Math.round(edgeBandLf * h.edgeBandPerLf),
    finishing: Math.round(frontSqFt * h.finishPerSqFt),
    install: Math.round(cabinetCount * h.installPerCabinet),
    total: Math.round(total),
    weekends: Math.round((total / 14) * 10) / 10,
  };
}

/**
 * Full estimate for one door option: materials, hardware, consumables,
 * countertop, finish, backsplash, contingency, tax.
 */
export function estimate(ctx, optionKey, materials = MATERIALS, std = STANDARDS) {
  const { parts, hardware, edgeBandLf, frontSqFt, cabinetCount, doorCount, drawerCount, countertop, tungOil, backsplash, painting, fasteners } = ctx;

  const sheets = sheetCosts(parts, materials, std);
  const lumber = lumberCosts(parts, materials, std);
  const hw = hardwareCosts(hardware, materials);
  const cons = consumableCosts({ edgeBandLf, frontSqFt, cabinetCount, painting, fasteners }, materials, std);

  const counterLines = Object.entries(countertop?.purchaseSummary || {}).map(([key, v]) => ({
    category: 'Countertop',
    key,
    item: v.label,
    qty: v.qty,
    unit: 'each',
    unitPrice: v.price,
    total: money(v.qty * v.price),
    phase: 'Countertop',
  }));

  const finishLines = [];
  if (tungOil) {
    const oil = materials.finish['tung-oil-pure-qt'];
    const sol = materials.finish['citrus-solvent-qt'];
    if (oil) finishLines.push({ category: 'Countertop finish', key: 'tung-oil-pure-qt', item: oil.label, qty: tungOil.quartsOil, unit: 'qt', unitPrice: oil.price, total: money(tungOil.quartsOil * oil.price), phase: 'Countertop', note: `${tungOil.coats} coats, ${tungOil.quartsOilNeeded} qt needed` });
    if (sol) finishLines.push({ category: 'Countertop finish', key: 'citrus-solvent-qt', item: sol.label, qty: tungOil.quartsSolvent, unit: 'qt', unitPrice: sol.price, total: money(tungOil.quartsSolvent * sol.price), phase: 'Countertop' });
  }

  const ledgerLf = ctx.ledgerLf || 0;
  const structureLines = [];
  if (ledgerLf > 0) {
    const e = materials.lumber['2x4'];
    const qty = Math.ceil(ledgerLf * 1.1);
    if (e) structureLines.push({ category: 'Install', key: '2x4', item: e.label, qty, unit: 'lf', unitPrice: e.price, total: money(qty * e.price), phase: 'Install', note: `${Math.ceil(ledgerLf)} lf of wall ledger, +10%` });
  }

  const backsplashLines = backsplash
    ? backsplash.breakdown.map((b) => ({
        category: 'Backsplash',
        item: b.item,
        qty: 1,
        unit: 'lot',
        unitPrice: b.cost,
        total: b.cost,
        phase: 'Backsplash',
        who: b.who,
        note: b.note,
      }))
    : [];

  const lines = [...sheets.lines, ...lumber.lines, ...hw, ...cons, ...structureLines, ...counterLines, ...finishLines, ...backsplashLines];

  const byCategory = {};
  for (const l of lines) {
    byCategory[l.category] = money((byCategory[l.category] || 0) + l.total);
  }
  const subtotal = money(lines.reduce((s, l) => s + l.total, 0));
  const contingency = money(subtotal * std.contingency);
  const tax = money((subtotal + contingency) * std.salesTaxRate);

  return {
    optionKey,
    optionLabel: DOOR_OPTIONS[optionKey]?.label || optionKey,
    lines,
    byCategory,
    subtotal,
    contingency,
    contingencyRate: std.contingency,
    tax,
    taxRate: std.salesTaxRate,
    total: money(subtotal + contingency + tax),
    nested: sheets.nested,
    lumberTally: lumber.tally,
    hours: hoursEstimate(cabinetCount, doorCount, drawerCount, edgeBandLf, frontSqFt, optionKey, fasteners?.housings || 0, parts.reduce((a, p) => a + p.qty, 0), std),
  };
}

/** Collapse an estimate's lines into a checkable shopping list. */
export function shoppingList(est) {
  const groups = {};
  for (const l of est.lines) {
    const phase = l.phase || 'Other';
    groups[phase] = groups[phase] || [];
    groups[phase].push({
      id: `${l.category}:${l.key || l.item}`.replace(/\s+/g, '-').toLowerCase(),
      item: l.item,
      qty: l.qty,
      unit: l.unit,
      unitPrice: l.unitPrice,
      total: l.total,
      category: l.category,
      note: l.note,
      who: l.who,
    });
  }
  return groups;
}
