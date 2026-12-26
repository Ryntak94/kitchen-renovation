// Butcher block countertop planning, pure tung oil finish schedule, and the
// backsplash takeoff that gets priced against the hard budget cap.

import { STANDARDS, MATERIALS } from './defaults.mjs';
import { roundTo } from './frac.mjs';

const r16 = (v) => roundTo(v, 16);
const money = (v) => Math.round(v * 100) / 100;

/**
 * Plan butcher block purchases for a set of counter runs.
 * Runs are consumed longest-first; offcuts from an earlier slab are reused
 * before buying new stock, which is what actually happens in a shop.
 */
export function planCountertop(runs, catalog = MATERIALS.counter, std = STANDARDS) {
  const stock = Object.entries(catalog)
    .map(([key, v]) => ({ key, ...v }))
    .sort((a, b) => a.length - b.length);
  const seamAllowance = 0.5; // trim at each cut
  const warnings = [];
  const purchases = [];
  const inventory = []; // reusable offcuts
  const assignments = [];

  const ordered = [...runs].sort((a, b) => b.length - a.length);

  for (const run of ordered) {
    const need = run.length;
    const depth = run.depth ?? std.counterDepth;
    const widestStock = Math.max(...stock.map((s) => s.width));
    if (depth > widestStock) {
      warnings.push(`${run.id}: ${depth}" deep exceeds the widest stock slab (${widestStock}") — this run needs an edge-glued addition or a custom slab`);
    }

    // Try an existing offcut first.
    const offIdx = inventory.findIndex((o) => o.length >= need + seamAllowance && o.width >= depth);
    if (offIdx >= 0) {
      const off = inventory[offIdx];
      assignments.push({ run: run.id, source: `offcut from slab #${off.fromSlab}`, length: need, cost: 0, seams: 0 });
      off.length = r16(off.length - need - seamAllowance);
      if (off.length < 12) inventory.splice(offIdx, 1);
      continue;
    }

    // Cheapest single slab that covers the run. Ties break toward less waste.
    const single = stock
      .filter((s) => s.length >= need && s.width >= depth)
      .sort((a, b) => a.price - b.price || a.length - b.length || a.width - b.width)[0];
    if (single) {
      const margin = single.length - need;
      if (margin < 1) {
        warnings.push(`${run.id}: the ${single.length}" slab leaves only ${r16(margin)}" of trim margin for a ${need}" run — fine if the wall is straight, but there is no room to scribe`);
      }
      const slabNo = purchases.length + 1;
      purchases.push({ slab: slabNo, key: single.key, label: single.label, price: single.price, length: single.length, width: single.width });
      assignments.push({ run: run.id, source: `slab #${slabNo} (${single.label})`, length: need, cost: single.price, seams: 0 });
      const left = r16(single.length - need - seamAllowance);
      if (left >= 12) inventory.push({ fromSlab: slabNo, length: left, width: single.width });
      continue;
    }

    // Too long for any single slab: break it into the fewest pieces.
    const wideEnough = stock.filter((s) => s.width >= depth);
    const longest = (wideEnough.length ? wideEnough : stock).reduce((a, b) => (b.length > a.length ? b : a));
    let remaining = need;
    let seams = 0;
    const pieces = [];
    while (remaining > 0) {
      const pick = (wideEnough.length ? wideEnough : stock)
        .filter((s) => s.length >= remaining + seamAllowance)
        .sort((a, b) => a.price - b.price || a.length - b.length)[0] || longest;
      const slabNo = purchases.length + 1;
      purchases.push({ slab: slabNo, key: pick.key, label: pick.label, price: pick.price, length: pick.length, width: pick.width });
      const used = Math.min(remaining, pick.length - seamAllowance);
      pieces.push({ slab: slabNo, used: r16(used) });
      const left = r16(pick.length - used - seamAllowance);
      if (left >= 12) inventory.push({ fromSlab: slabNo, length: left, width: pick.width });
      remaining = r16(remaining - used);
      if (remaining > 0) seams += 1;
      if (pieces.length > 8) break;
    }
    assignments.push({ run: run.id, source: pieces.map((p) => `slab #${p.slab}`).join(' + '), length: need, cost: pieces.reduce((s, p) => s + (purchases.find((q) => q.slab === p.slab)?.price || 0), 0), seams });
    if (seams) warnings.push(`${run.id}: needs ${seams} seam${seams > 1 ? 's' : ''} — place them away from the sink and cooktop cutouts`);
  }

  // Geometry and finish area
  let topSqFt = 0;
  let edgeSqFt = 0;
  let cutoutSqFt = 0;
  let linearFt = 0;
  for (const run of runs) {
    const depth = run.depth ?? std.counterDepth;
    topSqFt += (run.length * depth) / 144;
    linearFt += run.length / 12;
    // Exposed edges: the front always, plus any finished ends.
    const exposedEdgeLen = run.length + (run.finishedEnds ?? 0) * depth;
    edgeSqFt += (exposedEdgeLen * std.counterThickness) / 144;
    for (const c of run.cutouts || []) {
      cutoutSqFt += ((c.width || 0) * (c.depth || 0)) / 144;
      // Cutout walls get oiled too — this is the part people forget and it's
      // where water gets in around a sink.
      edgeSqFt += (2 * ((c.width || 0) + (c.depth || 0)) * std.counterThickness) / 144;
    }
  }

  const slabCost = purchases.reduce((s, p) => s + p.price, 0);
  const grouped = {};
  for (const p of purchases) {
    grouped[p.key] = grouped[p.key] || { label: p.label, qty: 0, price: p.price };
    grouped[p.key].qty += 1;
  }

  return {
    runs,
    purchases,
    purchaseSummary: grouped,
    assignments,
    offcuts: inventory,
    warnings,
    geometry: {
      topSqFt: money(topSqFt),
      netTopSqFt: money(topSqFt - cutoutSqFt),
      edgeSqFt: money(edgeSqFt),
      cutoutSqFt: money(cutoutSqFt),
      linearFt: money(linearFt),
      totalSeams: assignments.reduce((s, a) => s + a.seams, 0),
    },
    slabCost: money(slabCost),
  };
}

/**
 * Pure tung oil schedule. Both faces get oiled — sealing only the top on a
 * butcher block is how you get a cupped counter.
 */
/**
 * Pure tung oil schedule.
 *
 * The flood coat goes on both faces and every edge — sealing only the top of a
 * butcher block is how you end up with a cupped counter. Later coats are thin
 * wipe-ons on the top and edges, since the underside is unreachable once the
 * slab is on the cabinets. Coverage is per quart of MIXED product and differs
 * sharply between the flood coat and the wipe-on coats.
 */
export function tungOilPlan(countertop, std = STANDARDS, prices = MATERIALS.finish) {
  const g = countertop.geometry;
  const bothFacesArea = money(g.netTopSqFt * 2 + g.edgeSqFt);
  const topOnlyArea = money(g.netTopSqFt + g.edgeSqFt);
  const coats = std.tungOilCoats;
  const thinnedCoats = Math.min(coats, 3);

  let mixQuarts = 0;
  let oilQuarts = 0;
  let solventQuarts = 0;
  const schedule = [];
  let day = 0;

  for (let c = 1; c <= coats; c++) {
    const bothFaces = c <= std.tungOilBothFacesCoats;
    const area = bothFaces ? bothFacesArea : topOnlyArea;
    const coverage = c === 1 ? std.tungOilCoverageFirstCoat : std.tungOilCoverageSubsequent;
    const mix = area / coverage;
    const thinned = c <= thinnedCoats;
    const oilFraction = thinned ? 1 / (1 + std.tungOilThinnerRatio) : c === coats ? 1 : 2 / 3;

    mixQuarts += mix;
    oilQuarts += mix * oilFraction;
    solventQuarts += mix * (1 - oilFraction);

    schedule.push({
      coat: c,
      day,
      area: money(area),
      surfaces: bothFaces ? 'top, underside, all edges, cutout walls' : 'top and edges',
      mixQuarts: Math.round(mix * 100) / 100,
      mix: thinned
        ? `1:1 pure tung oil : citrus solvent`
        : c === coats
          ? 'neat tung oil, very thin wipe-on'
          : '2:1 tung oil : citrus solvent',
      action: c === 1
        ? 'Flood every surface including the underside and the sink cutout walls. Keep it wet 30–40 min, re-wetting dry spots, then wipe off every bit of excess.'
        : 'Thin wipe-on coat, let it sit 20–30 min, then wipe off all excess. Oil left standing will stay sticky for weeks.',
      waitDays: std.tungOilCureDaysBetweenCoats,
    });
    day += std.tungOilCureDaysBetweenCoats;
  }

  const qtOil = Math.ceil(oilQuarts * 10) / 10;
  const qtSolvent = Math.ceil(solventQuarts * 10) / 10;
  const buyOil = Math.ceil(qtOil);
  const buySolvent = Math.ceil(qtSolvent);
  const oilPrice = prices['tung-oil-pure-qt']?.price ?? 0;
  const solventPrice = prices['citrus-solvent-qt']?.price ?? 0;

  return {
    coats,
    bothFacesArea,
    topOnlyArea,
    mixQuarts: Math.round(mixQuarts * 100) / 100,
    quartsOilNeeded: qtOil,
    quartsSolventNeeded: qtSolvent,
    quartsOil: buyOil,
    quartsSolvent: buySolvent,
    cost: money(buyOil * oilPrice + buySolvent * solventPrice),
    activeDays: day,
    fullCureDays: std.tungOilFullCureDays,
    schedule,
    notes: [
      `Oil the slabs BEFORE install, on sawhorses — it is the only time you can properly reach the underside and the edges.`,
      `Pure tung oil cures by oxidation, not evaporation. ${std.tungOilCureDaysBetweenCoats} days between coats is a floor; a cool or humid shop pushes it longer.`,
      `Thin the early coats. Neat tung oil on bare maple sits on the surface instead of penetrating.`,
      `Oil-soaked rags self-heat and can ignite. Spread them flat outdoors to dry or drown them in water before binning.`,
      `Full cure is about ${std.tungOilFullCureDays} days. No standing water and no cutting directly on the surface until then.`,
      `Seal the sink cutout walls especially well, and re-oil them if you ever re-cut. That edge is where water gets into a butcher block.`,
    ],
  };
}

/** Backsplash square footage and a priced estimate against the budget cap. */
export function planBacksplash(areas, prices = MATERIALS.backsplash, std = STANDARDS) {
  const warnings = [];
  let grossSqFt = 0;
  let deductSqFt = 0;
  let trimLf = 0;

  const detailed = areas.map((a) => {
    const width = a.end - a.start;
    const height = a.top - a.bottom;
    const gross = (width * height) / 144;
    const deductions = (a.deductions || []).reduce((s, d) => s + (d.sqft ?? ((d.width || 0) * (d.height || 0)) / 144), 0);
    grossSqFt += gross;
    deductSqFt += deductions;
    trimLf += (a.trimLf ?? 0);
    if (height <= 0 || width <= 0) warnings.push(`${a.id}: zero or negative area — check start/end/bottom/top`);
    return {
      ...a,
      width,
      height,
      grossSqFt: money(gross),
      deductSqFt: money(deductions),
      netSqFt: money(gross - deductions),
    };
  });

  const netSqFt = money(grossSqFt - deductSqFt);
  const orderSqFt = Math.ceil(netSqFt * (1 + std.backsplashWasteFactor));

  const tile = money(orderSqFt * prices.tilePricePerSqFt);
  const labor = money(Math.max(netSqFt * prices.laborPricePerSqFt, prices.minimumJobCharge));
  const setMaterials = money(netSqFt * prices.setMaterialsPerSqFt);
  const trim = money(trimLf * prices.trimPricePerLf);
  const total = money(tile + labor + setMaterials + trim);
  const cap = prices.budgetCap;

  if (total > cap) {
    warnings.push(`estimate $${total} is over the $${cap} cap by $${money(total - cap)} — the levers are tile price ($${prices.tilePricePerSqFt}/sf), area (${netSqFt} sf), or doing the work yourself`);
  }

  // What tile price per sq ft would land exactly on the cap?
  const fixed = labor + setMaterials + trim;
  const maxTileBudget = cap - fixed;
  const maxTilePricePerSqFt = orderSqFt > 0 ? money(maxTileBudget / orderSqFt) : 0;

  return {
    areas: detailed,
    grossSqFt: money(grossSqFt),
    deductSqFt: money(deductSqFt),
    netSqFt,
    orderSqFt,
    trimLf: money(trimLf),
    wasteFactor: std.backsplashWasteFactor,
    breakdown: [
      { item: `Tile, ${orderSqFt} sf ordered (${netSqFt} sf net + ${Math.round(std.backsplashWasteFactor * 100)}% waste)`, cost: tile, who: 'you' },
      { item: `Installation labor, ${netSqFt} sf @ $${prices.laborPricePerSqFt}/sf`, cost: labor, who: 'installer', note: labor === prices.minimumJobCharge ? `at the $${prices.minimumJobCharge} job minimum` : undefined },
      { item: `Setting materials (thinset, grout, sealer)`, cost: setMaterials, who: 'installer' },
      { item: `Edge/pencil trim, ${money(trimLf)} lf`, cost: trim, who: 'you' },
    ].filter((b) => b.cost > 0),
    total,
    cap,
    headroom: money(cap - total),
    overBudget: total > cap,
    maxTilePricePerSqFt,
    warnings,
    guidance: [
      `Get three quotes. Ask each to price it two ways: supply-and-install, and labor-only with you supplying tile.`,
      `Labor-only with your own tile is usually the cheaper path and it's how you control the $${prices.budgetCap} cap.`,
      `At ${netSqFt} sf you can afford tile up to about $${maxTilePricePerSqFt}/sf and still land inside the cap.`,
      `Confirm who handles outlet extensions — a tiled wall pushes every box forward and that is electrical work.`,
      `Schedule the tile AFTER the counters are in and the tung oil has cured, and have them mask the maple.`,
    ],
  };
}
