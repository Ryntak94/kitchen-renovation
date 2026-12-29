// The prototype: one freestanding test piece, built before the kitchen is cut.
//
// It is a fixed spec, not a choice — a 30" base with a pair of doors under one
// full-width drawer, carrying its own 32" x 24" butcher block top. Between
// them those parts cover everything the kitchen will ask of you: the carcass
// scheme, the reveals, both five-piece recipes edge to edge, the undermount
// drawer maths on a box the width of a real one, and a practice run at the
// tung oil finish on 5 sq ft instead of 61.
//
// The second five-piece recipe is built as a LOOSE front and never attached.
// That comparison only ever needed two faces held up next to each other;
// making it a second working drawer is what used to cost a centre partition
// and halve both drawer boxes.
//
// It is NOT one of the kitchen cabinets, so every dollar in here is extra
// spend rather than material brought forward. What you get for it is the door
// construction settled with doors in your hand, and a real measurement of how
// long a cabinet takes you.
//
// Everything is derived from the same cut-list engine as the main plan, so a
// prototype part and its production twin are the same number.

import { STANDARDS, MATERIALS, DOOR_OPTIONS, PROTOTYPE } from './defaults.mjs';
import { cabinetSpec, fivePieceParts, frontsWithFaces, groupCutList, fastenerPlan } from './cutlist.mjs';
import { nestAll, lumberTally, isSheetMaterial, partBoardFeet, lumberWasteFactor, roughSize, roughParts } from './nest.mjs';
import { planBoards, planFromStock } from './boards.mjs';
import { planFacade } from './facade.mjs';
import { BUILD_HOURS } from './cost.mjs';
import { tungOilPlan } from './surfaces.mjs';
import { fmtIn } from './frac.mjs';

const money = (v) => Math.round(v * 100) / 100;

/**
 * Built drawer-box widths, read back off the cut list rather than re-derived.
 * A box's front and back run between its sides, so the box is that part plus
 * two side thicknesses — which is the same arithmetic drawerBoxParts did on
 * the way in, run backwards against what actually got cut. The locking rabbet
 * puts a tongue on each end of that part, so the two tongues come back off
 * first: miss them and every box reads one joint's worth too wide.
 */
function builtDrawerBoxWidths(spec, std) {
  const jd = std.drawerJointDepth ?? std.dadoDepth ?? 0.25;
  return (spec.parts || [])
    .filter((p) => p.group === 'drawer' && /front\/back$/i.test(p.part))
    .map((p) => p.length - 2 * jd + 2 * std.drawerBoxThickness)
    .filter(Number.isFinite);
}
const SHEET_SQFT = (std) => (std.sheetLength * std.sheetWidth) / 144;

/**
 * Material value of a parts list, prorating sheet goods by area.
 *
 * Uses the same board-foot and waste arithmetic as the shopping list, so a
 * surfaced material is valued on its own waste factor rather than the global
 * rough-lumber one.
 */
function materialValue(parts, materials, std) {
  let total = 0;
  for (const p of parts) {
    // ROUGH area, not finished: the allowance is material the piece really
    // eats off the sheet, so a value that priced the finished size would make
    // the prototype look cheaper than it is by exactly the trim.
    const rough = roughSize(p, std);
    const area = (rough.length * rough.width * p.qty) / 144;
    if (isSheetMaterial(p.material)) {
      const price = materials.sheet[p.material]?.price;
      if (price) total += (area / SHEET_SQFT(std)) * price;
    } else {
      const entry = materials.lumber[p.material];
      if (!entry) continue;
      total += partBoardFeet(p, entry, std) * (1 + lumberWasteFactor(p.material, materials, std)) * entry.price;
    }
  }
  return money(total);
}

/**
 * Where the prototype's butcher block top comes from.
 *
 * The counter plan reuses offcuts before buying stock, and what it has left
 * over at the end is genuinely spare — so if one of those offcuts is big
 * enough, the prototype top is free material. The catch is timing: those
 * offcuts only exist once the counter slabs are in hand, and the prototype is
 * built well before that. Both facts are reported rather than one of them.
 */
function planTop(top, std, materials, countertop) {
  const trim = 0.5;                       // one saw cut off a slab
  const sqFt = money((top.length * top.width) / 144);
  const edgeSqFt = money((2 * (top.length + top.width) * std.counterThickness) / 144);

  // Overhang arithmetic against the cabinet it sits on.
  const finishedDepth = std.baseBoxDepth + std.doorThickness;
  const overhang = {
    sides: money((top.length - PROTOTYPE.cabinet.width) / 2),
    front: money(top.width - finishedDepth),
    kitchenStandard: std.counterOverhang,
    cabinetWidth: PROTOTYPE.cabinet.width,
    finishedDepth: money(finishedDepth),
  };

  const stock = Object.entries(materials.counter)
    .map(([key, v]) => ({ key, ...v }))
    .filter((s) => s.length >= top.length + trim && s.width >= top.width)
    .sort((a, b) => a.price - b.price || a.length - b.length || a.width - b.width);
  const slab = stock[0] || null;
  const value = slab
    ? money(((top.length * top.width) / (slab.length * slab.width)) * slab.price)
    : null;

  // A spare offcut the counter plan already leaves over.
  const offcut = (countertop?.offcuts || [])
    .filter((o) => o.length >= top.length + trim && o.width >= top.width)
    .sort((a, b) => a.length - b.length)[0] || null;

  const oil = tungOilPlan({ geometry: { netTopSqFt: sqFt, edgeSqFt } }, std, materials.finish);

  const warnings = [];
  if (slab && top.width < slab.width) {
    warnings.push(`the top is ${fmtIn(top.width)}" deep and the narrowest stock is ${fmtIn(slab.width)}" wide, so there is a ${fmtIn(slab.width - top.width)}" rip down the length of it`);
  }
  if (Math.abs(overhang.front - std.counterOverhang) > 1 / 32) {
    warnings.push(overhang.front <= 0
      ? `at ${fmtIn(top.width)}" deep the top finishes flush with the door faces — no front overhang at all, where the kitchen counters get ${fmtIn(std.counterOverhang)}". ${fmtIn(finishedDepth + std.counterOverhang)}" deep would match the kitchen and need no rip`
      : `the front overhang works out at ${fmtIn(overhang.front)}" against the kitchen's ${fmtIn(std.counterOverhang)}"`);
  }

  return {
    ...top,
    thickness: std.counterThickness,
    sqFt,
    edgeSqFt,
    overhang,
    slab: slab ? { key: slab.key, label: slab.label, price: slab.price, length: slab.length, width: slab.width } : null,
    value,
    leftover: slab ? money(slab.length - top.length - trim) : null,
    offcut: offcut ? { fromSlab: offcut.fromSlab, length: offcut.length, width: offcut.width, leftAfter: money(offcut.length - top.length - trim) } : null,
    oil: {
      coats: oil.coats,
      bothFacesArea: oil.bothFacesArea,
      topOnlyArea: oil.topOnlyArea,
      mixQuarts: oil.mixQuarts,
      quartsOilNeeded: oil.quartsOilNeeded,
      quartsSolventNeeded: oil.quartsSolventNeeded,
      activeDays: oil.activeDays,
      fullCureDays: oil.fullCureDays,
      schedule: oil.schedule,
    },
    warnings,
  };
}

/**
 * The numbers to take off the finished prototype with a tape and a square.
 *
 * Every target is computed from the same standards the cut list used, so a
 * disagreement here means either the saw or the plan is wrong — and finding
 * out which on one cabinet is the entire point of building it.
 */
function buildChecks(cab, spec, top, std, spares = []) {
  const box = spec.box;
  const t = std.caseThickness;
  const r32 = (v) => Math.round(v * 32) / 32;
  const interiorW = box.width - 2 * t;
  const sideDepth = box.depth;
  const interiorD = box.depth - std.backThickness;
  const checks = [];
  // Ids are slugged off the item so a tick survives a rebuild that adds or
  // reorders a check.
  const add = (c) => checks.push({
    id: c.item.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    tol: 1 / 32, ...c,
  });

  // ---- the box ---------------------------------------------------------
  add({ group: 'Carcass', item: 'Box width, front edge', target: box.width,
        why: 'Every front size on this cabinet is derived from this one number.' });
  add({ group: 'Carcass', item: 'Box height', target: box.height,
        why: 'Sets the counter height once the kick and the block are added.' });
  add({ group: 'Carcass', item: 'Interior width between the sides', target: interiorW,
        why: `Box width less two sheets of ${fmtIn(t)}" ply. The drawer box comes off this, not off the box width.` });
  add({ group: 'Carcass', item: 'Side panel: depth front to back', target: sideDepth,
        why: `Full box depth. The ${fmtIn(std.backThickness)}" back drops into a rabbet in this part's rear edge and finishes flush with it, so nothing is cut short to make room — the back's front face lands at ${fmtIn(interiorD)}" and everything between the sides stops there.` });
  add({ group: 'Carcass', item: 'Diagonal, corner to corner across the open face',
        target: Math.sqrt(box.width ** 2 + box.height ** 2), tol: 1 / 16,
        why: 'Measure both diagonals. Equal means square. A racked box shows up later as reveals that will not come even no matter how you adjust the hinges.' });
  add({ group: 'Carcass', item: 'Finished depth, door closed', target: box.depth + std.doorThickness,
        why: `Box ${fmtIn(box.depth)}" + ${fmtIn(std.doorThickness)}" door. This is what the top overhang is measured from.` });
  add({ group: 'Carcass', item: 'Vertical stackup, on the levelers',
        targetText: `${fmtIn(std.toeKickHeight)}" + ${fmtIn(box.height)}" + ${fmtIn(std.counterThickness)}" = ${fmtIn(std.counterHeight)}"`,
        why: 'Kick height + box + block. Set the levelers so this lands on your finished counter height with the top on, and the kitchen follows the same stackup.' });

  // ---- the fronts ------------------------------------------------------
  for (const f of spec.fronts) {
    add({ group: 'Fronts', item: `${f.label}: finished width${f.count > 1 ? ' (each of the pair)' : ''}`, target: f.width,
          why: 'Finished size. Nothing gets added to it.' });
    add({ group: 'Fronts', item: `${f.label}: finished height`, target: f.height });
    if (f.build === 'slab') {
      // A flat front has no frame to check, and four things a frame never has
      // to answer for: it is one board, so it can cup; it is the full
      // thickness of the door beside it, so a step shows in raking light; and
      // its edges are the show edges, with nothing applied over them.
      const slabSolid = (std.flatPanelStock ?? 'hardwood') === 'hardwood';
      add({ group: 'Fronts', item: `${f.label}: thickness, against the door beside it`, target: std.doorThickness, tol: 1 / 32,
            why: `A flat front and a five-piece door hang in the same plane on the same box. ${fmtIn(std.doorThickness)}" is what the doors come out at, so a front milled to 11/16" is a step you will see every time the light rakes across the face — and there is no frame edge here to hide it at.` });
      add({ group: 'Fronts', item: `${f.label}: face flat across its height, no cup`, targetText: 'straightedge touches end to end',
            tol: null,
            why: slabSolid
              ? `The one thing a single board can do that a frame cannot. Check it the day you mill it and again before it goes on the box — ${fmtIn(f.height)}" of solid maple that cups after milling takes the whole face with it, where a five-piece front would have pinned the panel in a groove and stayed flat. If it has moved, it has not finished moving; sticker it and wait.`
              : `Ply will not cup, so this is a check on your own milling and clamping rather than on the material.` });
      add({ group: 'Fronts', item: `${f.label}: edges`,
            targetText: slabSolid ? 'solid, eased, no banding' : 'banded all four edges', tol: null,
            why: slabSolid
              ? `All four edges are solid maple and all four are show edges — no banding anywhere on this front, which is the whole reason it is not plywood. Ease the arris so paint does not sit thin on a sharp corner and chip off the edge you pull.`
              : `All four edges are exposed ply and all four get banded. This is the detail the solid version exists to avoid; fill and sand the seams before primer.` });
      add({ group: 'Fronts', item: `${f.label}: face finish, under a low light`, targetText: 'no mill marks, no scratches',
            tol: null,
            why: `${fmtIn(f.width)}" of unbroken surface under gloss paint. A five-piece front breaks its face into narrow members and a recessed panel and a mill mark dies at the next shoulder; this one has no shoulders. Sand it finer than the door frames and check it with a light held low across the face before it goes to the spray room.` });
    } else if (f.geometry) {
      add({ group: 'Fronts', item: `${f.label}: rails and stiles, finished width`, target: f.geometry.stileW, tol: 1 / 64,
            why: `All four members of this front, ripped to one width. ${fmtIn(f.geometry.stileW)}" is what makes this front the ${f.geometry.stileW === std.doorStileWidth ? 'door' : 'drawer-front'} recipe. Rip every strip for it at one fence setting — a stile 1/32" off is a reveal that will not come even.` });
      add({ group: 'Fronts', item: `${f.label}: visible panel, inside the frame`,
            targetText: `${fmtIn(f.geometry.openW)}" × ${fmtIn(f.geometry.openH)}"`, tol: 1 / 32,
            why: `What you actually see — the panel less the ${fmtIn(std.grooveDepth)}" that is buried in the groove at each edge. This is the number the eye judges a five-piece front by, not the cut size below.` });
      add({ group: 'Fronts', item: `${f.label}: panel`, targetText: `${fmtIn(f.geometry.panelW)}" × ${fmtIn(f.geometry.panelH)}"`,
            why: f.geometry.groove
              ? `One size for both doors: ${fmtIn(std.grooveDepth)}" of groove either side less the ${fmtIn(std.panelGap, 32)}" float gap. Measured over the TONGUE, not over the thick part. Dry-assemble before glue and confirm the frame closes with no gap at the shoulders.`
              : 'Cut to the groove depth less the float gap. Dry-assemble before glue and confirm the frame closes with no gap at the shoulders.' });
    }
    // The two doors of the pair, built in different panel stock. Everything
    // about them is the same except the one number anyone can see: how deep
    // the panel sits below the face.
    for (const [i, v] of (f.variants || []).entries()) {
      // Only a pair has a left and a right; anything else is named for what
      // it is, or two fronts end up sharing a check id.
      const side = f.count === 2 ? `${i === 0 ? 'left' : 'right'} door` : f.label.toLowerCase();
      add({ group: 'Panels and backs', item: `${side} (${v.short}): panel thickness`, target: v.thickness, tol: 1 / 32,
            why: v.rabbetDepth > 0
              ? `Caliper the sheet BEFORE you set the rabbet. The tongue has to come out ${fmtIn(v.tongue)}" to fit the groove, and the rabbet is what is left over — so the rabbet is cut to the sheet you have, not to this number.`
              : 'It is its own tongue, so this one has to fit the groove as it comes. Caliper it: nominal 1/4" ply is often 7/32" and will rattle.' });
      if (v.rabbetDepth > 0) {
        add({ group: 'Panels and backs', item: `${side} (${v.short}): tongue thickness after the back rabbet`, target: v.tongue, tol: 1 / 64,
              why: `This is the number that matters, not the rabbet depth. Rabbet the BACK face only — cut the front by mistake and the panel comes out flush at the front and hollow at the back, which is the door upside down.` });
        add({ group: 'Panels and backs', item: `${side} (${v.short}): tongue flush with the FRONT face of the panel`,
              targetText: 'one plane, no step', tol: null,
              why: 'Straightedge across the front of the panel, over the tongue. Any step here is the amount the back will miss flush by.' });
        add({ group: 'Panels and backs', item: `${side} (${v.short}): back of panel flush with back of frame`,
              targetText: 'one plane, no step', tol: null,
              why: `Straightedge across the back of the assembled door, corner to corner. ${fmtIn(v.frontRecess)}" of groove wall in front + ${fmtIn(v.thickness)}" of panel = ${fmtIn(std.doorThickness)}", the frame thickness exactly. This is the door she asked to see.` });
      } else {
        add({ group: 'Panels and backs', item: `${side} (${v.short}): panel below the BACK of the frame`, target: v.backRecess, tol: 1 / 32,
              why: `The conventional shaker back — a ${fmtIn(v.backRecess)}"-deep tray inside the frame. Nothing is wrong with it. It is the thing the other door is being compared against.` });
      }
      add({ group: 'Panels and backs', item: `${side} (${v.short}): panel below the FRONT face`, target: v.frontRecess, tol: 1 / 32,
            why: `The groove sets this, not the panel — ${fmtIn(v.frontRecess)}" on every front on the piece. If any two measure differently, the cutter moved and the door comparison is spoilt.` });
      // On a drawer front a flat back is structural, not cosmetic: it is the
      // face the drawer box bolts to and the backing the pull pulls against.
      if (f.kind === 'drawer' && v.flushBack) {
        add({ group: 'Panels and backs', item: `${side}: drawer box front bears on the whole back, no gap`,
              targetText: 'full contact across the box front', tol: null,
              why: `The box front is ${fmtIn(f.drawerBox?.height || 0)}" tall against a ${fmtIn(f.height)}" front with only ${fmtIn(f.geometry.topRailW)}" rails. Hollow-backed, most of that face would be over a ${fmtIn(v.frontRecess)}" void. Hold it on and check for light before you drill.` });
        add({ group: 'Panels and backs', item: `${side}: pull bolts through solid material`,
              targetText: `${fmtIn(std.doorThickness)}" front + ${fmtIn(std.drawerBoxThickness)}" box front, no void`, tol: null,
              why: 'The pull lands in the middle of the panel. Through a flat back it is clamping two solid layers; through a hollow one it is crushing a floating 1/4" panel across an air gap.' });
      }
    }
    if (f.count === 2) {
      add({ group: 'Reveals', item: `${f.label}: gap between the pair`, target: std.revealCenter, tol: 1 / 64,
            why: 'Even top to bottom is what reads as a bought kitchen. Uneven means the box is out of square or a hinge needs adjusting.' });
    }
  }
  // The second comparison on the piece: the fitted drawer front against each
  // loose one. Same height, same panel, same cutter setting, different rip
  // width on the frame members. Only one of them is attached to anything.
  const drawerFronts = spec.fronts.filter((f) => f.kind === 'drawer');
  const fittedDrawer = drawerFronts[0];
  if (fittedDrawer && spares.length) {
    add({ group: 'Rails and stiles', item: 'Every drawer front on the piece is the same size',
          targetText: `${fmtIn(fittedDrawer.width)}" × ${fmtIn(fittedDrawer.height)}", fitted and loose alike`, tol: 1 / 32,
          why: 'Equal on purpose. If they differ in size the comparison is not about rail width any more, it is about size, and you will pick one for the wrong reason.' });
    add({ group: 'Rails and stiles', item: `Panel showing on the FITTED front (${fmtIn(fittedDrawer.geometry.stileW)}" frame)`,
          target: fittedDrawer.geometry.openH, tol: 1 / 32,
          why: `${fmtIn(fittedDrawer.height)}" front less two ${fmtIn(fittedDrawer.geometry.stileW)}" rails. This is the kitchen's own drawer recipe, which is why it is the one on the box.` });
    for (const sp of spares) {
      add({ group: 'Rails and stiles', item: `Panel showing on the LOOSE front (${fmtIn(sp.frameWidth)}" frame)`,
            target: sp.geometry.openH, tol: 1 / 32,
            why: `${fmtIn(sp.front.height)}" front less two ${fmtIn(sp.frameWidth)}" rails — ${fmtIn(Math.abs(fittedDrawer.geometry.openH - sp.geometry.openH))}" ${sp.geometry.openH < fittedDrawer.geometry.openH ? 'less' : 'more'} panel than the fitted one, for the same front. That difference is the whole decision. ${sp.geometry.openH <= fittedDrawer.geometry.openH ? `At ${fmtIn(sp.geometry.openH)}" this is as thin as the plan's own rule says a panel should ever get.` : ''}`.trim() });
    }
    add({ group: 'Rails and stiles', item: 'Hold the loose front against the fitted one and pick',
          targetText: 'pick one', tol: null,
          why: `Whichever you pick goes on all the kitchen's drawer fronts. The wide frame matches the doors member for member; the narrow one keeps a short front from reading as all frame. Nothing about this is measurable — but it has to be judged edge to edge and at the same height, not one and then the other.` });
  }

  const doorFront = spec.fronts.find((f) => f.kind === 'door' && f.variants?.length === 2);
  if (doorFront) {
    const [a, b] = doorFront.variants;
    add({ group: 'Panels and backs', item: 'From the front, the two doors are the same door',
          targetText: `${fmtIn(a.frontRecess)}" recess on both`, tol: null,
          why: 'Stand them side by side face-on and confirm you cannot tell them apart. That is the result, not a problem with the test: in a grooved frame the panel thickness does not reach the front. Everything this pair decides is on the back.' });
    add({ group: 'Panels and backs', item: 'From the back, they differ by exactly the panel',
          targetText: `flush on the ${a.short}, ${fmtIn(b.backRecess)}" hollow on the ${b.short}`, tol: null,
          why: 'Turn both over. This is the whole comparison, and it is also what a hand feels on a cabinet door every day.' });
  }
  add({ group: 'Reveals', item: 'Reveal at each outer edge of the face', target: std.revealOuter / 2, tol: 1 / 64,
        why: `${fmtIn(std.revealOuter, 32)}" total across the face, so half of it per side.` });
  add({ group: 'Reveals', item: 'Reveal above the top front', target: std.revealTop, tol: 1 / 64 });
  add({ group: 'Reveals', item: 'Reveal below the bottom front', target: std.revealBottom, tol: 1 / 64 });
  // Fronts sharing a row share a height, so the vertical stackup counts ROWS.
  // Adding up all the fronts would count a side-by-side pair twice and the
  // check would fail on a face that is perfectly correct.
  const rows = spec.fronts.filter((f) => !f.rowContinues);
  if (rows.length > 1) {
    add({ group: 'Reveals', item: 'Gap between stacked fronts', target: std.revealBetweenFronts, tol: 1 / 64,
          why: 'Measure every gap in the stack, not just one.' });
    const sum = rows.reduce((a, f) => a + f.height, 0) + (rows.length - 1) * std.revealBetweenFronts
      + std.revealTop + std.revealBottom;
    add({ group: 'Reveals', item: 'The whole face closes out',
          targetText: `${rows.map((f) => `${fmtIn(f.height)}"`).join(' + ')} + ${rows.length - 1} × ${fmtIn(std.revealBetweenFronts, 32)}" + ${fmtIn(std.revealTop, 32)}" + ${fmtIn(std.revealBottom, 32)}" = ${fmtIn(sum)}"`,
          why: `Has to equal the ${fmtIn(box.height)}" box height. If it does not, the error is in the plan, not in your cutting.` });
  }
  // Side by side, the gap between the two drawers is the same reveal the pair
  // of doors gets, and it wants to line up with it down the whole face.
  const acrossRow = spec.fronts.find((f) => (f.bays || 1) > 1);
  if (acrossRow) {
    add({ group: 'Reveals', item: 'Gap between the two drawer fronts', target: std.revealCenter, tol: 1 / 64,
          why: `Same ${fmtIn(std.revealCenter, 32)}" as between the doors below, and it has to fall in the same place. Both drawer fronts and both doors are ${fmtIn(acrossRow.width)}" wide, so the piece reads as a 2 × 2 grid — one vertical line straight down the middle of the face. A drawer gap that does not line up with the door gap is the first thing the eye catches.` });
  }

  // ---- the drawer ------------------------------------------------------
  const drawers = spec.fronts.filter((x) => x.kind === 'drawer');
  for (const f of drawers) {
    const exact = f.drawerBox.widthExact;
    // Two drawers means two of every check below, so each one is named for its
    // own drawer — otherwise the ids collide and one tick marks both.
    const d = drawers.length > 1 ? f.label.replace(/ front$/, '') : 'Drawer';
    add({ group: 'Drawer', item: `${d} box: outside width`, target: f.drawerBox.width, tol: 1 / 64,
          exactValue: exact,
          why: `Interior ${fmtIn(interiorW)}" less ${std.slideClearanceMm} mm is ${exact.toFixed(4)}" exactly. The cut list gives ${fmtIn(f.drawerBox.width)}" — the next 1/16 DOWN, ${(exact - f.drawerBox.width).toFixed(3)}" narrow, because the deduction is a clearance and not a target. Never cut this one over: a box a hair wide will not drop onto the slides, a box a hair narrow still works.` });
    add({ group: 'Drawer', item: `${d} box: depth front to back`, target: f.drawerBox.depth, tol: 0,
          why: 'Equal to the nominal slide length exactly — not approximately. The locking devices at the back will not engage if this is short, and the front will not sit flush if it is long.' });
    add({ group: 'Drawer', item: `${d} box: height`, target: f.drawerBox.height,
          why: `Front height ${fmtIn(f.height)}" less ${fmtIn(std.drawerBoxHeightDeduction)}".` });
    // The locking rabbet. Three numbers, and the prototype is where the first
    // two get calibrated off the real sheet rather than off 1/2".
    const jt = std.drawerJointTongue ?? std.drawerBoxThickness / 2;
    const jd = std.drawerJointDepth ?? std.dadoDepth ?? 0.25;
    const lipW = std.drawerBoxThickness - jt;
    add({ group: 'Drawer', item: `${d} corners: tongue thickness`, target: jt, tol: 1 / 64,
          why: `Locking rabbet, all four corners. The dado is cut at ${fmtIn(jt)}" by the cutter and the tongue is rabbeted DOWN until it drops in, so this is the number the cutter sets and the rabbet chases — the same way the cabinet bottoms are fitted. Test it in an offcut of the real ${fmtIn(std.drawerBoxThickness)}" sheet before you touch a box part.` });
    add({ group: 'Drawer', item: `${d} corners: lip over the rabbet`, target: lipW, tol: 1 / 32,
          why: `What is left of the side outboard of the dado, and the part that does the locking — pull the front and the tongue bears on this. Set the dado's far shoulder one CALIPERED sheet thickness back from the side's end, not ${fmtIn(std.drawerBoxThickness)}": a 15/32" sheet with the fence set at ${fmtIn(std.drawerBoxThickness)}" leaves the front standing 1/32" proud of the side.` });
    add({ group: 'Drawer', item: `${d} corners: front face flush with the sides' ends`, targetText: 'one plane, no step',
          tol: null, why: `The lip covers the front's rabbet and finishes level with the front's outer face. A step here is the fence setting above, and it is the face the drawer front lands on — a proud side holds the drawer front off the box over its whole width.` });
    add({ group: 'Drawer', item: `${d} corners: rabbet is on the OUTER face`, targetText: 'tongue at the inner face',
          tol: null, why: `Rabbet the front's inner face by mistake and the tongue ends up outboard: the box assembles with the lip pointing into the drawer, the joint no longer resists a pull on the front, and the ${fmtIn(jd)}" of tongue is in the wrong plane to fix. Mark the show face of all four parts before the rabbet setup goes on the saw.` });
    const bt = std.drawerBottomThickness;
    const tongue = Math.min(std.drawerBottomTongue ?? bt, bt);
    add({ group: 'Drawer', item: `${d} bottom: panel thickness`, target: bt, tol: 1 / 32,
          why: `${fmtIn(bt)}" ply, not ${fmtIn(tongue)}". The widest drawer box in the kitchen is 31 1/4" and a thin bottom flexes under pots.` });
    if (tongue < bt) {
      add({ group: 'Drawer', item: `${d} bottom: tongue thickness`, target: tongue, tol: 1 / 64,
            why: `Rabbeted all round on the TOP face. The groove is unchanged from a ${fmtIn(tongue)}" bottom, so the setup is the same — only the panel is thicker.` });
      add({ group: 'Drawer', item: `${d} bottom: underside flush with the groove shoulder`, targetText: 'one plane, no step',
            tol: null, why: 'Undermount hardware is referenced off the underside of the bottom. Rabbet the top face; rabbet the underside by mistake and the panel hangs 1/4" down into the slide.' });
    }
    add({ group: 'Drawer', item: `${d} front flush with the box face when shut`, targetText: 'flush, no step',
          tol: null, why: 'Position the front with double-sided tape and check the line before you put a screw through anything.' });
    add({ group: 'Drawer', item: `${d}: soft-close pulls it fully home from 2" open`, targetText: 'closes and latches',
          tol: null, why: 'If it does not, the slide is not seated square or the box is a hair wide.' });
  }

  if (acrossRow) {
    const bays = acrossRow.bays;
    const bayW = r32((interiorW - (bays - 1) * t) / bays);
    add({ group: 'Drawer', item: 'Centre partition: plumb, and square to the box front',
          targetText: 'plumb both ways, square to the front edge', tol: null,
          why: 'This is the one part on the piece that nothing else holds in place for you. The inner slide of each drawer lands on it, so out of plumb means one drawer runs downhill and the other runs uphill. Clamp a square to it and check before the screws go in, then check again after.' });
    add({ group: 'Drawer', item: 'Bay width, each side of the partition', target: bayW, tol: 1 / 32,
          why: `Interior ${fmtIn(interiorW)}" less the ${fmtIn(t)}" partition, split ${bays} ways. Measure BOTH bays — if they differ, the partition is off centre and one drawer box is already the wrong width. This number is what the ${std.slideClearanceMm} mm deduction comes off, not the cabinet interior.` });
    add({ group: 'Drawer', item: 'Partition front edge flush with the box front edge',
          targetText: 'flush, no proud, no shy', tol: 1 / 64,
          why: 'The drawer fronts and the doors all sit against this plane. Proud of it and the fronts stand off; shy of it and the slide sits back from where the front expects it.' });
  }
  if (drawers.length > 1 && !acrossRow && std.drawerMountMethod === 'cleats') {
    add({ group: 'Drawer', item: 'Slide cleats for the upper drawer: level, and level with each other',
          targetText: 'dead level, both sides, flush with the front edge', tol: null,
          why: 'The lower drawer rides on the box bottom; every drawer above it rides on a pair of cleats you have to put there square. Out of level by a 1/16" and the front above it sits crooked against the one below, which is the gap everybody looks at. Set them off the box bottom with a story stick, not a tape.' });
  }

  // ---- the top ---------------------------------------------------------
  add({ group: 'Butcher block top', item: 'Top: length', target: top.length,
        why: `${fmtIn(top.overhang.cabinetWidth)}" box + ${fmtIn(top.overhang.sides)}" either side = ${fmtIn(top.length)}".` });
  add({ group: 'Butcher block top', item: 'Top: depth', target: top.width,
        why: top.overhang.front <= 0
          ? `Flush with the ${fmtIn(top.overhang.finishedDepth)}" finished front of the cabinet — no overhang.`
          : `${fmtIn(top.overhang.front)}" past the ${fmtIn(top.overhang.finishedDepth)}" finished front.` });
  add({ group: 'Butcher block top', item: 'Top: thickness', target: top.thickness, tol: 1 / 16,
        why: 'Buy it at this thickness. It is part of the stackup and sanding will not change it.' });
  add({ group: 'Butcher block top', item: 'Overhang equal on both sides', target: top.overhang.sides, tol: 1 / 32,
        why: 'Measure both. Unequal means the top is not centred, which is the first thing anyone notices.' });
  add({ group: 'Butcher block top', item: 'Top sits flat on the box with no rock', targetText: 'no gap, no rock',
        tol: null, why: 'If it rocks, the box is not flat across the top — fix that before the kitchen boxes get built the same way.' });

  return checks;
}

/** Ordered build steps, from breaking down sheets to recording the decision. */
function buildSteps(cab, spec, samples, top, std, primaryOption, lumber = {}, boardPlans = {}, facade = null, spares = [], counts = {}) {
  const allPartCount = counts.partCount || 0;
  const kitchenPartCount = counts.kitchenPartCount || 0;
  const doorFront = spec.fronts.find((f) => f.kind === 'door');
  const doorWidth = doorFront?.width;
  const variants = doorFront?.variants || [];
  // A loose front is built on exactly the same setups as the fitted ones — it
  // is ripped, coped, sticked and rabbeted in the same passes. So every step
  // that counts fronts has to count it, or the rip list comes up one short at
  // the saw. The only thing it never gets is hung.
  const looseFronts = spares.map((sp) => ({
    kind: sp.front.kind, count: 1, loose: true,
    label: 'loose drawer front',
    width: sp.front.width, height: sp.front.height,
    geometry: { ...sp.geometry }, variants: sp.variants || [],
  }));
  const stepFronts = [...spec.fronts, ...looseFronts];
  // A flat front shares none of the frame steps — no rip width, no cope, no
  // groove, no panel, no glue-up. Split them out once here rather than
  // guarding every step below, and give them their own.
  const framedFronts = stepFronts.filter((f) => f.build !== 'slab');
  const slabStepFronts = stepFronts.filter((f) => f.build === 'slab');
  const slabStock = std.flatPanelStock ?? 'hardwood';
  // The partition went on 2026-12-23 with the move to one full-width drawer.
  // Read it off the parts rather than off the front spec, so a step about a
  // panel only exists when the panel does.
  const hasPartition = (spec.parts || []).some((p) => /partition/i.test(p.part));
  const steps = [
    // Settled 2026-12-23: the 3/4" is B-2, and a box side and an end panel want
    // opposite faces showing. On this piece one part is both, so the rule has
    // to be stated here rather than inherited — and the tie-break is which face
    // can still be fixed. Paint fixes the outside; nothing fixes a raw interior.
    `Mark the B face on the ${fmtIn(std.caseThickness)}" sheet before you break it down, and mark which way it points on each part. The sheet is B-2, and on this piece the box side IS the finished end — there is no panel going over it. The B face still goes INWARD, the same way as every box side in the kitchen: the interior is raw and stays raw, so a patch in there is permanent, while the outside gets filled and sprayed. Which means the two faces the room sees on this piece are the 2 face, and the kitchen's end panels will be a grade better`,
    `Trim the factory edge off all four sides of every sheet first, ${fmtIn(std.nestMargin, 32)}" a side — ${fmtIn(std.sheetLength - 2 * std.nestMargin)}" x ${fmtIn(std.sheetWidth - 2 * std.nestMargin)}" left to lay parts in. The layouts below are drawn inside that rectangle and every coordinate on them is measured off the near trimmed corner`,
    ...(std.cutAllowance > 0
      ? [`Break the carcass parts for the ${fmtIn(cab.width)}" box out at the ROUGH sizes on the layouts below — ${fmtIn(std.cutAllowance, 32)}" proud on all four sides. Circular saw and a straightedge is all this pass needs, which is the point of it`,
         `Then bring every part to the FINISHED size on the cut list, on the table saw against a fence, and tick each one off as it is done. A rough part and a finished part look identical in a stack and only one of them fits a dado. Time this pass — it is ${Math.round(allPartCount * (BUILD_HOURS.trimPerPart ?? 0) * 10) / 10} hours here and the kitchen has to do it to ${kitchenPartCount} parts`,
         `Label every part as it comes off the saw, with the face mark still on it`]
      : [`Cut the carcass parts for the ${fmtIn(cab.width)}" box from the sheet layouts below — label every part as it comes off the saw`]),
    `Caliper the box ply and set the dado to THAT, not to ${fmtIn(std.caseThickness)}". Nominal 3/4" ply runs 23/32" more often than not, and the dado carrying the bottom is the one joint you cannot shim. Cut a test dado in an offcut and fit the actual bottom in it before a single side is touched`,
    `Set the cutter to ${fmtIn(std.dadoDepth)}" and leave it there — every housing in this box is that depth, and so is every housing in the kitchen`,
    `Rabbet the rear edge of both sides ${fmtIn(std.backThickness)}" wide, full height, for the back. A through cut with one fence setting and no stops: do these first, they are the easiest cutting on the piece`,
    `Dado the inner face of both sides for the bottom. Its LOWER CHEEK goes ${fmtIn(std.bottomRise)}" up from the bottom edge — that shoulder is what the bottom bears on, and a dado flush with the edge would be a notch the bottom could only be glued into. Stop it ${fmtIn(std.dadoSetback)}" short of the FRONT edge: a through dado leaves a notch under the banding on an edge you will be looking at`,
    `Cut that one dado ${fmtIn(std.caseThickness - std.bottomRise)}" wide — to the TONGUE, not to the sheet. It is the only housing on the piece you do not caliper, because the bottom is rabbeted to fit it rather than the other way round`,
    `Rabbet the UNDERSIDE of both ends of the bottom, ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.bottomRise)}", leaving the tongue at the TOP. Creep up on it until the tongue drops into the dado. Rabbet the wrong face and the panel finishes ${fmtIn(std.bottomRise)}" PROUD of the sides instead of flush — and flush is the whole point: the panel's underside, both side edges and the back's bottom edge all land in one plane, so the ${fmtIn(std.toeKickHeight)}" kick skin meets the panel instead of stopping ${fmtIn(std.bottomRise)}" below it and leaving a slot`,
    `Notch the top edge of both sides for the two stretchers, ${fmtIn(std.caseThickness)}" down: ${fmtIn(std.stretcherWidth)}" at the front edge, and ${fmtIn(std.stretcherWidth + std.backThickness)}" at the rear where the notch runs on into the back's rabbet. Open at the top, so the stretchers drop in`,
    `Dado both sides for the hanging rail at the top rear, ${fmtIn(std.nailerWidth)}" long, bounded at the rear by the back's rabbet and open at the TOP into the rear stretcher's notch. Same cutter height again. The rail stands on edge against the front face of the back with the rear stretcher capping it, and its job here is the back's top glue line — a ${fmtIn(std.nailerWidth)}" face-to-face joint instead of a ${fmtIn(std.caseThickness)}" edge one. This piece hangs on nothing, so the rail is here to be cut, not to carry anything`,
    'This is the reason the piece works at all. It stands free with both ends on show and no panel over either of them, so it is the one box in the project that cannot hide a screw head — and with the bottom, both stretchers and the back all housed, there is nothing in either side face to hide',
    ...(hasPartition
      ? [`Dado the box bottom for the centre partition on the same setting, stopped ${fmtIn(std.dadoSetback)}" short of its front edge too. This dado is what makes the partition plumb and parallel; it is not a convenience`]
      : []),
    `Notch ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.dadoSetback)}" off both front corners of the bottom${hasPartition ? ', and off the bottom front corner of the partition,' : ''} to clear the stopped ends. Neither stretcher takes a corner notch, nor does the hanging rail — the stretchers' housings are open at the top and the rail never reaches the front. Mark front and rear stretcher anyway: same cut size, different notch in the side`,
    'Edge-band the front edges and both end panels before assembly; nothing flanks this piece, so both ends are finished ends',
    'Dry-assemble FLAT, dry, and in one motion. Lay one side on the bench inner face UP and drop all five parts straight down into their housings — hanging rail first, then the rear stretcher down on top of it, then the bottom, the front stretcher and the back. Every housing in this box is open perpendicular to that face, so nothing slides into a slot and nothing has to be sprung apart. Lower the second side onto all five at once, check both diagonals off the back, take it apart. A diagonal out at this stage is the dado, not the clamping',
    'Glue up the same way, one side at a time. Glue side one\'s housings, re-seat all five parts, and brad each one through the side face into the part\'s edge — that is what holds them upright and square while the glue cures, and it is why no clamp has to reach across the box. Then glue the second side\'s housings and lower it on, and brad that. Check the diagonals off the back while the glue can still be racked',
    'Brad the show faces without worrying: the ply is raw, these two ends get finished with the fronts, and a filled 0.047" hole disappears under paint. Fill them before the first coat, not after. This is the same brad line every kitchen box gets, which is the point of doing it here first — in the kitchen the holes are hidden by an applied panel, a filler, the next box or the wall, so nobody there will ever see whether you got good at it',
    'Glue every housing on both cheeks and mean it. The ply is raw on both sides of every joint, so this is a real glue line, not the half-dead one the plan assumed back when the box sheet was going to be prefinished. The housings still do the locating and the bearing — that has not changed and it is the half you can inspect',
    facade
      ? `Fit all ${std.levelersPerCabinetFront + (PROTOTYPE.extraRearLevelers || 0)} levelers anyway — ${std.levelersPerCabinetFront} at the front, ${PROTOTYPE.extraRearLevelers || 0} at the rear. The rear pair is what lets the piece stand free in the shop once the facade has told you what it has to tell you; on the wall they wind clear and the ledger carries the back, which is what the kitchen does`
      : `Fit ${std.levelersPerCabinetFront + (PROTOTYPE.extraRearLevelers || 0)} levelers — the kitchen carries the rear on a wall ledger, this piece has nothing behind it`,
  ];
  const drawerFronts = spec.fronts.filter((f) => f.kind === 'drawer');
  const across = drawerFronts.find((f) => (f.bays || 1) > 1);
  const drawerRows = drawerFronts.filter((f) => !f.rowContinues).length;
  if (across) {
    // Goes in with the carcass, not after it: the box is not square until it
    // is in, and it is far easier to get plumb with the box still open.
    // Anchored to the dry-fit rather than to a fixed index: the carcass steps
    // ahead of it change whenever the joinery does, and a hard index silently
    // drops the partition into the middle of the dado sequence when they do.
    const atGlueUp = steps.findIndex((x) => x.includes('Glue up the same way'));
    const after = atGlueUp >= 0 ? atGlueUp + 1 : steps.length;
    steps.splice(after, 0,
      `Fit the centre partition during stage one, while side two is still off and you can reach everything — stand it in its dado in the bottom and screw it up into both stretchers from above, where the counter will cover the heads. It is the only fastener anywhere in this carcass, and whether it stays a screw is still open. The dado has already decided plumb and parallel; what you are checking is that its front edge is dead flush with the sides. ${across.bays} drawers side by side means the inner slide of each one lands on this panel, so everything about how they run was decided when you cut that dado`,
      'Measure both bays before you cut a drawer box. They should be identical; whatever they actually are is what the box widths come off');
  }
  if (drawerRows > 1 && std.drawerMountMethod === 'cleats') {
    steps.push(`Fit ${2 * (drawerRows - 1) * (across?.bays || 1)} slide cleats — the bottom row rides on the box bottom, every row above it rides on a pair you set yourself. Level, flush with the front edge, and the same height on both sides`);
  }
  steps.push(`Build ${drawerFronts.length === 1 ? 'the drawer box' : `both ${drawerFronts.length === 2 ? '' : drawerFronts.length + ' '}drawer boxes`} to the undermount formula${across ? ` — off the BAY width, not the cabinet interior; the ${fmtIn(std.caseThickness)}" partition comes out before the ${std.slideClearanceMm} mm does` : ''} — and dry-fit ${drawerFronts.length === 1 ? 'it' : 'them'} before any front goes on`);
  steps.push(`Cut the locking rabbets on OFFCUTS of the real ${fmtIn(std.drawerBoxThickness)}" sheet first, both halves of the joint, and assemble a dry corner. Two settings come out of that and then do not move for any box after it: the dado at ${fmtIn(std.drawerJointTongue ?? std.drawerBoxThickness / 2)}" wide with its far shoulder one calipered sheet thickness back from the end, and the rabbet taken down until the tongue drops in. Check the corner for square and for the front finishing flush with the side's end before any box part goes on the saw`);

  // The fronts. One cope-and-stick setup covers every front on the piece. Two
  // things change across them, and deliberately only one per pair: between the
  // doors, what happens to the back of the panel; between the drawer fronts,
  // the width the frame members are ripped to.
  const rabbeted = variants.filter((v) => v.rabbetDepth > 0);
  if (variants.length === 2) {
    const g = doorFront.geometry.groove;
    const surfaced = Object.entries(lumber).filter(([, v]) => v.surfaced);
    if (surfaced.length) {
      const strips = new Map();
      for (const [, v] of surfaced) {
        for (const pt of v.parts || []) strips.set(pt.width, (strips.get(pt.width) || 0) + pt.qty * pt.length);
      }
      // These widths and lengths come off the lumber tally, which counts ROUGH
      // strip — the cut allowance is already in them. Say so, because a 3 1/4"
      // strip for a 2 1/4" stile reads like an error otherwise.
      const list = [...strips].sort((a, b) => a[0] - b[0]).map(([w, l]) => `${fmtIn(l)}" of ${fmtIn(w)}"`).join(' and ');
      const allow = std.cutAllowance ?? 0;
      const bp = Object.values(boardPlans || {})[0];
      const plan = bp?.best;

      // The board acclimates while the box gets built. It is coming from the
      // yard's humidity to the shop's, and the box is 8 steps of work that
      // needs none of it — so this costs nothing but remembering to do it the
      // day the board comes home.
      steps.unshift(`Sticker the S4S board flat in the shop the day you bring it home — on sticks, off the concrete, out of the sun — and leave it there while you build the box. It is coming from the yard's humidity to yours, and whatever it is going to do, you want it done before you cut`);

      // Crosscut to manageable lengths BEFORE ripping. Two reasons, and the
      // first is the one that matters at the saw: a 10-ft board ripped solo on
      // a table saw with no outfeed support is the most dangerous cut on the
      // whole piece. The second is that bow and crook scale with the square of
      // the length, so cutting the board short takes most of both out before
      // the strips exist — and a short strip that springs on release springs
      // over a shorter distance.
      const longestPart = Math.max(0, ...(plan?.margin || []).map((m) => m.longestLen || 0));
      const MAX_SEGMENT = 48;
      const segs = plan ? Math.max(1, Math.ceil(plan.lengthIn / MAX_SEGMENT)) : 1;
      const segLen = plan ? plan.lengthIn / segs : 0;
      const canSegment = plan && segs > 1 && segLen >= longestPart + std.boardEndTrim + 1;

      // Twist first, because it is the only defect that is a reason not to buy
      // the board at all — everything else below is a reason to cut it a
      // particular way.
      steps.push(`Sight the board and check it for twist before you cut anything: lay it on something flat and press each corner in turn. If it rocks on opposite corners it is twisted, and twist is the one defect that does NOT shrink when you cut the board up — a twisted stile rocks on the router table, the slot wanders in depth, and the frame will not clamp flat. S4S off the rack means you pick the board, so pick it`);
      // Boards already in the shop get their own cutting order, because it is
      // a different order: crosscut the wide short part off one end first,
      // then rip what is left narrow. The purchase plan below cannot express
      // that cut, which is exactly why it wanted two boards.
      const oh = bp?.onHand;
      if (oh?.ok) {
        for (const bd of oh.boards) {
          const name = bd.label.replace(/ \(on hand\)$/, '');
          for (const bl of bd.blocks) {
            steps.push(`Crosscut the ${name} at ${fmtIn(bl.x0 + bl.len)}" and rip that piece to ${fmtIn(bd.actualWidth >= bl.width ? bl.width : bd.actualWidth)}" for the ${bl.part.toLowerCase()} — ${fmtIn(bl.len)}" rough off a ${fmtIn(bd.lengthIn)}" board, ${fmtIn(std.boardEndTrim ?? 1)}" of it the end trim. Do this BEFORE you rip anything, because once the board is in ${fmtIn(bd.strips[0]?.width ?? 3.25)}" strips there is no wide part left in it`);
          }
          if (bd.strips.length) {
            const w = [...new Set(bd.strips.map((x) => x.width))];
            steps.push(`Rip ${bd.blocks.length ? `the remaining ${fmtIn(bd.remainder)}" of the ${name}` : `the ${name}`} into ${bd.strips.length} × ${w.map((x) => fmtIn(x)).join(' and ')}" — ${bd.strips.map((x) => `${fmtIn(x.cap)}" of ${fmtIn(x.width)}"`).join(' and ')} usable after the end trim. ${bd.spareWidth >= 0.25 ? `${fmtIn(bd.spareWidth)}" of width over, which is your margin for a rip that wanders` : 'That takes the whole width of the board'}`);
          }
        }
        const tight = oh.margin.filter((m) => !m.spareLongest);
        if (tight.length) {
          steps.push(`Know where you have no second chance before you start: ${tight.map((m) => `${m.longestPart.toLowerCase()} at ${fmtIn(m.width)}"`).join(' and ')}. ${tight.some((m) => m.width > 5) ? 'The flat front takes the only full-width run on the rack and the rest of that board is ripped narrow the moment you cut the strips, so a mistake on it is another board. Cut it first, carefully, while the board is whole.' : 'Cut those last, when your hand is in.'}`);
        }
      } else if (canSegment) {
        steps.push(`Crosscut ${plan.boards === 1 ? 'the' : `each of the ${plan.boards}`} ${Math.round(plan.lengthIn / 12)}-ft ${plan.nominal}${plan.boards === 1 ? '' : 's'} into ${segs} lengths of about ${fmtIn(segLen)}" BEFORE you rip anything. Each one still carries the longest part on the board — the ${fmtIn(longestPart)}" ${(plan.margin.find((m) => m.longestLen === longestPart)?.longestPart || 'longest part').toLowerCase()} — with room to spare, and ripping a ${fmtIn(segLen)}" board is a different job from ripping a ${Math.round(plan.lengthIn / 12)}-ft one on your own`);
        steps.push(`That order is deliberate: bow and crook go as the square of the length, so a board cut to ${fmtIn(segLen)}" carries about ${Math.round((segLen / plan.lengthIn) ** 2 * 100)}% of the bow the full board had. You have no jointer, so taking it out with the crosscut saw is the only way it comes out`);
      }

      steps.push(oh?.ok
        ? `Bring every strip to its FINISHED width in a second pass. Every width above is a ROUGH width carrying ${fmtIn(std.cutAllowance ?? 0, 32)}" of allowance on each edge, which means the board's own surfaced edge gets ripped away and CANNOT be kept outboard on a stile — both long edges of every strip are saw-cut, and the stile's show edge is one you made`
        : plan
        ? `Rip the frame strips off ${canSegment ? `each length` : plan.boards === 1 ? 'the' : `each of the ${plan.boards}`} ${canSegment ? '' : `${Math.round(plan.lengthIn / 12)}-ft ${plan.nominal} `}— ${plan.rips.length === 1
            ? `${plan.rips[0].label} per board`
            : plan.rips.map((r) => `${r.boards === 1 ? 'one board' : `${r.boards} boards`} ${r.label}`).join(', and ')}, ${list} of strip in total. ${allow
            ? `Every one of those widths is a ROUGH width: it carries ${fmtIn(allow, 32)}" of allowance on each edge and comes back to the finished width in a second pass. Which means the board's own surfaced edge gets ripped away and CANNOT be kept outboard on a stile — under an allowance both long edges of every strip are saw-cut, and the stile's show edge is one you made`
            : `Keep the board's own surfaced edge on one side of each rip and put that edge OUTBOARD on the stiles, where it shows`}`
        : `Rip the frame strips off the S4S board — ${list}`);

      // Spring on release is the one thing that happens in the shop rather than
      // at the yard, and the only defence without a jointer is to rip fat and
      // come back to final width. Whether there is room to is a width question,
      // and the board plan has already worked out the spare width — less the
      // reserve it holds back for a board that arrives narrow, split across
      // however many strips come off each board width.
      const ripCount = plan ? Math.max(1, ...plan.rips.map((r) => r.counts.reduce((a, c) => a + c, 0))) : 1;
      const reserve = std.boardWidthReserve ?? 0;
      const fat = plan ? Math.floor(((plan.spareWidth - reserve) / ripCount) * 16) / 16 : 0;
      steps.push(`Watch the kerf as you rip. If it pinches the blade or opens up behind it, the board is letting go of internal stress and that strip will come off crooked. ${allow
        ? `The ${fmtIn(allow, 32)}" allowance on each edge is exactly the fix for that and it is already in the rip widths above — rip fat, sticker the strips overnight, come back to the finished width in the morning. Without a jointer that second pass is the only straightening you get, so do not skip it on the strips that came off looking fine`
        : fat >= 0.0625
        ? `This board has ${fmtIn(plan.spareWidth)}" of width spare, ${fmtIn(reserve, 32)}" of which is held back in case it arrives narrow — so there is room to rip all ${ripCount} strips up to ${fmtIn(fat)}" fat, leave them overnight, and come back to final width. That is the only fix there is without a jointer`
        : 'Rip a little fat and come back to final width if it does — that is the only fix there is without a jointer'}`);
      // The ordering that the allowance makes load-bearing. A coped end and a
      // sticked edge are finished faces: spend the allowance before the router
      // table or you cut the profile off with the waste.
      if (allow) {
        steps.push(`Bring every frame part to its FINISHED length and width before anything touches the router table, and check each one against the cut list. The allowance is spent here and nowhere later: a coped rail end and a sticked stile edge are finished faces, so a rail cut ${fmtIn(allow, 32)}" long and trimmed afterwards loses its cope to the offcut. Crosscut rough, rip rough, mill to finished, THEN cope and stick — in that order, every time`);
      }
      for (const t of (oh?.ok ? [] : bp?.topUp || [])) {
        steps.push(`Rip the ${t.lengthFt}-ft ${t.nominal} entirely to ${fmtIn(t.width)}" and set it aside. It is not in the cut list — it is ${t.adds} spare ${t.part.toLowerCase()}${t.adds === 1 ? '' : 's'}, bought because the ${plan.nominal} leaves room for only ${plan.margin.find((m) => m.width === t.width)?.spareLongest ?? 1}. If you get through the ${fmtIn(t.width)}" parts clean, it goes on the offcut pile unused, which is the outcome you want`);
      }
      steps.push(`No jointing and no planing — it arrives flat, straight and at ${fmtIn(std.doorThickness)}". Caliper it anyway before the first cut: the cope-and-stick pair is shimmed for one stock thickness, and a board that came in at 11/16" ruins every shoulder on the piece`);
    }
    // The flat fronts first: they are the one front with no machining at all,
    // and doing them before the router table goes on the bench keeps the two
    // jobs from getting mixed up.
    for (const f of slabStepFronts) {
      steps.push(`Mill the ${f.label.toLowerCase()} to its finished face — ${fmtIn(f.width)}" × ${fmtIn(f.height)}" out of the ${fmtIn(f.width + 2 * (std.cutAllowance ?? 0))}" × ${fmtIn(f.height + 2 * (std.cutAllowance ?? 0))}" blank. ${slabStock === 'hardwood'
        ? 'No frame, no groove, no panel and no glue-up, and no banding either — the edges are solid and take paint as they are. Ease the arris on all four of them. The reveals are cut into this part, so there is no frame to take them out of later'
        : 'Band all four edges, then fill and sand the seams. The reveals are cut into this part, so there is no frame to take them out of later'}. It never goes near the router table`);
      steps.push(`Sand the ${f.label.toLowerCase()} finer than the door frames and check it under a light held low across the face before it leaves the bench. A five-piece front breaks its face into narrow members and a recessed panel, so a mill mark dies at the next shoulder; this one is ${fmtIn(f.width)}" of unbroken surface under gloss paint and raking light finds everything on it`);
    }
    const frontCount = framedFronts.reduce((a, f) => a + f.count, 0);
    steps.push(`Set the cope-and-stick pair ONCE and leave it: a ${fmtIn(g.slot)}" slot centred in the ${fmtIn(std.doorThickness)}" stock, ${fmtIn(g.depth)}" deep. That one setting cuts ${frontCount === 1 ? 'the one framed front' : frontCount === 2 ? 'both framed fronts' : `all ${frontCount} framed fronts`} on the piece — the frames differ in width, and width is set at the rip fence, not at the router`);
    // Rail width is the drawer comparison, so the rip widths get called out by
    // name: it is the only place the two drawer fronts part company.
    const widths = [...new Set(framedFronts.map((f) => f.geometry?.stileW).filter(Number.isFinite))].sort((a, b) => b - a);
    if (widths.length > 1) {
      steps.push(`Rip the frame members to ${widths.map((w) => `${fmtIn(w)}"`).join(' and ')} — ${widths.map((w) => {
        const fs = framedFronts.filter((f) => f.geometry?.stileW === w);
        const n = fs.reduce((a, f) => a + f.count, 0);
        return `${fmtIn(w)}" for ${fs.map((f) => f.label.toLowerCase()).join(' and ')}${n > 1 ? ` (${n} fronts)` : ''}`;
      }).join(', ')}. Two fence settings, one cutter setting. Cut every part at a width before you move the fence, and do not move it back`);
    }
    const drawerFrontsAll = framedFronts.filter((f) => f.kind === 'drawer');
    const drawerW = [...new Set(drawerFrontsAll.map((f) => f.width))];
    const doorFrames = framedFronts.filter((f) => f.kind === 'door').reduce((a, f) => a + f.count, 0);
    steps.push(`Cope-and-stick ${drawerFrontsAll.length
      ? `${drawerFrontsAll.length === 1
          ? `the ${fmtIn(drawerFrontsAll[0].width)}" drawer front`
          : `${drawerFrontsAll.length === 2 ? 'both' : `all ${drawerFrontsAll.length}`} ${drawerW.length === 1 ? `${fmtIn(drawerW[0])}" ` : ''}drawer fronts`} and `
      : ''}${doorFrames === 2 ? 'both' : `all ${doorFrames}`} ${fmtIn(doorWidth || 0)}" door frames — ${2 * doorFrames} stiles and ${2 * doorFrames} rails for the doors, all identical${looseFronts.length ? `. ${looseFronts.length === 1 ? 'One of those drawer fronts is the loose one, and it is machined now with the rest — it is only at the end that it does not get hung' : 'The loose ones are machined now with the rest'}` : ''}`);
    // Panels are machined per panel, not per door: the drawer fronts carry a
    // variant too, and theirs is the one where the flat back is structural.
    // Named by their own front, because two drawer-front panels of the same
    // thickness are otherwise indistinguishable in a step that lists both.
    const named = (v) => v.front.kind === 'drawer'
      ? `${fmtIn(v.thickness)}" panel for the ${fmtIn(v.front.geometry.stileW)}" ${v.front.label.toLowerCase()}`
      : `${fmtIn(v.thickness)}" ${v.side} door panel`;
    const all = framedFronts.flatMap((f) => (f.variants || []).map((v, i) => ({
      ...v, front: f, side: f.count === 2 ? (i === 0 ? 'left' : 'right') : '',
    })));
    const cut = all.filter((v) => v.rabbetDepth > 0);
    const plain = all.filter((v) => v.rabbetDepth === 0);
    const thicknesses = [...new Set(all.map((v) => v.thickness))].sort((a, b) => b - a);

    steps.push(`Caliper the panel sheets before you cut anything. Nominal ${thicknesses.map((t) => `${fmtIn(t)}"`).join(' and ')} plywood commonly runs under, and on anything that gets rabbeted the tongue is the leftover — so set the rabbet off the measured thickness, aiming for a ${fmtIn(all[0].tongue)}" tongue`);
    // One setup per rabbet spec, however many panels share it.
    const specs = new Map();
    for (const v of cut) {
      const k = `${v.rabbetDepth}|${v.tongue}`;
      (specs.get(k) || specs.set(k, []).get(k)).push(v);
    }
    for (const group of specs.values()) {
      const v = group[0];
      const list = group.length === 1 ? `the ${named(group[0])}`
        : group.length === 2 ? `both the ${named(group[0])} and the ${named(group[1])}`
        : `all ${group.length} panels — the ${group.map(named).join(', the ')}`;
      steps.push(`Rabbet ${list} on the BACK face all round, ${fmtIn(v.rabbetDepth)}" deep × ${fmtIn(v.front.geometry.groove.depth)}" wide, leaving a ${fmtIn(v.tongue)}" tongue flush with the FRONT. ${group.length === 1 ? 'One setup.' : `One setup for ${group.length === 2 ? 'both' : 'all of them'}.`} Straightedge each front over its tongue before it goes near a frame — any step there is exactly how much that back will miss flush by`);
    }
    for (const v of plain) {
      steps.push(`The ${named(v)} needs no rabbet — it is its own tongue and drops straight into the groove. This is the one front on the piece that keeps the conventional hollow back, and it is there to be compared against`);
    }
    steps.push(`Glue up ${frontCount === 1 ? 'the framed front' : frontCount === 2 ? 'both framed fronts' : `all ${frontCount} framed fronts`}. Glue the frame joints only, never a panel into its groove — a ply panel does not have to float, but a glued one gives you no second chance to flatten a door${slabStepFronts.length ? `. The ${slabStepFronts.length === 1 ? 'flat front has' : 'flat fronts have'} nothing to glue` : ''}`);
    steps.push(`Turn both doors over. One back is flush, one is a ${fmtIn(variants.find((v) => !v.flushBack)?.backRecess || 0.25)}" tray, and the two faces are identical — that is the comparison, and it is the only difference there is`);
    steps.push(`Hold ${drawerFronts.length > 1 ? 'each drawer box' : 'the drawer box'} against the back of its own front before drilling anything, and look for light behind it. ${drawerFronts.every((f) => f.build === 'slab')
      ? `A flat front is solid ${fmtIn(std.doorThickness)}" across its whole back, so it bears everywhere and the screws can land anywhere — the rail-band rule is for the kitchen's five-piece drawer fronts, not for this one`
      : 'Flush, it bears across the whole box front; that is the reason the drawer fronts are not part of the panel comparison'}`);
    const fitted = drawerFronts[0];
    if (fitted && spares.length) {
      steps.push(`Hang the fitted drawer front, then hold each spare up against it, edge to edge and at the same height. ${spares.map((sp) => `${fmtIn(sp.geometry.openH)}" of panel on ${fmtIn(sp.frameWidth)}" members`).join(', ')}, against ${fmtIn(fitted.geometry.openH)}" on ${fmtIn(fitted.geometry.stileW)}". Edge to edge is the whole point — do not judge one, then the other. Pick the one you want on the kitchen's drawer fronts and write it down; it is a look, not a measurement`);
    }
  } else {
    steps.push(`Build the fronts — a pair of ${fmtIn(doorWidth || 0)}" doors under ${drawerFronts.length === 1 ? 'the full-width drawer front' : `${drawerFronts.length} full-width drawer fronts`}${spares.length ? `, plus ${spares.length === 1 ? 'one spare front' : `${spares.length} spare fronts`} that never get attached` : ''} — in ${DOOR_OPTIONS[primaryOption].label.toLowerCase()}`);
  }
  for (const s of samples) {
    steps.push(`Build one sample door, ${fmtIn(s.front.width)}" × ${fmtIn(s.front.height)}", in ${s.label.toLowerCase()}`);
  }
  steps.push(samples.length || spares.length
    ? 'Finish all the fronts the way the kitchen will actually be finished, the loose ones included — primed and sprayed in the painted topcoat, the same waterborne alkyd the kitchen gets. An unfinished front held up beside a finished one tells you nothing about the decision'
    : 'Finish the fronts the way the kitchen will actually be finished — primed and sprayed in the painted topcoat. This is the only look you get at the real finish on a real door before the kitchen is cut');
  if (samples.length) {
    steps.push("Hang each sample door in the same opening in turn, with the spare hinge pair, and look at them side by side in the room's own light");
  }
  steps.push(`Cut the ${fmtIn(top.length)}" × ${fmtIn(top.width)}" top${top.slab && top.width < top.slab.width ? `, ripping ${fmtIn(top.slab.width - top.width)}" off the width` : ''}, round over or chamfer the front edge, sand to 180`);
  steps.push(`Oil the top on sawhorses before it goes on the box — ${top.oil.coats} coats, ${std.tungOilCureDaysBetweenCoats} days apart, both faces on the flood coat. This is the practice run, on ${top.sqFt} sq ft instead of the whole kitchen`);
  steps.push('Fasten the top from underneath through oversized holes or figure-8 clips so the block can move across its width');
  steps.push('Walk the check list below with a tape and a square and write down what you actually measured');
  if (facade) {
    // The facade is rough carpentry and goes in first — a day of 2x4 and a
    // screw gun while the S4S board is stickered and acclimating, which is a
    // day the box cannot start anyway. Inserted here rather than written into
    // the list above so the index-based splices earlier in this function are
    // not counting around it.
    const lead = steps[0].startsWith('Sticker') ? 1 : 0;
    steps.splice(lead, 0, ...facade.steps);
    // Hanging the box happens the moment the box is a box: the kitchen sets
    // its boxes before it builds a single front, and a racked box is cheaper
    // to find now than after 4 fronts are fitted to it.
    const atLeveler = steps.findIndex((x) => x.includes('levelers'));
    if (atLeveler >= 0) steps.splice(atLeveler + 1, 0, ...facade.installSteps);
  }
  steps.push('Record the door decision on the Decisions tab, then set it in data/kitchen.json and rebuild so every cut list and cost follows');
  return steps;
}

/**
 * Plan the prototype.
 *
 * opts.primaryKey       door construction currently priced into the plan
 * opts.sheets           plywood choices
 * opts.planMaterialKeys material keys the main estimate already buys, so the
 *                       prototype can flag anything it needs that the plan
 *                       does not — a whole sheet bought for one sample door.
 * opts.countertop       the counter plan, for its spare offcuts
 * opts.kitchenDoorCount  how many doors the kitchen itself has, so a per-door
 *                        decision can be priced in work rather than in adjectives
 * opts.kitchenFrontCount doors + drawer fronts
 */
export function planPrototype(kitchen, std = STANDARDS, materials = MATERIALS, opts = {}) {
  const cfg = kitchen.prototype || {};
  if (cfg.enabled === false) return null;

  const primaryKey = opts.primaryKey && DOOR_OPTIONS[opts.primaryKey] ? opts.primaryKey : Object.keys(DOOR_OPTIONS)[0];
  // Stock choices. The frame material is the prototype's own — at this size it
  // cannot buy lumber the way the kitchen does. See PROTOTYPE.frameMaterial.
  const frameMaterial = cfg.frameMaterial ?? PROTOTYPE.frameMaterial ?? null;
  const sheets = { ...(opts.sheets || {}), ...(frameMaterial ? { frame: frameMaterial } : {}) };
  const planMaterialKeys = opts.planMaterialKeys || new Set();

  // Overrides are objects of dimensions, not an id — the prototype is a fixed
  // piece rather than one of the kitchen cabinets.
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const cab = { ...PROTOTYPE.cabinet, ...obj(cfg.cabinet) };
  const topSpec = { ...PROTOTYPE.top, ...obj(cfg.top) };

  const spec = cabinetSpec(cab, primaryKey, std, sheets);
  const fronts = frontsWithFaces(spec, std);
  const doorFront = fronts.find((f) => f.kind === 'door');
  const doorVariants = doorFront?.variants || [];
  const flushBacked = doorVariants.filter((v) => v.flushBack);
  const hollowBacked = doorVariants.filter((v) => !v.flushBack);
  const flatBackDoors = flushBacked.length > 0;
  const kitchenDoors = opts.kitchenDoorCount ?? 0;
  const kitchenFronts = opts.kitchenFrontCount ?? 0;
  // The flat/shaker split, which is what decides what this piece covers.
  const kitchenSlabs = opts.kitchenSlabCount ?? 0;
  const kitchenShakerDrawers = opts.kitchenShakerDrawerCount ?? 0;
  const slabFronts = fronts.filter((f) => f.build === 'slab');
  const slabStock = std.flatPanelStock ?? 'hardwood';
  // The band a drawer front's fixings land in: the box front is centred and
  // drawerBoxHeightDeduction short overall, so half of that is lost off each
  // rail and what is left of the rail is the target.
  const railBand = (std.drawerFrontRailWidth ?? 1.75) - (std.drawerBoxHeightDeduction ?? 2) / 2;
  const kitchenDrawers = opts.kitchenDrawerCount ?? Math.max(kitchenFronts - kitchenDoors, 0);
  // The drawer-front comparison: two fronts the same in every way but the
  // width of their frame members. Resolved once, used in both lists below.
  // Fitted fronts and loose ones both count: the comparison is between two
  // faces, and only one of them is attached to anything.
  const drawerStack = fronts.filter((f) => f.kind === 'drawer');
  const top = planTop(topSpec, std, materials, opts.countertop);
  // The wall to hang it on. Planned off the cabinet it has to carry, so the
  // stud layout is checked against the box width rather than assumed to suit
  // it.
  const facade = planFacade(obj(cfg.facade), std, materials, {
    cabinetWidth: cab.width,
    planMaterialKeys,
    kitchenCabinets: (kitchen.cabinets || []).length,
  });
  const warnings = [...spec.warnings, ...top.warnings, ...(facade?.warnings || [])];

  // ---- sample doors in the constructions you are NOT building the box in
  const door = fronts.find((f) => f.kind === 'door') || fronts[0] || null;
  const samples = [];
  if (door && (cfg.sampleDoors ?? PROTOTYPE.sampleDoors) !== false) {
    for (const key of Object.keys(DOOR_OPTIONS)) {
      if (key === primaryKey) continue;
      const id = `SMP-${key.split('-').map((w) => w[0]).join('').toUpperCase()}`;
      const fp = fivePieceParts(door, DOOR_OPTIONS[key], std, 'Sample door', id);
      samples.push({
        key,
        id,
        label: DOOR_OPTIONS[key].label,
        front: { width: door.width, height: door.height, kind: door.kind },
        geometry: { panelW: fp.panelW, panelH: fp.panelH },
        parts: fp.parts,
        edgeBandLf: money(fp.edgeBandLf),
        hours: Math.round((BUILD_HOURS.doorHours[key] ?? 1.3) * 10) / 10,
        materialValue: materialValue(fp.parts, materials, std),
        warnings: fp.warnings,
      });
      warnings.push(...fp.warnings);
    }
  }

  // ---- loose drawer fronts: built, finished, and never attached ----------
  // The drawer-front recipe comparison. Same size and same panel spec as the
  // fitted front, differing only in the width its four members are ripped to,
  // so it can be held up edge to edge against the fitted one. Loose rather
  // than fitted because that comparison only ever needed two faces — making
  // it a second working drawer is what used to cost a centre partition and
  // halve both drawer boxes.
  const fittedDrawer = fronts.find((f) => f.kind === 'drawer') || null;
  const spareWidths = (cab.front?.spareDrawerFronts || []).filter(Number.isFinite);
  const spares = [];
  if (fittedDrawer) {
    spareWidths.forEach((w, i) => {
      const id = `SPR-${i + 1}`;
      const fp = fivePieceParts({ ...fittedDrawer, frameWidth: w }, DOOR_OPTIONS[primaryKey],
                                std, 'Spare drawer front', id, sheets);
      spares.push({
        id,
        frameWidth: w,
        label: `${fmtIn(w)}" rails and stiles`,
        front: { width: fittedDrawer.width, height: fittedDrawer.height, kind: fittedDrawer.kind },
        geometry: { stileW: fp.stileW, openH: fp.openH, openW: fp.openW, panelW: fp.panelW, panelH: fp.panelH },
        variants: fp.variants || [],
        parts: fp.parts,
        edgeBandLf: money(fp.edgeBandLf),
        hours: Math.round((BUILD_HOURS.doorHours[primaryKey] ?? 1.3) * 10) / 10,
        materialValue: materialValue(fp.parts, materials, std),
        warnings: fp.warnings,
      });
      warnings.push(...fp.warnings);
    });
  }

  // One list of faces to be compared, fitted and loose together, widest frame
  // first. The comparison does not care which one is attached to a box.
  const drawerFaces = [
    ...drawerStack.map((f) => ({ stileW: f.geometry?.stileW, openH: f.geometry?.openH,
                                 width: f.width, height: f.height, fitted: true })),
    ...spares.map((sp) => ({ stileW: sp.geometry.stileW, openH: sp.geometry.openH,
                             width: sp.front.width, height: sp.front.height, fitted: false })),
  ].filter((f) => Number.isFinite(f.stileW)).sort((a, b) => b.stileW - a.stileW);
  const drawerFrameWidths = [...new Set(drawerFaces.map((f) => f.stileW))];
  const wideDrawer = drawerFaces[0] || null;
  const narrowDrawer = drawerFaces.find((f) => f.stileW === drawerFrameWidths[1]) || null;

  // The widest drawer box the piece actually builds, for the proves list.
  const drawerBoxWidth = Math.max(0, ...builtDrawerBoxWidths(spec, std));

  const sampleParts = samples.flatMap((s) => s.parts);
  const spareParts = spares.flatMap((s) => s.parts);
  const allParts = [...spec.parts, ...sampleParts, ...spareParts];

  // A sheet whose only job on this piece is the hollow-back control panel.
  // Worth naming: it is a whole sheet bought to make the one part the
  // comparison exists to reject, and if the flat back wins it has no home in
  // the kitchen either.
  const variantByKey = new Map(fronts.flatMap((f) => (f.variants || []).map((v) => [v.key, v])));
  const controlSheets = [];
  for (const key of new Set(allParts.filter((p) => isSheetMaterial(p.material)).map((p) => p.material))) {
    const used = allParts.filter((p) => p.material === key);
    if (!used.every((p) => p.variant && variantByKey.get(p.variant)?.flushBack === false)) continue;
    controlSheets.push({
      key,
      label: materials.sheet[key]?.label || key,
      price: materials.sheet[key]?.price || 0,
      sqFt: money(used.reduce((a, p) => a + (p.length * p.width * p.qty) / 144, 0)),
      parts: used.map((p) => p.part),
    });
  }

  // ---- hardware --------------------------------------------------------
  // Plus one spare hinge pair, so each sample door can be hung in the same
  // opening in turn, and rear levelers it would not need against a wall.
  const hardware = { ...spec.hardware };
  const spareHinges = samples.length ? 2 : 0;
  if (spareHinges) hardware['hinge-euro-softclose'] = (hardware['hinge-euro-softclose'] || 0) + spareHinges;
  const rearLevelers = PROTOTYPE.extraRearLevelers || 0;
  if (rearLevelers) hardware['leveler'] = (hardware['leveler'] || 0) + rearLevelers;

  // ---- material to buy -------------------------------------------------
  const nesting = nestAll(allParts, std);
  const lumber = lumberTally(allParts, std, materials);

  // Frame stock the prototype buys surfaced, against what the kitchen plans to
  // buy rough. Real evidence for a decision the kitchen has not made yet.
  const surfacedStock = Object.entries(lumber)
    .filter(([, v]) => v.surfaced)
    .map(([key, v]) => ({ key, ...v, label: materials.lumber[key]?.label, price: materials.lumber[key]?.price }));

  // Board feet price lumber; boards are what the counter hands you. Where the
  // catalog knows what sizes a material comes in, buy in boards instead — at
  // this size the choice of board width moves the bill more than the price
  // per foot does.
  const boardPlans = {};
  for (const [key] of Object.entries(lumber)) {
    const entry = materials.lumber[key];
    if (!entry?.boardStock?.length) continue;
    // Rough parts, not finished: a rip pattern that only yields the finished
    // strip width leaves nothing to bring back to final width, which is the
    // whole point of the allowance on a board with no jointer behind it.
    const rp = roughParts(allParts.filter((p) => p.material === key), std);
    const plan = planBoards(rp, entry.boardStock, std,
      { minSpare: cfg.frameSpareParts ?? PROTOTYPE.frameSpareParts });
    if (!plan?.best) continue;
    // What the boards already in the shop can do. Answered before the
    // purchase question, because if they cover it the purchase question has
    // no answer worth printing.
    const onHandBoards = cfg.boardsOnHand ?? PROTOTYPE.boardsOnHand;
    const onHand = onHandBoards?.length ? planFromStock(rp, onHandBoards, std) : null;
    // What the same parts would cost in the rough stock this material is the
    // surfaced counterpart of — the comparison the shopping list is making.
    const roughKey = Object.keys(materials.lumber).find((k) => materials.lumber[k].surfacedAlternative === key);
    const rough = roughKey ? materials.lumber[roughKey] : null;
    const roughBf = rough
      ? Math.ceil(lumber[key].netBf * (1 + lumberWasteFactor(roughKey, materials, std)))
      : null;
    boardPlans[key] = {
      key, label: entry.label, ...plan, onHand,
      spread: money(Math.max(...plan.options.filter((o) => o.feasible).map((o) => o.cost)) - plan.best.cost),
      rough: rough ? { key: roughKey, label: rough.label, purchaseBf: roughBf, cost: money(roughBf * rough.price) } : null,
    };
  }
  const edgeBandLf = money(spec.edgeBandLf + samples.reduce((a, s) => a + s.edgeBandLf, 0)
    + spares.reduce((a, s) => a + s.edgeBandLf, 0));

  const lines = [];
  for (const [key, result] of Object.entries(nesting)) {
    const entry = materials.sheet[key];
    if (!entry) continue;
    lines.push({
      category: 'Sheet goods', key, item: entry.label,
      qty: result.stats.sheetCount, unit: 'sheet', unitPrice: entry.price,
      total: money(result.stats.sheetCount * entry.price),
      newToPlan: !planMaterialKeys.has(key),
      note: `${result.stats.usedSqFt} sq ft of parts on ${result.stats.sheetCount} sheet${result.stats.sheetCount === 1 ? '' : 's'} — the rest is offcut you cut the real cabinets from`,
    });
  }
  for (const [key, v] of Object.entries(lumber)) {
    const entry = materials.lumber[key];
    if (!entry) continue;
    const bp = boardPlans[key];
    // Boards already on the rack are not a purchase. If they cover this
    // material outright the shopping list says so and prices nothing: a line
    // for stock you own is money the plan claims you are about to spend and
    // are not, and it is the first number anyone checks against their wallet.
    if (bp?.onHand?.ok) {
      lines.push({
        category: 'Lumber', key, item: `${entry.label} — ${bp.onHand.boards.map((x) => x.label.replace(/ \(on hand\)$/, '')).join(' + ')}`,
        qty: bp.onHand.boards.length, unit: 'board', unitPrice: 0, total: 0,
        onHand: true,
        newToPlan: false,
        note: `Already in the shop — nothing to buy. ${v.netBf} bf of parts out of boards you own; `
          + `the cheapest order that would have covered it was ${bp.best.boards} × ${Math.round(bp.best.lengthIn / 12)}-ft ${bp.best.nominal} at $${bp.total}. `
          + `Margin left: ${bp.onHand.margin.map((m) => `${m.spareLongest || 'no'} spare ${m.longestPart.toLowerCase()} at ${fmtIn(m.width)}"`).join(', ')}`,
      });
      continue;
    }
    if (bp) {
      const b = bp.best;
      const rips = b.rips.map((r) => `${r.boards === b.boards ? 'rip it' : `${r.boards} ripped`} ${r.label}`).join('; ');
      const beaten = (bp.alternatives || []).find((o) => o.quoted)
        || (bp.alternatives || []).slice(-1)[0];
      lines.push({
        category: 'Lumber', key, item: `${entry.label} — ${b.boards} × ${Math.round(b.lengthIn / 12)}-ft ${b.nominal}`,
        qty: b.boards, unit: 'board', unitPrice: money((b.lengthIn / 12) * b.pricePerLf),
        total: b.cost,
        newToPlan: !planMaterialKeys.has(key),
        note: `${rips}. ${v.netBf} bf of parts out of ${b.lf} lf at $${b.pricePerLf}/lf — ${b.widthYield}% of the board's width ends up in the piece`
          + (beaten ? `. The same parts out of ${beaten.boards} × ${beaten.nominal} would be $${beaten.cost} at ${beaten.widthYield}% yield — ${b.nominal} is the narrowest board that carries both strip widths at once` : ''),
      });
      // Offcuts bought to top up whichever strip width the main board leaves
      // thin. Their own line, because they are a separate thing off the rack.
      for (const t of bp.topUp || []) {
        const fromMain = b.margin.find((m) => m.width === t.width)?.spareLongest ?? 0;
        lines.push({
          category: 'Lumber', key, item: `${entry.label} — ${t.lengthFt} ft of ${t.nominal}, spares`,
          qty: t.lengthFt, unit: 'lf', unitPrice: t.pricePerLf ?? money(t.cost / t.lengthFt),
          total: t.cost,
          newToPlan: !planMaterialKeys.has(key),
          note: `Rip the whole thing to ${fmtIn(t.width)}". The ${b.nominal} leaves room for ${fromMain} spare ${t.part.toLowerCase()}; this makes it ${fromMain + t.adds}. `
            + 'Cheaper than a wider or longer board, which would buy the margin on the widths that already had plenty'
            + (bp.rejectedSingle ? ` — ${bp.rejectedSingle.boards} × ${bp.rejectedSingle.lengthFt}-ft ${bp.rejectedSingle.nominal} is the single-board way to the same margin, at $${bp.rejectedSingle.cost} against $${bp.total}` : ''),
        });
      }
      continue;
    }
    lines.push({
      category: 'Lumber', key, item: entry.label,
      qty: v.purchaseBf, unit: entry.unit, unitPrice: entry.price,
      total: money(v.purchaseBf * entry.price),
      newToPlan: !planMaterialKeys.has(key),
      note: v.surfaced
        ? `${v.netBf} bf of finished parts, +${Math.round(v.wasteFactor * 100)}% for trim and defect. Arrives flat, straight and at ${fmtIn(std.doorThickness)}" — no jointer, no planer, no milling step`
        : `${v.netBf} bf of finished parts, +${Math.round(v.wasteFactor * 100)}% for milling and defect`,
    });
  }
  if (top.slab) {
    const free = !!top.offcut;
    lines.push({
      category: 'Butcher block',
      key: top.slab.key,
      item: `Butcher block top, ${fmtIn(top.length)}" × ${fmtIn(top.width)}" × ${fmtIn(top.thickness)}"`,
      qty: 1, unit: 'piece',
      unitPrice: free ? 0 : top.slab.price,
      total: free ? 0 : top.slab.price,
      newToPlan: false,
      note: free
        ? `free material — it comes out of the ${fmtIn(top.offcut.length)}" × ${fmtIn(top.offcut.width)}" offcut the counter plan already leaves spare from slab #${top.offcut.fromSlab}, with ${fmtIn(top.offcut.leftAfter)}" still left after. That offcut only exists once the counter slabs are cut, so building the prototype first means either fitting the top late or buying one ${fmtIn(top.slab.length)}" slab early at $${top.slab.price}`
        : `one ${fmtIn(top.slab.length)}" × ${fmtIn(top.slab.width)}" slab, ${fmtIn(top.leftover)}" left over; about $${top.value} of block ends up in the top itself`,
    });
  }
  for (const [key, qty] of Object.entries(hardware)) {
    const entry = materials.hardware[key];
    if (!entry) continue;
    const notes = [];
    if (key === 'hinge-euro-softclose' && spareHinges) notes.push(`includes ${spareHinges} spare so each sample door can be hung in turn`);
    if (key === 'leveler' && rearLevelers) notes.push(`${rearLevelers} extra at the rear — nothing behind this one to carry it`);
    lines.push({
      category: 'Hardware', key, item: entry.label, qty, unit: entry.unit, unitPrice: entry.price,
      total: money(qty * entry.price), newToPlan: !planMaterialKeys.has(key),
      note: notes.join('; ') || undefined,
    });
  }
  // The piece builds one carcass, so it needs the carcass fasteners too — a
  // box of each, since you cannot buy 30 screws. Glue as well: the carcass is
  // glued into its housings and the list had neither until now.
  const fasteners = fastenerPlan({ walls: [], cabinets: [cab] }, [spec], [], std);
  for (const key of Object.keys(fasteners.tally)) {
    const entry = materials.consumables[key];
    if (!entry) continue;
    lines.push({ category: 'Consumables', key, item: entry.label, qty: 1, unit: entry.unit,
      unitPrice: entry.price, total: money(entry.price), newToPlan: !planMaterialKeys.has(key),
      note: `${fasteners.tally[key]} needed for this box; a box is the smallest you can buy and the kitchen eats the rest` });
  }
  {
    // Counted off the parts, not off a remembered number: the loose front is
    // built on the same setups as the fitted ones and gets glued like them,
    // and the partition may or may not exist at all.
    const stepFrontCount = fronts.reduce((a, f) => a + (f.count || 1), 0) + spares.length;
    const hasPartitionPart = allParts.some((p) => /partition/i.test(p.part));
    const entry = materials.consumables['glue-gal'];
    if (entry) lines.push({ category: 'Consumables', key: 'glue-gal', item: entry.label, qty: 1,
      unit: entry.unit, unitPrice: entry.price, total: money(entry.price),
      newToPlan: !planMaterialKeys.has('glue-gal'),
      note: `Every carcass housing and all ${stepFrontCount} fronts are glued, and the ply is raw on both sides of every joint, so these are real glue lines. The housings locate and bear; a brad through each side face into the part's edge holds the housing while the glue cures, so no clamp has to reach across the box.${hasPartitionPart ? ' The only screws in the carcass are the ones holding the top of the centre partition.' : ' There is no fastener in this carcass at all — the partition went with the move to one full-width drawer, and its screws were the last ones in it.'}` });
  }
  if (edgeBandLf > 0) {
    const entry = materials.consumables['edgeband-lf'];
    const qty = Math.ceil(edgeBandLf * 1.15);
    if (entry) lines.push({ category: 'Consumables', key: 'edgeband-lf', item: entry.label, qty, unit: entry.unit,
      unitPrice: entry.price, total: money(qty * entry.price), newToPlan: false,
      note: `${Math.ceil(edgeBandLf)} lf of banded edges, +15%` });
  }

  // The facade's own bill. Kept as its own category rather than merged into
  // the sheet-goods and lumber lines above: none of it is cabinet material,
  // none of it is nested, and all of it is spend the kitchen would not have
  // made.
  if (facade) lines.push(...facade.lines);

  const purchaseTotal = money(lines.reduce((a, l) => a + l.total, 0));
  const newToPlan = lines.filter((l) => l.newToPlan);

  // What the prototype actually eats, as opposed to what you carry home from
  // the yard: the difference is offcut, and the offcut is the first parts of
  // the kitchen.
  const consumed = money(
    materialValue(allParts, materials, std)
    + (top.offcut ? 0 : top.value || 0)
    + lines.filter((l) => l.category === 'Hardware' || l.category === 'Consumables').reduce((a, l) => a + l.total, 0)
    // All of it. The 2x4 offcut does go to the kitchen's ledger and half the
    // drywall sheet is still a sheet, but the kitchen's own shopping list
    // already buys its ledger by the foot — counting the offcut twice would
    // make the facade look cheaper than it is.
    + (facade?.total || 0)
  );

  // ---- hours -----------------------------------------------------------
  const h = BUILD_HOURS;
  const frontCount = spec.doorCount + spec.drawerCount;
  // The only extra work the flat back costs is a rabbet round each thick
  // panel — the frames and the cutter setup are unchanged.
  const rabbetedPanelCount = fronts
    .reduce((a, f) => a + (f.variants || []).filter((v) => v.rabbetDepth > 0).length, 0);
  // The second pass, if there is an allowance. This is the line the piece is
  // really here to measure: 33 parts is a number you can time, and the kitchen
  // then has to do it 481 times.
  const trimHours = std.cutAllowance > 0
    ? allParts.reduce((a, p) => a + p.qty, 0) * (h.trimPerPart ?? 0)
    : 0;
  const boxHours =
    h.carcassPerCabinet +
    // The piece is where the dado setting gets dialled in for the whole job:
    // caliper, test cuts in an offcut, stop block. The kitchen inherits it.
    (fasteners.housings ? h.dadoSetup + fasteners.housings * h.dadoPerJoint : 0) +
    trimHours +
    // Same split the kitchen uses: the box, plus the locking rabbet at its
    // four corners. The piece carries the joint's setup for the same reason it
    // carries the dado's — this is where both settings get dialled in.
    (spec.drawerCount
      ? spec.drawerCount * h.drawerBoxEach + h.drawerJointSetup + spec.drawerCount * h.drawerJointPerBox
      : 0) +
    frontCount * (h.doorHours[primaryKey] ?? 1.3) +
    rabbetedPanelCount * (h.rabbetedPanelExtraHours ?? 0) +
    spec.edgeBandLf * h.edgeBandPerLf +
    spec.frontFinishSqFt * h.finishPerSqFt;
  const sampleHours = samples.reduce((a, s) => a + s.hours, 0);
  // A loose front is the same build as a fitted one — it just never gets hung.
  const spareHours = spares.reduce((a, s) => a + s.hours, 0);
  const topHours = 2;   // cut, edge treatment, sanding; oiling is minutes a coat
  const facadeHours = facade ? Object.values(facade.hours).reduce((a, v) => a + v, 0) : 0;
  const kitchenCabinets = (kitchen.cabinets || []).length;
  const kitchenTopSqFt = Math.round(opts.countertop?.geometry?.netTopSqFt || 0);

  return {
    cabinetId: cab.id,
    cabinet: { ...cab, box: spec.box, doorCount: spec.doorCount, drawerCount: spec.drawerCount,
               frontFinishSqFt: spec.frontFinishSqFt },
    fronts,
    top,
    proves: [
      'the base carcass: sides, bottom, two top stretchers, a back housed in rabbeted side edges, banded ends',
      `the undermount formula — box width off the ${std.slideClearanceMm} mm deduction and depth cut dead on the ${fmtIn(std.slideLength)}" slide${spec.drawerCount ? `, on a ${fmtIn(drawerBoxWidth)}" box: wide enough to tell you what a wide drawer actually feels like running, which a box sitting in a bay could not` : ''}`,
      `the locking rabbet at all four drawer-box corners — the dado width and the rabbet depth calibrated together in offcuts, which is two settings every box built after it inherits`,
      'a pair of doors and the centre reveal between them, which is where a DIY kitchen usually gives itself away',
      flatBackDoors
        ? 'the five-piece door recipe in a maple frame — stiles, rails, cope, stick and groove'
        : `the five-piece door recipe in ${DOOR_OPTIONS[primaryKey].label.toLowerCase()} — stiles, rails, cope, stick and groove`,
      ...(slabFronts.length
        ? [`the flat front, which is the new recipe and the simplest one on the job: ${slabFronts.map((f) => `${fmtIn(f.width)}" × ${fmtIn(f.height)}"`).join(', ')}, ${slabStock === 'hardwood' ? 'one board of hard maple with no glue-up and no banding — rip to height, crosscut to length, mill the face' : '3/4" ply with all four edges banded'}. It is what the kitchen's ${kitchenSlabs} top drawers get, and the only thing hard about it is that an unbroken face shows every ripple you leave in it`]
        : []),
      `the cope-and-stick setup and whether the router table holds the shoulder tight enough to be worth ${kitchenFronts} more fronts — one cutter setting cuts every front on the piece`,
      ...(drawerFrameWidths.length === 2
        ? [`the drawer-front proportion, with both recipes edge to edge: ${fmtIn(wideDrawer.stileW)}" rails showing ${fmtIn(wideDrawer.openH)}" of panel against ${fmtIn(narrowDrawer.stileW)}" rails showing ${fmtIn(narrowDrawer.openH)}", on two ${fmtIn(wideDrawer.width)}" × ${fmtIn(wideDrawer.height)}" fronts identical in every other way. One is fitted to the drawer and one is loose — you hold it up beside the other, which is all that comparison ever needed. Rail width is a rip width, so it costs one more trip to the rip fence and no extra setup`]
        : []),
      ...(flatBackDoors
        ? [
            `the flat back, for the cost of one extra operation: a ${fmtIn(flushBacked[0].rabbetDepth)}" rabbet round the back of the ${flushBacked[0].short} leaves a ${fmtIn(flushBacked[0].tongue)}" tongue flush with its front, so the panel seats in the ordinary groove and still finishes level with the back of the frame`,
            ...(hollowBacked.length
              ? [`that the two doors come out identical from the front — ${fmtIn(doorVariants[0].frontRecess)}" recess on both, because the groove sets that and the panel cannot reach it. Flat back against ${fmtIn(hollowBacked[0].backRecess)}" hollow back is the whole of the difference, and the back is where you find out whether it matters`]
              : []),
          ]
        : []),
      facade
        ? `the ${fmtIn(std.counterHeight)}" stackup the way the kitchen actually builds it: ${fmtIn(std.toeKickHeight)}" of ledger height + ${fmtIn(spec.box.height)}" box + ${fmtIn(std.counterThickness)}" block, carried at the back by a ledger instead of by two more levelers`
        : `the ${fmtIn(std.counterHeight)}" stackup: ${fmtIn(std.toeKickHeight)}" kick + ${fmtIn(spec.box.height)}" box + ${fmtIn(std.counterThickness)}" block`,
      ...(facade
        ? [
            `the rear wall ledger — a ${fmtIn(facade.stock.width)}" ${facade.stockKey} at ${fmtIn(facade.ledger.topAboveFloor)}" screwed through ${fmtIn(facade.rock.thickness)}" of rock into ${facade.behind.length} studs, with the back of the box bearing on it. It is the support scheme under every base cabinet in the kitchen and the one thing a piece on four levelers rehearses nowhere`,
            `that the ledger lives entirely in the toe-kick void — ${fmtIn(facade.stock.thickness)}" proud of the wall below a box that starts ${fmtIn(std.toeKickHeight)}" off the floor — which is the only reason the depth budget closes at ${fmtIn(std.counterDepth)}"`,
            `flattening a stud face before the rock goes on, which is the same job the kitchen asks of a real wall, on ${facade.rock.sqFt} sq ft instead of a room`,
          ]
        : []),
      // Settled 2026-12-23: every bottom is rabbeted so its underside finishes
      // level with the sides' bottom edges. The piece has a kick skin on it,
      // which makes it the one place that line can be looked at before 19
      // boxes are cut.
      `that the bottom really does finish FLUSH with the sides' bottom edges. Its underside, both side edges and the back's bottom edge land in one plane, and the ${fmtIn(std.toeKickHeight)}" kick skin meets that plane — so you find out here, with a kick on it, whether the rabbet came out right. Cut the ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.bottomRise)}" rabbet on the wrong face and the slot along the top of the kick is visible from across the room on all nineteen`,
      ...(std.cutAllowance > 0
        ? [`the two-pass cut, which is new to the plan and is the biggest single line of shop time in it. ${allParts.reduce((a, p) => a + p.qty, 0)} parts broken out ${fmtIn(std.cutAllowance, 32)}" proud on all four sides and trimmed back, against ${(opts.kitchenPartCount || 481)} in the kitchen. Time this one honestly: at the ${fmtIn(h.trimPerPart ?? 0.04, 64)}-hour-a-part this plan assumes it is ${Math.round(trimHours * 10) / 10} hours here and about ${Math.round((opts.kitchenPartCount || 481) * (h.trimPerPart ?? 0.04))} hours across the kitchen, and that figure is an estimate nobody has measured`]
        : []),
      `the tung oil finish${kitchenTopSqFt ? `, on ${top.sqFt} sq ft instead of the ${kitchenTopSqFt} sq ft of real counter` : ` on ${top.sqFt} sq ft`}`,
      ...(surfacedStock.length
        ? [`whether S4S stock is worth its price — ${surfacedStock[0].purchaseBf} bf at $${surfacedStock[0].price}/bf goes straight from the rack to the rip fence, and you find out on one cabinet whether it really arrives flat and at ${fmtIn(std.doorThickness)}"`]
        : []),
    ],
    // Said out loud because these are the things this piece looks like it
    // covers and does not.
    doesNotProve: [
      ...(kitchenShakerDrawers
        ? [`the ${kitchenShakerDrawers} five-piece drawer fronts on the kitchen's deeper drawers. This piece's own drawer front is a flat panel, so nothing on it is built to the ${fmtIn(std.drawerFrontStileWidth)}" drawer-front recipe — and the fixing that goes with it, screws into the ${fmtIn(railBand)}" band at the top and bottom rails and never the panel field, gets done for the first time on a real cabinet. Accepted on 2026-12-28 when the top drawers went flat: the loose second front existed to compare rail widths, and a slab has no rails. Build one loose five-piece front alongside if you want that back — one more trip to the rip fence, and the strip for it is the only hard maple the drawer fronts still want.`]
        : []),
      ...(surfacedStock.length
        ? [`the milling step. Buying the frames surfaced takes jointing and planing out of this build entirely, so the ${kitchenFronts} kitchen fronts' worth of rough stock will be your first time doing it — unless the kitchen buys surfaced too.`]
        : []),
      `a brad hole you never have to look at. This piece brads its housings exactly as the kitchen does, but its two ends are the finished ends with nothing going over them, so here the holes get filled and finished. In the kitchen every one of them is hidden by an applied panel, a filler, the next box or the wall — so the prototype teaches you the brad line under harder conditions than the job ever asks for, which is the right way round.`,
      // Settled 2026-12-23: the 3/4" is B-2 and the two faces go opposite ways
      // on a box side and on an end panel. On this piece one part is both, and
      // the tie-break is which face can still be fixed later.
      `how the kitchen's show faces will look. The ${fmtIn(std.caseThickness)}" is B-2, and on this piece the box side IS the finished end — there is no applied panel over it. The B face still goes INWARD, same as every kitchen box side, because the interior is raw and unfinished forever while the outside gets filled and sprayed. So the two faces the room sees on this piece are grade-2 ply under paint, where the kitchen's nine end panels are grade B. Judge the finish on it knowing that: if a 2-face takes paint cleanly here, the kitchen's panels can only do better.`,
    ],
    primaryOption: primaryKey,
    primaryOptionLabel: DOOR_OPTIONS[primaryKey].label,
    samples,
    spares,
    parts: allParts,
    fasteners,
    partCount: allParts.reduce((a, p) => a + p.qty, 0),
    cutList: groupCutList(allParts, std),
    nesting: Object.fromEntries(Object.entries(nesting).map(([m, r]) => [m, {
      sheets: r.sheets, stats: r.stats, oversize: r.oversize, label: materials.sheet[m]?.label || m,
    }])),
    lumber,
    boardPlans,
    controlSheets,
    hardware,
    edgeBandLf,
    lines,
    purchaseTotal,
    newToPlan,
    consumed,
    hours: {
      box: Math.round(boxHours * 10) / 10,
      trimming: Math.round(trimHours * 10) / 10,
      samples: Math.round(sampleHours * 10) / 10,
      top: topHours,
      facade: Math.round(facadeHours * 10) / 10,
      spares: Math.round(spareHours * 10) / 10,
      total: Math.round((boxHours + sampleHours + spareHours + topHours + facadeHours) * 10) / 10,
    },
    kitchenCabinets,
    facade,
    checks: [...buildChecks(cab, { ...spec, fronts }, top, std, spares), ...(facade?.checks || [])]
      .map((c) => ({ id: c.item.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), tol: 1 / 32, ...c })),
    steps: buildSteps(cab, spec, samples, top, std, primaryKey, lumber, boardPlans, facade, spares,
      { partCount: allParts.reduce((a, p) => a + p.qty, 0), kitchenPartCount: opts.kitchenPartCount || 0 }),
    doorBack: flatBackDoors ? 'flat' : 'grooved',
    doorVariants,
    decides: [
      ...(drawerFrameWidths.length === 2
        ? [`Which five-piece recipe the kitchen's ${kitchenDrawers} drawer fronts are built to — ${fmtIn(wideDrawer.stileW)}" rails and stiles matching the doors member for member, or the ${fmtIn(narrowDrawer.stileW)}" ones that keep a short front from reading as all frame. Decided by looking at the two of them side by side. It costs nothing either way: the frames come off the same board and the same cutter, only the rip fence moves.`]
        : []),
      ...(doorVariants.length === 2 && hollowBacked.length
        ? [`Flat back or hollow back on ${kitchenDoors} kitchen doors. The faces are identical either way, so this is decided by turning the doors over — and then by whether a flush back is worth ${money(kitchenDoors * (h.rabbetedPanelExtraHours ?? 0))} shop hours of rabbeting and a switch from ${fmtIn(hollowBacked[0].thickness)}" to ${fmtIn(flushBacked[0].thickness)}" panel stock across the kitchen.`]
        : []),
      ...(surfacedStock.length
        ? [`Whether the kitchen follows the prototype onto surfaced stock. This piece settles the shop question — does S4S maple actually turn up flat and at ${fmtIn(std.doorThickness)}" — and the kitchen is the order where it is a real choice, because at that size a yard will surface it and a planer starts to pay for itself.`]
        : []),
      samples.length
        ? `Which door construction you build the ${kitchenCabinets} kitchen cabinets in — the three are priced on the Decisions tab, but cost is not what decides this.`
        : `Whether ${DOOR_OPTIONS[primaryKey].label.toLowerCase()} is right for the ${kitchenCabinets} kitchen cabinets — built once, finished, and in front of you rather than priced on a spreadsheet.`,
      facade
        ? 'Whether your reveals come out even with this carcass scheme, before twenty boxes are glued up — and this is why the facade is built flat and plumb on purpose. Against a wall you know is true, an uneven reveal is the box. In the kitchen it is the other way round, and the only way to tell the two apart is to have met a wall that was not the problem.'
        : 'Whether your reveals come out even with this carcass scheme, before twenty boxes are glued up.',
      `Whether the ${std.slideClearanceMm} mm drawer box formula, and the ${fmtIn(std.drawerBottomThickness)}" bottom in its groove, match the drilling spec for the slides you actually bought — check the sheet that came with them against this box before you cut twelve more.`,
      'Whether you like the tung oil finish, and how long a coat really takes, on a piece you can keep in the shop if you do not.',
      'How long a cabinet really takes you, which is the one number in the whole plan that is a guess.',
    ],
    warnings,
  };
}
