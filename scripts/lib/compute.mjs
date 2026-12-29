// Turns collected kitchen data into everything the website renders.
// One entry point: compute(kitchen) -> payload.

import { STANDARDS, MATERIALS, DOOR_OPTIONS, CABINET_TYPES } from './defaults.mjs';
import { cabinetSpec, cabinetBox, frontLayout, groupCutList, frontsWithFaces, fillerParts, endPanelParts, finishedEndPlan, fastenerPlan } from './cutlist.mjs';
import { nestAll, lumberTally, isSheetMaterial } from './nest.mjs';
import { estimate, shoppingList } from './cost.mjs';
import { planCountertop, tungOilPlan, planBacksplash } from './surfaces.mjs';
import { buildSequence } from './sequence.mjs';
import { planPrototype } from './prototype.mjs';
import { sourcingList } from './sourcing.mjs';
import { validate } from './validate.mjs';
import { roundTo, fmtIn } from './frac.mjs';
import { BUILD_NOTES, NOTE_SOURCES, plannerGaps } from './notes.mjs';

const money = (v) => Math.round(v * 100) / 100;
const deepMerge = (base, over) => {
  if (!over) return base;
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object'
      ? deepMerge(base[k], v)
      : v;
  }
  return out;
};

export const DEFAULT_OPTION = 'hw-frame-ply-panel';

/** Build specs + a full estimate for one door construction option. */
function optionBundle(kitchen, optionKey, std, materials, surfaces) {
  const sheets = {
    box: kitchen.sheetChoices?.box || 'ply-0.75-maple',
    back: kitchen.sheetChoices?.back || 'ply-0.5-maple',
    drawer: kitchen.sheetChoices?.drawer || 'ply-0.5-maple',
    panel: kitchen.sheetChoices?.panel || 'ply-0.25-maple',
  };

  // Which ends are open to the room, and what each one costs its cabinet. A
  // finished end panel is applied outside the box, so the box is cut narrower
  // by the panel's thickness — the appliance slot and the wall-to-wall run
  // length both have to come out unchanged.
  const endPlan = finishedEndPlan(kitchen, std);
  const specs = (kitchen.cabinets || []).map((cab) => {
    const loss = endPlan.get(cab.id)?.widthLoss || 0;
    return cabinetSpec(loss ? { ...cab, width: roundTo(cab.width - loss, 16), declaredWidth: cab.width } : cab,
                       optionKey, std, sheets);
  });

  // Fillers and end panels belong to the layout rather than to any one
  // cabinet, so they are cut from the gaps and the open ends between runs and
  // appended to the same parts list.
  const filler = fillerParts(kitchen, optionKey, std, sheets);
  const endPanels = endPanelParts(kitchen, optionKey, std, sheets);
  const parts = [...specs.flatMap((s) => s.parts), ...filler.parts, ...endPanels.parts];
  const warnings = [...specs.flatMap((s) => s.warnings), ...filler.warnings, ...endPanels.warnings];

  const hardware = {};
  for (const s of specs) {
    for (const [k, v] of Object.entries(s.hardware)) hardware[k] = (hardware[k] || 0) + v;
  }

  const edgeBandLf = money(specs.reduce((a, s) => a + s.edgeBandLf, 0) + filler.edgeBandLf + endPanels.edgeBandLf);
  const frontSqFt = money(specs.reduce((a, s) => a + s.frontFinishSqFt, 0) + filler.faceSqFt + endPanels.faceSqFt);
  const doorCount = specs.reduce((a, s) => a + s.doorCount, 0);
  const drawerCount = specs.reduce((a, s) => a + s.drawerCount, 0);

  // Wall ledger: one continuous run per wall carrying base or tall cabinets.
  const ledgerLf = (kitchen.walls || []).reduce((sum, w) => {
    const on = (kitchen.cabinets || []).filter((c) => c.wall === w.id && c.type !== 'wall');
    if (!on.length) return sum;
    const start = Math.min(...on.map((c) => c.position));
    const end = Math.max(...on.map((c) => c.position + c.width));
    return sum + (end - start) / 12;
  }, 0);

  // Every screw in the carcasses, where it is driven from and what covers it.
  // The shopping list buys off this rather than off a round number of boxes.
  const fasteners = fastenerPlan(kitchen, specs, endPanels.panels, std);

  const est = estimate(
    {
      parts, hardware, edgeBandLf, frontSqFt, fasteners,
      cabinetCount: specs.length, doorCount, drawerCount,
      countertop: surfaces.countertop, tungOil: surfaces.tungOil, backsplash: surfaces.backsplash,
      painting: kitchen.finishPlan?.painted ?? true,
      ledgerLf,
    },
    optionKey, materials, std
  );

  return { optionKey, option: DOOR_OPTIONS[optionKey], specs, parts, hardware, warnings, fasteners,
           fillers: filler.fillers, endPanels: endPanels.panels,
           edgeBandLf, frontSqFt, doorCount, drawerCount, ledgerLf: money(ledgerLf), estimate: est };
}

/** Per-wall elevation geometry for the SVG drawings on the site. */
function elevations(kitchen, std, primarySpecs) {
  const specById = Object.fromEntries(primarySpecs.map((s) => [s.cabinet.id, s]));
  return (kitchen.walls || []).map((wall) => {
    // A diagonal corner cabinet runs along two walls, so it shows on both
    // elevations: once as itself, once as its second leg.
    const placements = [];
    for (const c of kitchen.cabinets || []) {
      if (c.wall === wall.id) placements.push({ c, position: c.position, secondLeg: false });
      else if (c.corner?.wall === wall.id) placements.push({ c, position: c.corner.position, secondLeg: true });
    }
    const cabs = placements
      .sort((a, b) => a.position - b.position)
      .map(({ c, position, secondLeg }) => {
        const spec = specById[c.id];
        const box = cabinetBox(c, std);
        // Cabinets over a fridge or an over-the-range microwave start higher
        // than the standard wall-cabinet line.
        const bottom = c.bottomHeight ?? (c.type === 'wall' ? std.counterHeight + std.backsplashGap : std.toeKickHeight);
        // A 45-degree face cannot be drawn truthfully on a flat elevation, so
        // a diagonal corner is shown as a block on both walls instead of a
        // foreshortened door that would mislead on the cut list.
        const fronts = (spec && !box.type.diagonal) ? frontsWithFaces(spec, std) : [];
        return {
          id: c.id, label: c.label, type: c.type, position, secondLeg,
          diagonal: box.type.diagonal
            ? { leg: box.width, faceWidth: spec?.fronts?.[0]?.diagonal?.faceWidth ?? null, susan: c.susan || null }
            : null,
          width: box.width, height: box.height, depth: box.depth,
          bottom, top: bottom + box.height, fronts,
          doorCount: spec?.doorCount ?? 0, drawerCount: spec?.drawerCount ?? 0,
          shelves: c.shelves ?? 0, notes: c.notes,
        };
      });
    const datumSide = wall.mirrored ? 'right' : 'left';
    const subject = wall.datumLabel || 'Position 0';
    const datum = `${subject.charAt(0).toUpperCase()}${subject.slice(1)} is on the ${datumSide}.`;
    return {
      id: wall.id,
      label: wall.label || wall.id,
      length: wall.length,
      height: wall.height ?? std.ceilingHeight,
      mirrored: !!wall.mirrored,
      datumNote: `Drawn as seen standing in the room. ${datum} Dimensions are measured from position 0 either way.`,
      openings: wall.openings || [],
      appliances: (kitchen.appliances || []).filter((a) => a.wall === wall.id),
      cabinets: cabs,
      counterRuns: (kitchen.counterRuns || []).filter((r) => r.wall === wall.id),
      backsplashAreas: (kitchen.backsplashAreas || []).filter((b) => b.wall === wall.id),
      counterHeight: std.counterHeight,
      counterThickness: std.counterThickness,
      toeKickHeight: std.toeKickHeight,
      wallCabBottom: std.counterHeight + std.backsplashGap,
    };
  });
}

/**
 * Attach navigation links and a fix command to each issue.
 *
 * An issue is only useful if you can get from it to the thing it is about.
 * Scopes are free text from the validators ("B1", "B1/B2", "WC3, WC4",
 * "cut list", "countertop"), so tokens are matched against the real entity
 * ids and anything left over falls back to a topical link.
 */
function linkIssues(issues, kitchen, backsplash) {
  const index = {
    cabinets: new Map((kitchen.cabinets || []).map((c) => [c.id, c])),
    walls: new Map((kitchen.walls || []).map((w) => [w.id, w])),
    runs: new Map((kitchen.counterRuns || []).map((r) => [r.id, r])),
    areas: new Map((kitchen.backsplashAreas || []).map((a) => [a.id, a])),
    appliances: new Map((kitchen.appliances || []).map((a) => [a.id, a])),
  };

  const SECTION = {
    cabinet: 'cabinets',
    wall: 'walls',
    run: 'counters',
    area: 'backsplash',
    appliance: 'appliances',
    price: 'prices',
  };

  return issues.map((issue) => {
    const links = [];
    const seen = new Set();
    const add = (label, href) => {
      if (href && !seen.has(href)) { seen.add(href); links.push({ label, href }); }
    };

    const scope = String(issue.scope || '');
    const tokens = scope.split(/[\s,/]+/).map((t) => t.trim()).filter(Boolean);
    let section = null;

    for (const t of tokens) {
      if (index.cabinets.has(t)) {
        const c = index.cabinets.get(t);
        add(`${t} detail`, `cabinets/cab-${t}`);
        if (c.wall) add(`${c.wall} elevation`, `elevations/wall-${c.wall}`);
        section ??= SECTION.cabinet;
      } else if (index.runs.has(t)) {
        const r = index.runs.get(t);
        add(`${t} on the countertop plan`, `countertop/run-${t}`);
        if (r.wall) add(`${r.wall} elevation`, `elevations/wall-${r.wall}`);
        section ??= SECTION.run;
      } else if (index.areas.has(t)) {
        const a = index.areas.get(t);
        add(`${t} takeoff`, `backsplash/area-${t}`);
        if (a.wall) add(`${a.wall} elevation`, `elevations/wall-${a.wall}`);
        section ??= SECTION.area;
      } else if (index.appliances.has(t)) {
        const a = index.appliances.get(t);
        add(`${a.wall} elevation`, `elevations/wall-${a.wall}`);
        section ??= SECTION.appliance;
      } else if (index.walls.has(t)) {
        add(`${t} elevation`, `elevations/wall-${t}`);
        section ??= SECTION.wall;
      }
    }

    // Topical links from the scope and the message text.
    const text = `${scope} ${issue.message || ''} ${issue.fix || ''}`.toLowerCase();
    if (text.includes('backsplash') || text.includes('tile')) {
      add('Backsplash budget', 'backsplash');
      section ??= SECTION.area;
    }
    if (text.includes('cap') || text.includes('budget') || text.includes('$')) {
      add('Costs & shopping', 'costs');
      section ??= SECTION.price;
    }
    if (text.includes('slab') || text.includes('seam') || text.includes('countertop') || text.includes('counter')) {
      add('Countertop plan', 'countertop');
      section ??= SECTION.run;
    }
    if (text.includes('cut list') || text.includes('panel') || text.includes('front')) {
      add('Cut lists', 'cutlist');
      section ??= SECTION.cabinet;
    }
    if (text.includes('sheet') || text.includes('nest')) add('Sheet layouts', 'sheets');
    if (text.includes('filler') || text.includes('clearance') || text.includes('corner')) {
      add('Elevations', 'elevations');
    }
    if (!links.length) add('Overview', 'overview');

    const command = section ? `node scripts/collect.mjs --section ${section}` : null;
    return { ...issue, links: links.slice(0, 4), command };
  });
}

export function compute(kitchen) {
  const std = deepMerge(STANDARDS, kitchen.standards);
  const materials = deepMerge(MATERIALS, kitchen.materials);

  // Surfaces are independent of the door decision, so compute them once.
  const countertop = planCountertop(kitchen.counterRuns || [], materials.counter, std);
  const tungOil = tungOilPlan(countertop, std, materials.finish);
  const backsplash = planBacksplash(kitchen.backsplashAreas || [], materials.backsplash, std);
  const surfaces = { countertop, tungOil, backsplash };

  const optionKeys = Object.keys(DOOR_OPTIONS);
  const bundles = {};
  for (const k of optionKeys) bundles[k] = optionBundle(kitchen, k, std, materials, surfaces);

  const chosenDecision = (kitchen.decisions || []).find((d) => d.id === 'door-construction');
  const primaryKey = (chosenDecision?.chosen && bundles[chosenDecision.chosen]) ? chosenDecision.chosen : DEFAULT_OPTION;
  const primary = bundles[primaryKey];

  const nested = nestAll(primary.parts, std);
  const lumber = lumberTally(primary.parts, std, materials);

  // The freestanding test piece you build first. Fixed spec, planned from the
  // same cut-list engine as the kitchen, and it gets its own phase in the
  // sequence because the rest of the cutting genuinely waits on it.
  const prototype = planPrototype(kitchen, std, materials, {
    primaryKey,
    countertop,
    sheets: {
      box: kitchen.sheetChoices?.box || 'ply-0.75-maple',
      back: kitchen.sheetChoices?.back || 'ply-0.5-maple',
      drawer: kitchen.sheetChoices?.drawer || 'ply-0.5-maple',
      panel: kitchen.sheetChoices?.panel || 'ply-0.25-maple',
    },
    planMaterialKeys: new Set(primary.estimate.lines.map((l) => l.key).filter(Boolean)),
    kitchenDoorCount: primary.doorCount,
    kitchenDrawerCount: primary.drawerCount,
    kitchenPartCount: primary.parts.reduce((a, p) => a + p.qty, 0),
    kitchenFrontCount: primary.doorCount + primary.drawerCount,
    // The flat/shaker split across the kitchen's drawers, so the prototype can
    // say exactly what it does and does not rehearse.
    kitchenSlabCount: primary.specs.reduce((a, sp) => a + sp.fronts.filter((f) => f.build === 'slab').length, 0),
    kitchenShakerDrawerCount: primary.specs.reduce((a, sp) => a + sp.fronts.filter((f) => f.kind === 'drawer' && f.build !== 'slab').length, 0),
  });

  const sequence = buildSequence({
    cabinetCount: primary.specs.length,
    doorCount: primary.doorCount,
    drawerCount: primary.drawerCount,
    hours: primary.estimate.hours,
    partCount: primary.parts.reduce((a, p) => a + p.qty, 0),
    tungOil, backsplash, prototype,
    painting: kitchen.finishPlan?.painted ?? true,
  }, std);

  const validation = validate(kitchen, std);
  const cabWarnings = primary.warnings.map((w) => ({ severity: 'warning', scope: 'cut list', message: w }));

  // A material key that is not in the catalog still gets cut and nested, but
  // silently contributes $0 to the estimate — so it is an error, not a note.
  // A price flagged as a placeholder is a number nobody has quoted.
  const materialIssues = [];
  for (const key of new Set(primary.parts.map((p) => p.material).filter(Boolean))) {
    // Consumables too: a cut-list part is not always sheet or lumber — the
    // shelf stiffener is a metal bar bought by the foot.
    const entry = materials.sheet[key] || materials.lumber[key]
      || materials.hardware[key] || materials.consumables[key];
    if (!entry) {
      materialIssues.push({
        severity: 'error', scope: 'prices', blocking: false,
        message: `"${key}" is used by the cut list but has no price in the catalog, so $0 of it is in the estimate`,
        fix: `Add it to MATERIALS in scripts/lib/defaults.mjs, or point sheetChoices at a key that exists.`,
      });
    } else if (entry.placeholder) {
      materialIssues.push({
        severity: 'warning', scope: 'prices',
        message: `${entry.label} is priced at $${entry.price}/${entry.unit} as a placeholder — nobody has quoted that`,
        fix: 'Set your local price so the estimate is worth reading.',
      });
    }
  }
  // ---- what the cut allowance costs, and the one place it cannot be spent --
  //
  // Every part is broken out std.cutAllowance proud on all four sides. For a
  // sheet part that is free of consequences beyond material: you cut rough,
  // then cut finished, and the finished edge is the one that counts. For a
  // five-piece frame member it is not, and that is worth an issue rather than
  // a footnote — a coped rail end IS the finished end. Cut the rail long and
  // trim it back and you cut the cope off with the waste.
  const cutAllowanceIssues = [];
  if (std.cutAllowance > 0) {
    // The price of it, nested both ways. One extra pack of the primary bundle
    // is cheap and it answers the only question this number really raises.
    const bare = nestAll(primary.parts, { ...std, cutAllowance: 0 });
    const withAllowance = Object.values(nested).reduce((a, r) => a + r.stats.sheetCount, 0);
    const without = Object.values(bare).reduce((a, r) => a + r.stats.sheetCount, 0);
    const sheetCost = (res) => Object.entries(res)
      .reduce((a, [m, r]) => a + r.stats.sheetCount * (materials.sheet[m]?.price || 0), 0);
    const delta = money(sheetCost(nested) - sheetCost(bare));
    cutAllowanceIssues.push({
      severity: 'info', scope: 'cut allowance',
      message: `every part is cut ${fmtIn(std.cutAllowance, 32)}" proud on all four sides, which adds ${fmtIn(2 * std.cutAllowance, 32)}" to each axis of all ${primary.parts.reduce((a, p) => a + p.qty, 0)} parts: ${without} sheets become ${withAllowance}, about $${delta.toLocaleString()} of plywood. The ${fmtIn(std.nestMargin, 32)}" factory-edge trim now comes off all four sides too, so a sheet offers ${fmtIn(std.sheetLength - 2 * std.nestMargin)}" x ${fmtIn(std.sheetWidth - 2 * std.nestMargin)}" to lay parts in rather than ${fmtIn(std.sheetLength)}" x ${fmtIn(std.sheetWidth)}"`,
      fix: 'Set standards.cutAllowance to 0 in data/kitchen.json to cut every part to finished size in one pass.',
    });

    const coped = primary.parts.filter((p) => !isSheetMaterial(p.material) && /stile|rail/i.test(p.part));
    if (coped.length) {
      cutAllowanceIssues.push({
        severity: 'warning', scope: 'cut allowance',
        message: `${coped.reduce((a, p) => a + p.qty, 0)} frame members cannot be trimmed back after machining — a coped rail end and a sticked stile edge ARE the finished faces, so the allowance has to be spent BEFORE the router table, not after it`,
        fix: `Order of operations on every frame part: crosscut to the rough length, rip to the rough width, THEN mill to the finished size on both axes, and only then cope and stick. Two consequences to hold: the board's own surfaced edge is ripped away by the ${fmtIn(std.cutAllowance, 32)}" and cannot be kept outboard on a stile, and rail LENGTH is set by the cope shoulder, so the finished length is cut once and is not recoverable.`,
      });
    }
  }

  // Places this planner is knowingly incomplete. Notes, not applied fixes —
  // nothing in the estimate or the cut lists moves because of them.
  const gaps = plannerGaps(kitchen, countertop, std, { lumber, prototype, materials, endPanels: primary.endPanels, fasteners: primary.fasteners });

  const surfaceWarnings = [
    ...countertop.warnings.map((w) => ({ severity: 'warning', scope: 'countertop', message: w })),
    // Flagged at error level because the cap is a decision you made, but
    // marked non-blocking: it is a money problem, not a buildability one.
    ...backsplash.warnings.map((w) => ({
      severity: backsplash.overBudget ? 'error' : 'warning',
      scope: 'backsplash', message: w, blocking: false,
    })),
  ];

  // Three-way comparison for the decision tracker.
  const comparison = optionKeys.map((k) => {
    const b = bundles[k];
    const base = bundles[DEFAULT_OPTION].estimate.total;
    return {
      key: k,
      label: DOOR_OPTIONS[k].label,
      pros: DOOR_OPTIONS[k].pros,
      cons: DOOR_OPTIONS[k].cons,
      total: b.estimate.total,
      deltaVsBaseline: money(b.estimate.total - base),
      byCategory: b.estimate.byCategory,
      hours: b.estimate.hours,
      edgeBandLf: b.edgeBandLf,
      sheetSummary: Object.fromEntries(
        Object.entries(b.estimate.nested).map(([m, r]) => [m, r.stats.sheetCount])
      ),
      lumberSummary: Object.fromEntries(
        Object.entries(b.estimate.lumberTally).map(([m, r]) => [m, r.purchaseBf])
      ),
      finishCompatible: k === 'all-solid-hardwood' ? ['paint', 'stain', 'clear'] : k === 'hw-frame-ply-panel' ? ['paint', 'stain (match veneer)', 'clear (match veneer)'] : ['paint'],
    };
  });

  const totals = {
    cabinets: primary.specs.length,
    base: primary.specs.filter((s) => s.cabinet.type === 'base').length,
    wall: primary.specs.filter((s) => s.cabinet.type === 'wall').length,
    tall: primary.specs.filter((s) => s.cabinet.type === 'tall').length,
    doors: primary.doorCount,
    drawers: primary.drawerCount,
    partCount: primary.parts.reduce((a, p) => a + p.qty, 0),
    frontSqFt: primary.frontSqFt,
    edgeBandLf: primary.edgeBandLf,
    sheets: Object.values(nested).reduce((a, r) => a + r.stats.sheetCount, 0),
    counterLinearFt: countertop.geometry.linearFt,
    backsplashSqFt: backsplash.netSqFt,
    grandTotal: primary.estimate.total,
    shopHours: primary.estimate.hours.total,
    elapsedDays: sequence.totalDays,
  };

  return {
    generatedFor: kitchen.project?.name || 'Kitchen remodel',
    project: kitchen.project || {},
    standards: std,
    materials,
    construction: {
      carcass: 'Frameless, full overlay',
      doorStyle: 'Shaker',
      drawerFronts: '5-piece shaker',
      slides: 'Undermount soft-close',
      support: 'Rear wall ledger + front adjustable leg levelers',
      countertop: 'Maple butcher block, pure tung oil',
      backsplash: 'Subcontracted',
    },
    totals,
    primaryOption: primaryKey,
    optionKeys,
    comparison,
    cabinets: primary.specs.map((s) => ({
      ...s.cabinet,
      box: s.box,
      fronts: frontsWithFaces(s, std),
      hardware: s.hardware,
      doorCount: s.doorCount,
      drawerCount: s.drawerCount,
      frontFinishSqFt: s.frontFinishSqFt,
      parts: s.parts,
    })),
    cutList: groupCutList(primary.parts, std),
    fillers: primary.fillers,
    endPanels: primary.endPanels,
    fasteners: primary.fasteners,
    cutListByCabinet: primary.specs.map((s) => ({ id: s.cabinet.id, label: s.cabinet.label, parts: s.parts })),
    nesting: Object.fromEntries(Object.entries(nested).map(([m, r]) => [m, { sheets: r.sheets, stats: r.stats, oversize: r.oversize, label: materials.sheet[m]?.label || m }])),
    lumber,
    hardware: primary.hardware,
    countertop,
    tungOil,
    backsplash,
    sequence,
    prototype,
    sourcing: sourcingList(primary.estimate.lines, prototype, countertop, materials),
    estimate: primary.estimate,
    shopping: shoppingList(primary.estimate),
    decisions: kitchen.decisions || [],
    quotes: kitchen.backsplashQuotes || [],
    elevations: elevations(kitchen, std, primary.specs),
      issues: linkIssues([...validation.issues, ...cabWarnings, ...surfaceWarnings, ...materialIssues, ...cutAllowanceIssues, ...gaps], kitchen, backsplash),
    issueCounts: (() => {
      const all = [...validation.issues, ...cabWarnings, ...surfaceWarnings, ...materialIssues, ...cutAllowanceIssues, ...gaps];
      const c = { error: 0, warning: 0, info: 0 };
      all.forEach((i) => c[i.severity] = (c[i.severity] || 0) + 1);
      return c;
    })(),
    clearances: validation.clearances,
    buildNotes: BUILD_NOTES,
    noteSources: NOTE_SOURCES,
  };
}
