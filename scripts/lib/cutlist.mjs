// Cut-list engine for frameless, full-overlay plywood cabinets with shaker
// doors and 5-piece shaker drawer fronts.
//
// CARCASS SCHEME (documented so the shop drawings and the code agree):
//   sides      3/4" ply, full box height x FULL box depth, rabbeted on the
//              rear edge to take the back
//   bottom     3/4" ply, housed in a stopped dado in each side
//   top        3/4" ply full panel on wall/tall, housed in a stopped dado;
//              two 4" stretchers on base, dropped into notches in the top edge
//   back       1/2" ply housed in a 1/2" x 1/4" rabbet in each side's rear
//              edge, finishing flush with the sides. Squares the box.
//   nailer     3/4" ply hanging rail housed inside the top rear, IN FRONT of
//              the back, so the wall screws land in two wood dados and not in
//              a glue line (wall/tall only)
//   cleats     3/4" ply pairs carrying undermount slides for stacked drawers
//              above the lowest one (the lowest mounts to the cabinet bottom)
//
// All dimensions are decimal inches. length = the grain direction on parts
// where grain matters; grain:'any' parts may be rotated when nesting.

import { STANDARDS, DOOR_OPTIONS, PANEL_VARIANTS, CABINET_TYPES, susanForWidth } from './defaults.mjs';
import { fromMm, roundTo, fmtIn } from './frac.mjs';
import { roughSize, allowance } from './nest.mjs';

const r16 = (v) => roundTo(v, 16);
const r8 = (v) => roundTo(v, 8);
// Rounds DOWN to 1/16. Used where the number is a maximum rather than a
// target: an undermount drawer box that is a hair narrow still works, one
// that is a hair wide will not drop onto the slides.
const f16 = (v) => Math.floor(v * 16) / 16;

/** Resolve a cabinet's box height / depth, honouring per-cabinet overrides. */
export function cabinetBox(cab, std = STANDARDS) {
  const type = CABINET_TYPES[cab.type] || CABINET_TYPES.base;
  return {
    type,
    width: cab.width,
    height: cab.height ?? std[type.boxHeightKey],
    depth: cab.depth ?? std[type.depthKey],
  };
}

/**
 * Work out what sits on the face of a cabinet, top to bottom.
 * Returns [{ kind:'drawer'|'door'|'false', height, width, index }]
 * Doors in a pair are returned as one entry with count:2.
 *
 * A door entry also carries whatever the cabinet asked for about how its doors
 * are made: back:'flat' for a rabbeted flat-back frame, and panels:[...] when
 * the doors of a pair are deliberately NOT identical. Both are per-door
 * construction, not layout, so they pass straight through to fivePieceParts.
 */
export function frontLayout(cab, std = STANDARDS) {
  const box = cabinetBox(cab, std);
  const f = cab.front || { kind: 'doors', doorCount: box.width > 24 ? 2 : 1 };
  const fullWidth = r16(box.width - std.revealOuter);
  const faceHeight = box.height - std.revealTop - std.revealBottom;
  const warnings = [];

  const doorWidth = (count) =>
    count === 2
      ? r16((box.width - std.revealOuter - std.revealCenter) / 2)
      : fullWidth;

  if (f.kind === 'open') return { fronts: [], warnings };

  // Construction asked for by the cabinet, carried onto the front entries it
  // applies to. Doors and drawer fronts are specified separately: they are
  // different five-piece recipes and a flat back buys different things on
  // each — a look on a door, a mounting face on a drawer front.
  const doorBuild = {};
  if (f.doorBack) doorBuild.back = f.doorBack;
  if (f.doorPanels) doorBuild.panels = f.doorPanels;
  const drawerBuild = {};
  if (f.drawerBack) drawerBuild.back = f.drawerBack;
  if (f.drawerPanels) drawerBuild.panels = f.drawerPanels;

  // Per-drawer rail/stile width, where the drawers of a stack are deliberately
  // NOT the same five-piece recipe. This is a rip width, not a cutter setting:
  // the cope-and-stick pair is unchanged, the strips are just ripped to two
  // widths instead of one. Width is the whole of the difference, so all four
  // members of a front take the same number.
  const drawerFrames = Array.isArray(f.drawerFrames) ? f.drawerFrames : null;
  // Frame widths are indexed by DRAWER FRONT, left to right then top to
  // bottom — not by row — so a side-by-side pair takes two entries.

  const drawerFrame = (i) => {
    const w = drawerFrames ? drawerFrames[i] : f.drawerFrames;
    return Number.isFinite(w) ? { frameWidth: w } : {};
  };
  const checkFrames = (n) => {
    if (drawerFrames && drawerFrames.length !== n) {
      warnings.push(`${drawerFrames.length} drawer frame width${drawerFrames.length === 1 ? '' : 's'} listed for ${n} drawer${n === 1 ? '' : 's'} — give one per drawer or none`);
    }
  };

  if (f.kind === 'doors') {
    const count = f.doorCount ?? (box.width > 24 ? 2 : 1);
    return {
      fronts: [{ kind: 'door', count, height: r16(faceHeight), width: doorWidth(count), index: 0, ...doorBuild }],
      warnings: count === 1 && box.width > 24 && faceHeight > 20
        ? [`single door ${box.width}" wide — heavy and swings far; consider a pair`]
        : [],
    };
  }

  // One drawer row: `across` fronts at the same height, side by side.
  //
  // Side by side is not a front-only change. Undermount slides need a bearing
  // surface at BOTH bottom corners of every drawer, so a row of two needs a
  // partition down the middle of the box to carry the inner pair — and the bay
  // either side of it, and the box in that bay, are narrower than the cabinet
  // interior by their share of it. carcassParts cuts the partition; the row
  // records how many bays there are so drawerBoxParts can size the box.
  // The top row of any drawer stack — including a lone drawer over a pair of
  // doors — is a FLAT PANEL front, and everything below it stays five-piece.
  // Decided on position rather than height; see flatPanelTopDrawer.
  const drawerRow = (height, across, startIndex, isTop = false) => {
    const n = Math.max(1, Math.round(across || 1));
    const slab = !!std.flatPanelTopDrawer && isTop;
    const width = n === 1
      ? fullWidth
      : r16((box.width - std.revealOuter - (n - 1) * std.revealCenter) / n);
    const totalW = width * n + (n - 1) * std.revealCenter;
    const x0 = (box.width - totalW) / 2;
    if (n > 1 && width < std.drawerFrontMinWidth) {
      warnings.push(`${n} drawers side by side in a ${box.width}" box leaves ${width}" fronts — under ${std.drawerFrontMinWidth}", the pull has nowhere to go and the box is narrower than it is tall`);
    }
    return Array.from({ length: n }, (_, k) => ({
      kind: 'drawer', count: 1, height, width, index: startIndex + k,
      bays: n, pos: k, build: slab ? 'slab' : 'frame',
      // All but the last front of a row sit on the same line as the next one,
      // so the face layout must not drop down a row between them.
      ...(n > 1 ? { align: 'explicit', startX: r16(x0 + k * (width + std.revealCenter)), rowContinues: k < n - 1 } : {}),
      ...drawerBuild, ...drawerFrame(startIndex + k),
    }));
  };
  const rowAcross = (i) => {
    const d = Array.isArray(f.drawers) ? f.drawers[i] : null;
    return (d && typeof d === 'object' ? d.across : null) ?? 1;
  };

  if (f.kind === 'drawers') {
    const n = f.drawers?.length || f.drawerCount || 3;
    const heights = distributeDrawerHeights(n, faceHeight, f.drawers, std, warnings);
    const fronts = [];
    heights.forEach((h, i) => fronts.push(...drawerRow(h, rowAcross(i), fronts.length, i === 0)));
    checkFrames(fronts.length);
    return { fronts, warnings };
  }

  if (f.kind === 'drawer-over-doors') {
    // One drawer or a stack of them above the doors. Explicit heights win;
    // with none given it is the single topDrawerHeight drawer this started as.
    // The doors take whatever is left after the stack and its gaps, so the
    // face always closes out to the box height exactly.
    const heights = Array.isArray(f.drawers) && f.drawers.length
      ? f.drawers.map((d) => r16(typeof d === 'number' ? d : (d?.height ?? f.topDrawerHeight ?? 6)))
      : [r16(f.topDrawerHeight ?? 6)];
    // Each entry is a ROW. `{ height, across }` puts `across` fronts on it.

    const doorCount = f.doorCount ?? (box.width > 24 ? 2 : 1);
    const stackH = heights.reduce((a, h) => a + h, 0);
    const doorH = r16(faceHeight - stackH - heights.length * std.revealBetweenFronts);
    heights.forEach((h, i) => {
      if (h < std.drawerFrontMinHeight) {
        warnings.push(`drawer row ${i + 1} is only ${h}" tall (min ${std.drawerFrontMinHeight}")`);
      }
    });
    if (doorH < std.drawerFrontMinHeight) {
      warnings.push(`${stackH}" of drawer fronts leaves only ${doorH}" for the doors under them`);
    }
    const fronts = [];
    heights.forEach((h, i) => fronts.push(...drawerRow(h, rowAcross(i), fronts.length, i === 0)));
    checkFrames(fronts.length);
    fronts.push({ kind: 'door', count: doorCount, height: doorH, width: doorWidth(doorCount), index: fronts.length, ...doorBuild });
    return { fronts, warnings };
  }

  if (box.type.diagonal || f.kind === 'diagonal') {
    // A diagonal corner presents a single face across the corner. Its width is
    // the hypotenuse of the triangle left when both runs stop at the leg
    // length: sqrt(2) x (leg - finished depth).
    const finishedDepth = box.depth + std.doorThickness;
    const faceWidth = Math.SQRT2 * (box.width - finishedDepth);
    if (faceWidth < 9) {
      warnings.push(`a ${box.width}" diagonal corner leaves only a ${r16(faceWidth)}" door face — the leg needs to be longer than the ${finishedDepth}" run depth by a useful margin`);
      return { fronts: [], warnings };
    }
    const count = f.doorCount ?? 1;
    const width = count === 2
      ? r16((faceWidth - std.revealOuter - std.revealCenter) / 2)
      : r16(faceWidth - std.revealOuter);
    return {
      fronts: [{
        kind: 'door', count, height: r16(faceHeight), width, index: 0, ...doorBuild,
        diagonal: { faceWidth: r16(faceWidth), leg: box.width, finishedDepth },
      }],
      warnings,
    };
  }

  if (f.kind === 'blind') {
    // Blind corner base. The carcass is full width; only part of the face is
    // reachable, so only that part gets a door.
    const blindW = f.blindWidth ?? std.blindCornerWidth;
    const fillerW = f.fillerWidth ?? std.blindCornerFiller;
    const blindSide = f.blindSide === 'left' ? 'left' : 'right';
    const openW = box.width - blindW - fillerW;

    if (openW < std.blindCornerMinOpening) {
      warnings.push(`blind corner opening is only ${r16(openW)}" (${box.width}" box − ${blindW}" blind − ${fillerW}" filler); widen the cabinet to at least ${blindW + fillerW + std.blindCornerMinOpening}"`);
    }
    if (openW <= 0) {
      warnings.push('this cabinet is entirely blind — it would have no opening at all');
      return { fronts: [], warnings };
    }

    const count = f.doorCount ?? (openW > 26 ? 2 : 1);
    const width = count === 2
      ? r16((openW - std.revealOuter - std.revealCenter) / 2)
      : r16(openW - std.revealOuter);
    // The opening sits on whichever end is NOT against the adjoining run.
    const startX = blindSide === 'right' ? std.revealOuter / 2 : blindW + fillerW + std.revealOuter / 2;

    return {
      fronts: [{
        kind: 'door', count, height: r16(faceHeight), width, index: 0, ...doorBuild,
        align: 'explicit', startX, blind: { blindW, fillerW, blindSide, openW: r16(openW) },
      }],
      warnings,
    };
  }

  if (f.kind === 'sink') {
    // Sink base: optional tilt-out false front over a pair of doors.
    const doorCount = f.doorCount ?? (box.width > 24 ? 2 : 1);
    const fronts = [];
    let doorH = faceHeight;
    if (f.falseFront) {
      const ffH = r16(f.falseFrontHeight ?? 6);
      fronts.push({ kind: 'false', count: 1, height: ffH, width: fullWidth, index: 0 });
      doorH = faceHeight - ffH - std.revealBetweenFronts;
    }
    fronts.push({ kind: 'door', count: doorCount, height: r16(doorH), width: doorWidth(doorCount), index: fronts.length });
    return { fronts, warnings };
  }

  warnings.push(`unknown front kind "${f.kind}" — treated as a pair of doors`);
  return {
    fronts: [{ kind: 'door', count: 2, height: r16(faceHeight), width: doorWidth(2), index: 0 }],
    warnings,
  };
}

/**
 * Split a face height across n stacked drawer fronts. Honours explicit heights
 * where given, auto-distributes the rest with lower drawers deeper, and sends
 * the rounding remainder to the bottom drawer so the stack always closes out
 * to the exact box height.
 */
export function distributeDrawerHeights(n, faceHeight, explicit, std = STANDARDS, warnings = []) {
  const gaps = (n - 1) * std.revealBetweenFronts;
  const available = faceHeight - gaps;

  const fixed = new Array(n).fill(null);
  if (Array.isArray(explicit)) {
    explicit.slice(0, n).forEach((d, i) => {
      const h = typeof d === 'number' ? d : d?.height;
      if (Number.isFinite(h) && h > 0) fixed[i] = h;
    });
  }

  const fixedTotal = fixed.reduce((s, h) => s + (h || 0), 0);
  const autoIdx = fixed.map((h, i) => (h == null ? i : -1)).filter((i) => i >= 0);
  const remaining = available - fixedTotal;

  const out = fixed.slice();
  if (autoIdx.length) {
    if (remaining <= 0) {
      warnings.push(`explicit drawer heights total more than the ${faceHeight}" face — check the numbers`);
      autoIdx.forEach((i) => (out[i] = std.drawerFrontMinHeight));
    } else {
      const weightTable = std.drawerWeights[autoIdx.length] || new Array(autoIdx.length).fill(1);
      // Weight by the drawer's position in the full stack so "deeper at the
      // bottom" still holds when some heights are pinned.
      const weights = autoIdx.map((_, k) => weightTable[k] ?? 1);
      const wSum = weights.reduce((a, b) => a + b, 0);
      autoIdx.forEach((i, k) => (out[i] = r16((remaining * weights[k]) / wSum)));
    }
  }

  // Push the rounding remainder into the bottom drawer.
  const total = out.reduce((s, h) => s + h, 0);
  const drift = available - total;
  if (Math.abs(drift) > 1e-9) out[n - 1] = r16(out[n - 1] + drift);

  out.forEach((h, i) => {
    if (h < std.drawerFrontMinHeight) {
      warnings.push(`drawer ${i + 1} front is only ${h}" tall (min ${std.drawerFrontMinHeight}")`);
    }
  });
  if (n > 1 && out[0] < std.drawerFrontTopMin) {
    warnings.push(`top drawer front ${out[0]}" is under ${std.drawerFrontTopMin}" — a 5-piece front gets cramped here`);
  }
  return out;
}

/** Carcass parts for one cabinet. */
export function carcassParts(cab, std = STANDARDS, boxSheet = 'ply-0.75-maple', backSheet = 'ply-0.5-maple') {
  const box = cabinetBox(cab, std);
  const t = std.caseThickness;
  if (box.type.diagonal) return diagonalCornerParts(cab, box, std, boxSheet, backSheet);
  // Sides run the FULL box depth. The back is not applied over the rear edges:
  // it drops into a rabbet in each side's rear edge, backThickness wide and
  // dadoDepth deep, so it still finishes flush at box.depth with nothing proud
  // of the sides. Same cutter height as every dado on the job.
  //
  // interiorD is the front FACE of the back, and it is exactly what sideDepth
  // used to be — every part that lands between the sides and stops at the back
  // is still cut to it, so no interior dimension moves. Only the side grew.
  // 'inset': the back sits in a groove a rail-thickness forward of the rear
  // edge, and the rails live in the pocket behind it, housed in the sides.
  // 'rabbet': the back is flush with the rear edge and the rail lives inside.
  const insetBack = box.type.rearScheme === 'inset';
  const backInset = insetBack ? t : 0;
  const sideDepth = r16(box.depth);
  const interiorD = r16(box.depth - backInset - std.backThickness);
  // Two widths, and conflating them is the mistake this split exists to stop.
  // interiorW is the CLEAR distance between the sides — what a shelf sitting on
  // pins has to fit, and what every drawer box width comes off. housedW is for
  // the parts that land in a dado: they run a dado depth further into each side.
  // The clear interior is identical either way, which is why nothing downstream
  // of it moves.
  const interiorW = r16(box.width - 2 * t);
  const housedW = r16(interiorW + 2 * std.dadoDepth);
  // A dado that stops short of the front edge leaves the last stretch of the
  // part unsupported, so the part is notched back to the clear interior there.
  const notch = `notch ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.dadoSetback)}" off both FRONT corners — the dado stops ${fmtIn(std.dadoSetback)}" short of the front edge so nothing shows under the banding`;
  const parts = [];
  const add = (p) => parts.push({ cabinet: cab.id, group: 'carcass', ...p });

  // A wall box has nothing under it, so leaving the bottom bottomRise UP would
  // hang 3/8" of each side below the panel with nothing beneath — feet in the
  // air. Rabbeting the panel's underside at each end keeps the bearing
  // shoulder AND brings the underside level with the sides' bottom edges.
  // Wide ones also carry a doubler laminated to the TOP face, which is sized
  // and machined with the panel as one board.
  const flushBottom = !!box.type.flushBottom;
  // Only where a leveler cannot reach it — a base bottom gets a foot instead.
  const doubled = !box.type.propFromBelow && housedW > std.bottomDoublerMinSpan;
  const bottomT = r16(t + (doubled ? std.bottomDoublerThickness : 0));
  // The dado takes the TONGUE, not the sheet — and the tongue is the one
  // housing on the job cut to a nominal number instead of a calipered one.
  const bottomTongue = flushBottom ? r16(bottomT - std.bottomRise) : bottomT;

  add({ part: 'Side', qty: 2, length: box.height, width: sideDepth, thickness: t, material: boxSheet, grain: 'length',
        note: insetBack
          ? `grain vertical. Every housing on this part is ${fmtIn(std.dadoDepth)}" deep, so it is one cutter height. The bottom's dado is cut to the TONGUE and not to the sheet — ${fmtIn(bottomTongue)}" wide, a nominal number, with its lower cheek ${fmtIn(std.bottomRise)}" up from this part's bottom edge; stopped ${fmtIn(std.dadoSetback)}" short of the front edge; a ${fmtIn(std.backThickness)}"-wide GROOVE for the back, full height, its front wall ${fmtIn(interiorD)}" back from the front edge; and a ${fmtIn(std.dadoDepth)}" x ${fmtIn(t)}" notch along the top edge for the top, run through front to rear; and a ${fmtIn(t)}" x ${fmtIn(std.nailerWidth)}" corner notch off the top rear and the bottom rear for the two rails. The rear ${fmtIn(t)}" of this edge is what lands on the wall, so it is the edge to scribe`
          : `grain vertical; no toe-kick notch — this edge is the bearing surface, landing on the levelers at the front and resting on the ledger at the rear, with the bottom's dado ${fmtIn(std.bottomRise)}" up from it — but the bottom PANEL is rabbeted so its underside finishes level with this edge, not above it. Cut it dead straight: the back's bottom edge and the bottom panel's underside are both in this same plane and land on the ledger too, so all of them have to bear together. Every housing on this part is ${fmtIn(std.dadoDepth)}" deep, so it is one cutter height. The bottom's dado is cut to the TONGUE and not to the sheet — ${fmtIn(bottomTongue)}" wide, a nominal number, with its lower cheek ${fmtIn(std.bottomRise)}" up from this edge; the rest are dados across the inner face to the CALIPERED sheet thickness, all stopped ${fmtIn(std.dadoSetback)}" short of the front edge, plus a ${fmtIn(std.backThickness)}"-wide rabbet full height down the rear edge for the back` });
  add({ part: 'Bottom', qty: 1, length: housedW, width: interiorD, thickness: t, material: boxSheet, grain: 'any',
        note: flushBottom
          ? `${doubled ? `LAMINATE the ${fmtIn(std.bottomDoublerThickness)}" doubler to this panel's TOP face first, proud at the ends, then trim the pair to ${fmtIn(housedW)}" and machine them as one ${fmtIn(bottomT)}" board. ` : ''}Rabbet the UNDERSIDE of each end ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.bottomRise)}", leaving a ${fmtIn(bottomTongue)}" tongue at the TOP — cut the wrong face and it finishes ${fmtIn(std.bottomRise)}" proud of the sides instead of flush. The tongue goes in the dado; the rabbet shoulder bears on the ${fmtIn(std.bottomRise)}" of side below it, and the underside finishes LEVEL with the sides' bottom edges. Rear edge butts the front face of the back.${box.type.hasStretchers ? ' Carries the lowest undermount slide pair.' : ''} ${notch}`
          : `housed in a stopped dado each end, underside ${fmtIn(std.bottomRise)}" UP from the bottom edge of the sides so it bears on the dado's lower cheek; rear edge butts the front face of the back; carries the lowest undermount slide pair. ${notch}` });
  if (doubled) {
    add({ part: 'Bottom doubler', qty: 1, length: housedW, width: interiorD,
          thickness: std.bottomDoublerThickness, material: 'ply-0.25-maple', grain: 'any',
          note: `glued to the TOP face of the bottom, full size, running right out to the ends. Cut both layers proud, glue, then trim and rabbet the pair as one board — that is what keeps the two ends registered. On top so the underside plane never moves and nothing shows from the room; the thicker front edge is behind the door. It takes a pinned ${fmtIn(housedW)}" bottom from about 0.161" of sag to 0.068" after creep` });
  }

  if (box.type.hasStretchers) {
    // Dropped into a notch across the TOP EDGE of each side rather than slid
    // into a stopped dado. Same 1/4" depth, same cut list size, but the
    // housing is open at the top so the part drops straight in and neither
    // stretcher needs a corner notched off. It also takes the last fastener
    // out of both side faces, which is what a box with a finished end needs.
    //
    // Front and rear are separate parts at the same cut size because their
    // notches differ: the front one runs out at the front edge and is covered
    // by the stretcher's own banded edge, the rear one runs on into the back's
    // rabbet and comes out as a single longer cut at the top rear corner.
    add({ part: 'Top stretcher, front', qty: 1, length: housedW, width: std.stretcherWidth, thickness: t, material: boxSheet, grain: 'any',
          note: `drops into a notch in the top edge of each side, ${fmtIn(std.dadoDepth)}" deep x ${fmtIn(t)}" down, flush with the front edge; edge-band its front edge with the side's. Also anchors the countertop` });
    add({ part: 'Top stretcher, rear', qty: 1, length: housedW, width: std.stretcherWidth, thickness: t, material: boxSheet, grain: 'any',
          note: `drops into a notch in the top edge of each side at the rear; its rear edge butts the front face of the back. The notch and the back's rabbet are one ${fmtIn(std.dadoDepth)}"-deep cut ${fmtIn(std.stretcherWidth + std.backThickness)}" long at the top rear corner` });
    // The same part a wall box has, in the same housing, sitting directly
    // UNDER the rear stretcher rather than instead of it. The stretcher stays
    // because it is the figure-8 clip landing and the rear bearing for the
    // butcher block, and a 3/4" edge takes neither.
    //
    // What it buys: the back's top glue line stops being a 3/4" EDGE against a
    // face and becomes a 3 1/2" face against a face, with a brad target to
    // match. It also gives the wall screws something to pass through.
    add({ part: 'Hanging rail', qty: 1, length: housedW, width: std.nailerWidth, thickness: t, material: boxSheet, grain: 'any',
          note: `housed in a dado each end at the top rear, standing on edge hard against the front face of the back, top edge butting the underside of the rear stretcher. Its dado opens into the stretcher's notch, so it is not stopped at the top. No front notch — it never reaches the front. Cut from offcuts if the nest is tight: six ${fmtIn(std.nailerWidth)}" strips is two rips off a drop` });
  }
  if (box.type.hasTop) {
    add({ part: 'Top', qty: 1, length: housedW, width: interiorD, thickness: t, material: boxSheet, grain: 'any',
          note: `drops into a notch in the top edge of each side, ${fmtIn(std.dadoDepth)}" deep x ${fmtIn(t)}" down, finishing flush with the sides' top edges; rear edge butts the front face of the back. NO corner notches — the housing is open at the top, so this part drops straight in and nothing has to be cut off it`
            + (insetBack
              ? `. The notch is a through cut front to rear. Where it crosses the back's groove it takes the top ${fmtIn(t)}" off the groove's two walls, which costs nothing: over that ${fmtIn(t)}" the back's top edge is already sandwiched between this part in front of it and the top rail behind it`
              : '') });
    if (insetBack) {
      // Two rails, both in the pocket BEHIND the back, both housed in the
      // sides. Nothing protrudes into the box. Each one is a corner notch off
      // the side — open at the rear edge and open at the top or bottom edge —
      // which is the same two-sided cut the base stretchers get, not a dado.
      //
      // Two rather than one because with the back held a rail-thickness off
      // the wall, a screw low down has a void behind it. The bottom rail is
      // what gives the low fixing something solid, and it closes the pocket.
      for (const where of ['top', 'bottom']) {
        add({ part: `Hanging rail, ${where}`, qty: 1, length: housedW, width: std.nailerWidth, thickness: t, material: boxSheet, grain: 'any',
              note: `behind the back, in a ${fmtIn(t)}" x ${fmtIn(std.nailerWidth)}" corner notch in each side at the ${where} rear; rear face flush with the sides' rear edges, so it is this part and not the back that lands on the wall. Glued face to face against the back over ${fmtIn(std.nailerWidth)}" x ${fmtIn(housedW)}". ${where === 'top' ? 'This is the one that carries the box' : 'Not carrying weight — it only stops the box leaning out, and it closes the bottom of the pocket'}` });
      }
    } else {
      // Rail inside, hard against the front face of the back. The load still
      // lands in two wood dados; what it costs is a visible ledge.
      add({ part: 'Hanging rail', qty: 1, length: housedW, width: std.nailerWidth, thickness: t, material: boxSheet, grain: 'any',
            note: `housed in a dado each end, inside the top rear and hard against the front face of the back; screws through it and the back into studs. Stands ${fmtIn(t)}" proud of the back, so it shows inside as a ${fmtIn(std.nailerWidth)}" ledge under the top. No notch — it sits at the rear and never reaches the stopped end of the dado` });
    }
  }

  // Grain horizontal on the back — but only if the box height still fits
  // across the sheet. A tall pantry back is 84" and has to run the long way
  // on the sheet, which stands its grain up whether you like it or not.
  // What a sheet really offers across its 48" axis: both factory edges off,
  // less the allowance this part is cut proud by at each end. A back that
  // clears 48" but not this has to run the long way whatever its grain wants.
  const acrossSheet = std.sheetWidth - 2 * std.nestMargin - 2 * allowance(std);
  const backGrain = box.height <= acrossSheet ? 'length' : 'any';
  const backGrainNote = backGrain === 'length'
    ? 'grain horizontal'
    : `grain vertical — at ${box.height}" this panel will not fit across a ${std.sheetWidth}" sheet any other way. Cut proud it needs ${fmtIn(box.height + 2 * allowance(std))}", and both factory edges off a ${std.sheetWidth}" sheet leave ${fmtIn(acrossSheet + 2 * allowance(std))}" to put it in`;
  add({ part: 'Back', qty: 1, length: housedW, width: box.height, thickness: std.backThickness, material: backSheet, grain: backGrain,
        backScheme: insetBack ? 'inset' : 'rabbet',
        note: insetBack
          ? `${backGrainNote}; housed in a ${fmtIn(std.backThickness)}" x ${fmtIn(std.dadoDepth)}" GROOVE in each side, front face ${fmtIn(interiorD)}" back from the front edge. The groove grips both faces, so unlike a rabbeted back this one cannot be pulled out rearward at all and takes no fastener on its side edges — they are glue only, and unreachable once together. There is no order to get wrong: every housing in this box is open perpendicular to the side's inner face, so the box goes together as a sandwich — one side flat, all five parts dropped in, second side lowered on. Fasten it only where the two rails back it up`
          : `${backGrainNote}; housed in a ${fmtIn(std.backThickness)}" x ${fmtIn(std.dadoDepth)}" rabbet in the rear edge of each side, finishing flush at ${fmtIn(box.depth)}" so the sides and the back all land on the wall together. Captured on both edges, so it cannot rack — this is what squares the box; the hanging rail glues and brads to its inner face.${cab.type === 'base' ? ` Its bottom edge is in the same plane as the sides' and BEARS ON THE LEDGER across the full width — cut that edge dead straight or it rocks the box` : ''}` });

  const shelves = cab.shelves ?? 0;
  if (shelves > 0) {
    // Grain runs along the SPAN, and this one is pinned rather than left to
    // the nester. A shelf is the worst-supported panel in the kitchen: four
    // pins, free at the front AND the back, no glue and no housing anywhere.
    // Plywood is much stiffer along its face grain than across it, and at
    // these spans that is the difference between a stiff shelf and a springy
    // one — so it is not a decision a packing algorithm should be making.
    const shelfSpan = r16(interiorW - std.shelfSideClearance);
    const nos = std.shelfNosing;
    const stiffened = shelfSpan > std.shelfStiffenerMinSpan;
    // The nosing takes the place of the front banding AND of part of the ply:
    // the panel is cut narrower by the nosing's thickness so finished depth
    // is unchanged.
    const shelfPlyDepth = r16(interiorD - std.shelfSetback - (stiffened ? nos.thickness : 0));
    add({ part: 'Adjustable shelf', qty: shelves, length: shelfSpan,
          width: shelfPlyDepth, thickness: t, material: boxSheet, grain: 'length',
          note: `grain runs the long way, across the ${fmtIn(shelfSpan)}" span — do not cut one rotated`
            + (stiffened
              ? `. NO front banding: a ${fmtIn(nos.thickness)}" x ${fmtIn(nos.height)}" maple nosing goes there instead, so this panel is cut ${fmtIn(nos.thickness)}" narrower and the finished depth is unchanged`
              : '; edge-band the front edge') });
    if (stiffened) {
      add({ part: 'Shelf nosing', qty: shelves, length: shelfSpan,
            width: nos.height, thickness: nos.thickness,
            material: nos.lumber, kind: 'lumber', grain: 'length',
            note: `solid maple on the shelf's FRONT edge, TOP FLUSH with the shelf so ${fmtIn(nos.height - t)}" hangs below it. The drop is the whole point — a nosing level with the panel adds about 2%, this one roughly doubles the shelf's stiffness. Glue and clamp to the ply edge, then flush-trim the top. It also replaces the iron-on banding on the edge you reach past every day` });
    }
  }

  const { fronts } = frontLayout(cab, std);
  const drawerFronts = fronts.filter((f) => f.kind === 'drawer');
  // Rows, not fronts: two drawers side by side are one row and share a height.
  const drawerRows = drawerFronts.filter((f) => !f.rowContinues).length;

  // Centre partition for a side-by-side drawer row. The inner slide of each
  // drawer has to land on something, and a vertical panel is the something.
  // It stands on the box bottom, carried the same way everything else here is —
  // a stopped dado, which is now the idiom and not new joinery. The dado is
  // also the point: a partition out of true is two drawers that bind, and a
  // dado in the bottom decides its position before the glue is anywhere near
  // it. Nothing to hold square by eye.
  const bays = Math.max(1, ...drawerFronts.map((f) => f.bays || 1));
  if (bays > 1) {
    add({ part: 'Centre partition', qty: bays - 1, length: r16(box.height - t + std.dadoDepth), width: interiorD, thickness: t,
          material: boxSheet, grain: 'length',
          note: `carries the inner slide of each drawer in the ${bays}-wide row; housed in a stopped dado in the box bottom, screwed to the stretchers at the top. `
            + `Notch ${fmtIn(std.dadoDepth)}" x ${fmtIn(std.dadoSetback)}" off the BOTTOM FRONT corner to clear the stopped end of the dado. `
            + (box.type.hasStretchers
                ? `Notch ${fmtIn(t)}" x ${fmtIn(std.nailerWidth)}" off the TOP REAR corner to clear the rear hanging rail — it runs the full interior depth and the rail is in the way. `
                : '')
            + 'Edge-band the front edge' });
  }

  // Undermount slide carriers for stacked drawer rows above the lowest.
  if (drawerRows > 1 && std.drawerMountMethod === 'cleats') {
    add({ part: 'Slide mounting cleat', qty: 2 * (drawerRows - 1) * bays, length: r16(interiorD - 1),
          width: std.drawerMountCleatWidth, thickness: t, material: boxSheet, grain: 'any',
          note: 'one pair per drawer above the lowest row; set flush with the front edge, dead level. Cut these from offcuts — they are the last parts the nester places and the first it will buy a whole sheet for' });
  }

  if (cab.front?.kind === 'blind') {
    const fillerW = cab.front.fillerWidth ?? std.blindCornerFiller;
    const blindW = cab.front.blindWidth ?? std.blindCornerWidth;
    add({ part: 'Blind corner filler', qty: 1, length: box.height, width: fillerW, thickness: t, material: boxSheet, grain: 'length',
          note: `applied to the face on the blind side so the door clears the adjoining run; ${blindW}" of this cabinet is hidden behind it` });
  }

  if (cab.type !== 'wall') {
    // The box is already cut narrower where a finished end panel lands, so the
    // kick runs the full box width and butts the back of the panel.
    add({ part: 'Toe kick skin', qty: 1, length: box.width, width: std.toeKickHeight, thickness: t, material: boxSheet, grain: 'any',
          note: `clips to the levelers, set back ${std.toeKickSetback}"; cut continuous per run where you can` });
  }
  return parts;
}

/**
 * Parts for a diagonal corner base.
 *
 * Footprint is a pentagon: it runs `leg` inches along each wall, both runs
 * stop at the standard finished depth, and the front closes the corner on the
 * diagonal. The bottom is the only part that is not a plain rectangle — it is
 * listed at its bounding box with a note to cut it to the template.
 */
function diagonalCornerParts(cab, box, std, boxSheet, backSheet) {
  const t = std.caseThickness;
  const leg = box.width;
  const sideDepth = r16(box.depth - std.backThickness);
  const finishedDepth = box.depth + std.doorThickness;
  const faceWidth = r16(Math.SQRT2 * (leg - finishedDepth));
  const parts = [];
  const add = (p) => parts.push({ cabinet: cab.id, group: 'carcass', ...p });

  add({ part: 'Corner end panel', qty: 2, length: box.height, width: sideDepth, thickness: t, material: boxSheet, grain: 'length',
        note: `one per wall, standing where each run meets this cabinet at ${fmtLeg(leg)}" from the corner` });
  const cornerBackGrain = box.height <= std.sheetWidth - 2 * std.nestMargin - 2 * allowance(std) ? 'length' : 'any';
  add({ part: 'Corner back', qty: 2, length: r16(leg - t), width: box.height, thickness: std.backThickness, material: backSheet, grain: cornerBackGrain,
        note: `grain ${cornerBackGrain === 'length' ? 'horizontal' : 'vertical (too tall to run across the sheet)'}; one against each wall, they lap at the corner` });
  add({ part: 'Corner bottom', qty: 1, length: r16(leg - t), width: r16(leg - t), thickness: t, material: boxSheet, grain: 'any',
        note: `PENTAGON — cut to a template: ${fmtLeg(leg)}" along each wall, both sides returning ${fmtLeg(box.depth)}", closed by a ${faceWidth}" diagonal` });
  add({ part: 'Corner front stretcher', qty: 1, length: faceWidth, width: std.cornerStretcherWidth, thickness: t, material: boxSheet, grain: 'any',
        note: 'runs along the diagonal under the countertop; mitre both ends' });
  add({ part: 'Corner rear nailer', qty: 2, length: r16(leg - t), width: std.nailerWidth, thickness: t, material: boxSheet, grain: 'any',
        note: 'one per wall at the top rear' });
  add({ part: 'Corner toe kick skin', qty: 1, length: faceWidth, width: std.toeKickHeight, thickness: t, material: boxSheet, grain: 'any',
        note: 'follows the diagonal; mitre into the adjoining runs' });
  return parts;
}
const fmtLeg = (v) => (Math.round(v * 16) / 16).toString();

/**
 * Where the stick cutter's slot sits in the thickness of the frame, and what a
 * panel of a given thickness does once it is in there.
 *
 * One cutter height serves the whole kitchen, so this is a property of the
 * standards rather than of a door. The slot is centred: a 1/4" slot in 3/4"
 * stock leaves a 1/4" wall in front of it and a 1/4" wall behind.
 *
 * A panel seats with its TONGUE in that slot. Where the tongue sits within the
 * panel's own thickness is the only lever available:
 *   - panel 1/4" or thinner: it IS the tongue, so it lands centred, recessed
 *     from both faces, and the back of the door is a shallow tray.
 *   - panel thicker: rabbet the BACK face down to a 1/4" tongue, leaving the
 *     tongue flush with the panel's FRONT. The extra thickness then projects
 *     backwards, and at exactly (doorThickness + slot) / 2 it lands flush with
 *     the back of the frame.
 * Either way the FRONT recess is the groove's front wall and nothing else —
 * panel thickness cannot change it.
 */
export function panelInGroove(thickness, std = STANDARDS) {
  const slot = std.panelGrooveWidth ?? std.doorPanelThickness;
  const frontWall = (std.doorThickness - slot) / 2;
  const tongue = Math.min(thickness, slot);
  const backRecess = r16(std.doorThickness - frontWall - thickness);
  return {
    thickness,
    slot,
    tongue,
    rabbetDepth: r16(thickness - tongue),   // cut off the BACK face, all round
    frontRecess: r16(frontWall),            // the shadow line, same for every panel
    backRecess,                             // 0 = flush with the back of the door
    flushBack: Math.abs(backRecess) < 1e-9,
    proud: backRecess < -1e-9,
    // The one thickness that finishes flush in this groove.
    flushThickness: r16(std.doorThickness - frontWall),
  };
}

/** 5-piece shaker parts for one front (door, drawer front, or false front). */
export function fivePieceParts(front, opt, std, kindLabel, cabId, sheets = {}) {
  // sheets.frame lets one cabinet buy its frame stock differently from the
  // rest — the prototype orders surfaced, the kitchen orders rough.
  const frameMaterial = opt.frameMaterial ? (sheets.frame || opt.frameMaterial) : null;
  const isDrawerish = front.kind !== 'door';
  // front.frameWidth overrides the standard recipe for this one front — all
  // four members, because a front with rails one width and stiles another is
  // not a five-piece front, it is a mistake. Set from cab.front.drawerFrames.
  const override = Number.isFinite(front.frameWidth) ? front.frameWidth : null;
  const stileW = override ?? (isDrawerish ? std.drawerFrontStileWidth : std.doorStileWidth);
  const topRailW = override ?? (isDrawerish ? std.drawerFrontRailWidth : std.doorTopRailWidth);
  const botRailW = override ?? (isDrawerish ? std.drawerFrontRailWidth : std.doorBottomRailWidth);
  const parts = [];
  const warnings = [];
  const n = front.count;

  const g = std.grooveDepth;

  // ---- per-door panel variants -------------------------------------------
  // Two doors of a pair built in different panel stock, to be looked at side by
  // side. Everything about the frame is unchanged: one cope-and-stick setup,
  // identical rails and stiles, identical panel face sizes. The panel is where
  // the two doors part company, and it parts company at the BACK.
  let variants = null;
  if (front.panels?.length) {
    const resolved = front.panels.map((k) => (PANEL_VARIANTS[k] ? { key: k, ...PANEL_VARIANTS[k] } : null));
    const missing = front.panels.filter((k, i) => !resolved[i]);
    if (missing.length) {
      warnings.push(`${cabId} ${kindLabel.toLowerCase()}: no panel variant named ${missing.join(', ')} — known variants are ${Object.keys(PANEL_VARIANTS).join(', ')}`);
    } else if (opt.panelKind !== 'sheet') {
      warnings.push(`${cabId} ${kindLabel.toLowerCase()}: per-door panels only apply to a sheet panel, and ${opt.label.toLowerCase()} uses a ${opt.panelKind} panel — all ${n} built the same`);
    } else if (resolved.length !== n) {
      warnings.push(`${cabId} ${kindLabel.toLowerCase()}: ${resolved.length} panel variant${resolved.length === 1 ? '' : 's'} listed for ${n} door${n === 1 ? '' : 's'} — give one per door or none`);
    } else {
      variants = resolved.map((v) => ({
        key: v.key, label: v.label, short: v.short, sheet: v.sheet, note: v.note,
        ...panelInGroove(v.thickness, std),
      }));
      for (const v of variants) {
        if (v.proud) {
          warnings.push(`${cabId} ${kindLabel.toLowerCase()}: a ${v.thickness}" panel stands ${-v.backRecess}" proud of the back of a ${std.doorThickness}" frame — ${v.flushThickness}" is the thickest that fits flush in this groove`);
        }
        if (v.rabbetDepth > 0 && v.tongue < (std.minGrooveWall ?? 0)) {
          warnings.push(`${cabId} ${kindLabel.toLowerCase()}: a ${v.tongue}" tongue is too thin to carry a panel`);
        }
      }
      // A flat back was asked for and at least one panel cannot give one. Say
      // so here rather than letting the drawing quietly disagree with the ask.
      const cannot = front.back === 'flat' ? variants.filter((v) => !v.flushBack) : [];
      for (const v of cannot) {
        warnings.push(`${cabId} ${kindLabel.toLowerCase()}: a ${v.thickness}" panel cannot be flat-backed in a grooved frame — it finishes ${v.backRecess}" shy of the back. Only ${v.flushThickness}" does, so this one is built with the conventional hollow back`);
      }
    }
  }

  const openW = front.width - 2 * stileW;
  const openH = front.height - topRailW - botRailW;
  const railLen = r16(openW + 2 * g);

  // Wide rails on a short front can leave no opening at all. Say so here
  // rather than cutting a negative panel.
  if (openH <= 0 || openW <= 0) {
    warnings.push(`${cabId} ${kindLabel.toLowerCase()}: ${stileW}" rails and stiles leave no panel opening in a ${front.width}" x ${front.height}" front`);
  }

  if (frameMaterial) {
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} stile`, qty: 2 * n,
      length: front.height, width: stileW, thickness: std.doorThickness,
      material: frameMaterial, kind: 'lumber', grain: 'length',
      note: 'full front height; stick-cut the inside edge'
        + (variants ? `. One cutter setting for both doors — the panels differ, the frames do not` : '') });
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} top rail`, qty: n,
      length: railLen, width: topRailW, thickness: std.doorThickness,
      material: frameMaterial, kind: 'lumber', grain: 'length',
      note: `includes 2 x ${g}" cope tongues` });
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} bottom rail`, qty: n,
      length: railLen, width: botRailW, thickness: std.doorThickness,
      material: frameMaterial, kind: 'lumber', grain: 'length',
      note: `includes 2 x ${g}" cope tongues` });
  } else {
    // All-plywood: rails and stiles cut from sheet stock, stub-tongued and
    // doweled, every exposed edge banded.
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} stile`, qty: 2 * n,
      length: front.height, width: stileW, thickness: std.doorThickness,
      material: 'ply-0.75-maple', kind: 'sheet', grain: 'length',
      note: 'grain vertical; band the outer edge' });
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} top rail`, qty: n,
      length: railLen, width: topRailW, thickness: std.doorThickness,
      material: 'ply-0.75-maple', kind: 'sheet', grain: 'length',
      note: 'short grain — glue + dowels, handle gently until assembled' });
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} bottom rail`, qty: n,
      length: railLen, width: botRailW, thickness: std.doorThickness,
      material: 'ply-0.75-maple', kind: 'sheet', grain: 'length',
      note: 'short grain — glue + dowels, handle gently until assembled' });
  }

  // Panel
  const gap = std[opt.panelGapKey] ?? std.panelGap;
  const heightGap = opt.panelKind === 'lumber' ? std.panelGap : gap;
  const panelW = r16(openW + 2 * g - gap);
  const panelH = r16(openH + 2 * g - heightGap);

  // Grain runs the long way on a panel: vertical on a tall door panel,
  // horizontal on the wide short panel of a drawer front.
  const panelGrainHorizontal = panelW > panelH;
  const pLen = panelGrainHorizontal ? panelW : panelH;
  const pWid = panelGrainHorizontal ? panelH : panelW;
  const grainDir = panelGrainHorizontal ? 'grain horizontal' : 'grain vertical';

  if (variants) {
    // One row per door, because the two doors of this pair are not the same
    // door. Same face size, same groove, same front. They differ at the back.
    variants.forEach((v, i) => {
      // "left"/"right" only means something when there is a pair to be on a
      // side of; a single front is named by what it is.
      const where = n === 2 ? `${i === 0 ? 'left' : 'right'} ${front.kind}. ` : '';
      parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} panel, ${v.short}`, qty: 1,
        length: pLen, width: pWid, thickness: v.thickness,
        material: v.sheet, kind: 'sheet', grain: 'length',
        variant: v.key,
        note: `${grainDir}; ${where}`
          + (v.rabbetDepth > 0
            ? `Rabbet the BACK face all round, ${v.rabbetDepth}" deep x ${g}" wide, leaving a ${v.tongue}" tongue flush with the FRONT. `
              + `Tongue seats in the same groove; the panel finishes flush with the back of the frame`
            : `No rabbet — it is its own ${v.tongue}" tongue. Floats in the groove, recessed ${v.backRecess}" from the back of the frame`) });
    });
  } else if (opt.panelKind === 'sheet') {
    const fit = panelInGroove(opt.panelThickness, std);
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} panel`, qty: n,
      length: pLen, width: pWid, thickness: opt.panelThickness,
      material: opt.panelSheet, kind: 'sheet', grain: 'length',
      note: `${grainDir}; `
        + (fit.rabbetDepth > 0
          ? `rabbet the BACK face all round, ${fit.rabbetDepth}" deep, to a ${fit.tongue}" tongue flush with the FRONT`
          : 'floats in the groove — plywood, so it may be glued if you prefer') });
  } else if (opt.panelKind === 'lumber') {
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} panel (glued up)`, qty: n,
      length: pLen, width: pWid, thickness: opt.panelThickness,
      material: opt.panelLumber, kind: 'lumber', grain: 'length',
      note: `${grainDir}; glue up then flatten. MUST float — ${gap}" total clearance across the grain, use space balls` });
  } else {
    parts.push({ cabinet: cabId, group: 'door', part: `${kindLabel} panel`, qty: n,
      length: pLen, width: pWid, thickness: std.doorPanelThickness,
      material: sheets.panel || 'ply-0.25-maple', kind: 'sheet', grain: 'length',
      note: `${grainDir}; floats in the groove` });
  }

  if (panelW < std.minPanelDimension || panelH < std.minPanelDimension) {
    warnings.push(`${cabId} ${kindLabel.toLowerCase()} panel is ${panelW}" x ${panelH}" — under ${std.minPanelDimension}", a slab front would look better here`);
  }

  // Edge banding for the all-plywood option: door perimeter + panel opening.
  let edgeBandLf = 0;
  if (!frameMaterial) {
    const perim = 2 * (front.width + front.height);
    const inner = 2 * (openW + openH);
    edgeBandLf = ((perim + inner) * n) / 12;
  }
  const fit = panelInGroove(
    opt.panelKind === 'sheet' ? opt.panelThickness : (opt.panelThickness ?? std.doorPanelThickness), std);
  return { parts, warnings, edgeBandLf, openW, openH, stileW, topRailW, botRailW, panelW, panelH,
           groove: { slot: fit.slot, depth: g, frontRecess: fit.frontRecess, flushThickness: fit.flushThickness },
           flatBack: variants ? variants.every((v) => v.flushBack) : fit.flushBack,
           variants };
}

/**
 * A flat-panel front: one rectangle of 3/4" ply, four banded edges.
 *
 * There is no frame, so there is nothing to cope and stick, no groove, no
 * panel and no hardwood. That makes it the cheapest and fastest front in the
 * plan and the only one with no joinery at all — the whole of its difficulty
 * is in the banding and in the fact that an unbroken 3/4" face shows every
 * ripple in the sheet.
 *
 * It returns the same shape fivePieceParts does, with the frame geometry left
 * null rather than zeroed: a caller asking for stileW on a front that has no
 * stiles should get nothing back and say so, not get a 0 it can draw.
 */
export function slabFrontParts(front, std, kindLabel, cabId, sheets = {}) {
  const n = front.count;
  const t = std.doorThickness;
  const solid = (std.flatPanelStock ?? 'hardwood') === 'hardwood';
  const material = solid
    ? (sheets.frame || 'maple-4-4')
    : (sheets.slab || sheets.box || 'ply-0.75-maple');
  // Grain runs the long way, which on every drawer front in this kitchen is
  // side to side. Pinned, not left free: a rotated slab beside an unrotated
  // one is the most obvious mismatch in the room.
  const horizontal = front.width >= front.height;
  const warnings = [];
  // In hardwood these are SINGLE-BOARD fronts, and that is the whole reason
  // solid is affordable here: at 6"-odd tall there is no glue-up, no
  // flattening and no jointer. Say so on the part, and say it loudly if a
  // front ever grows past what one board can give.
  const roughHeight = front.height + 2 * (std.cutAllowance ?? 0);
  if (solid && roughHeight > (std.widestBoard ?? 9.25)) {
    warnings.push(`${cabId} ${kindLabel.toLowerCase()}: a ${fmtIn(front.height)}" flat front needs ${fmtIn(roughHeight)}" of board width with the allowance on — past the widest stock on the list, so this one is a glue-up, not a single board`);
  }
  const parts = [{
    cabinet: cabId, group: 'door', part: `${kindLabel} (flat panel)`, qty: n,
    length: horizontal ? front.width : front.height,
    width: horizontal ? front.height : front.width,
    thickness: t, material, kind: solid ? 'lumber' : 'sheet',
    grain: 'length',
    note: `flat panel — one piece, no frame and no joinery. Grain ${horizontal ? 'horizontal' : 'vertical'}, the long way. `
      + (solid
        ? `ONE board, no glue-up: rip to ${fmtIn(roughHeight)}" rough height, crosscut to length, then mill to the finished face. Ease the arris; the edges are solid and take paint without banding`
        : `Band all four edges`)
      + `. Face size is the finished front: ${fmtIn(front.width)}" × ${fmtIn(front.height)}", `
      + `so the reveals are cut here and there is no frame to take them out of later`,
  }];
  // Every edge of a ply slab is exposed — it is the only front where that is
  // true. A solid one has no banding at all.
  const edgeBandLf = solid ? 0 : (2 * (front.width + front.height) * n) / 12;
  return {
    parts, warnings, edgeBandLf, slab: true,
    openW: null, openH: null, stileW: null, topRailW: null, botRailW: null,
    panelW: null, panelH: null, groove: null, flatBack: true, variants: null,
  };
}

/** Drawer box parts, sized to the undermount formula. */
export function drawerBoxParts(cab, front, std = STANDARDS, drawerSheet = 'ply-0.5-maple', panelSheet = 'ply-0.25-maple', name = null) {
  const box = cabinetBox(cab, std);
  // A drawer in a side-by-side row runs in a bay, not in the whole cabinet:
  // the interior less the partitions, split between the bays.
  const bays = Math.max(1, front.bays || 1);
  const interiorW = (box.width - 2 * std.caseThickness - (bays - 1) * std.caseThickness) / bays;
  // The deduction is a clearance, not an allowance: take the exact figure and
  // round DOWN to the nearest 1/16 so the box never ends up over width.
  const boxWExact = interiorW - fromMm(std.slideClearanceMm);
  const boxW = f16(boxWExact);
  const boxD = cab.slideLength ?? std.slideLength;
  const boxH = Math.max(r8(front.height - std.drawerBoxHeightDeduction), std.drawerBoxMinHeight);
  const t = std.drawerBoxThickness;
  const bt = std.drawerBottomThickness;
  // The groove is cut to the TONGUE, not to the panel: a bottom thicker than
  // the tongue gets rabbeted on its top face, which keeps the same groove
  // setup and leaves the underside of the bottom in one plane.
  const tongue = Math.min(std.drawerBottomTongue ?? bt, bt);
  const grooveD = 0.25;
  // Locking rabbet at all four corners. The tongue's thickness is the dado's
  // width — one cutter sets both — and the lip is whatever the sheet has left
  // over it, which is why the dado's fence setting comes off a calipered sheet
  // and not off the nominal 1/2".
  const jt = std.drawerJointTongue ?? t / 2;
  const jd = std.drawerJointDepth ?? std.dadoDepth ?? 0.25;
  const lip = r16(t - jt);
  // A bottom the same thickness as the sides comes off the same sheet.
  const bottomSheet = bt === t ? drawerSheet : panelSheet;
  const warnings = [];

  const who = name || `drawer ${front.index + 1}`;
  // Clear depth in FRONT of the back, which is what a slide actually has to
  // fit in. An inset back puts a rail-thickness between it and the rear edge,
  // so this cannot be box.depth - backThickness: that reads 3/4" long on any
  // box whose rearScheme is 'inset' and the guard would miss a real collision.
  const insetBack = box.type.rearScheme === 'inset';
  const interiorD = box.depth - (insetBack ? std.caseThickness : 0) - std.backThickness;
  if (interiorD < boxD + 0.75) {
    warnings.push(`${cab.id} ${who}: ${boxD}" slide needs ~${r16(boxD + 0.75)}" interior depth, box has ${r16(interiorD)}"`);
  }
  if (boxW <= 6) warnings.push(`${cab.id} ${who}: box only ${boxW}" wide`);
  if (boxW > 36) warnings.push(`${cab.id} ${who}: ${boxW}" wide — check the slide load rating`);
  // The lip is the half of the locking rabbet that does the locking. Too thin
  // and it is a wall of end grain the tongue splits off the first time the
  // drawer is pulled hard; gone entirely and the joint is a plain rabbet.
  if (lip <= 0) {
    warnings.push(`${cab.id} ${who}: a ${fmtIn(jt)}" tongue in ${fmtIn(t)}" ply leaves no lip at all — the locking rabbet needs the tongue thinner than the sheet`);
  } else if (lip < 0.1875) {
    warnings.push(`${cab.id} ${who}: locking rabbet lip is only ${fmtIn(lip)}" — thin for ${fmtIn(t)}" ply; drop drawerJointTongue or accept it will want careful clamping`);
  }

  // The four sides of a drawer box are the most-looked-at plywood in a
  // kitchen — you open it every day. Grain runs horizontally on all four so
  // the box reads as one band; a side rotated 90 degrees by the nester to save
  // a few square inches is obvious once it is assembled.
  //
  // The bottom is different: grain runs the LONG way across the panel, because
  // on a wide drawer the long span is side to side, not front to back. Same
  // rule the shaker panels follow.
  const bFB = r16(boxD - 2 * t + 2 * grooveD);          // front to back
  const bSS = r16(boxW - 2 * t + 2 * grooveD);          // side to side
  const bottomGrainAcross = bSS > bFB;
  const label = name ? name[0].toUpperCase() + name.slice(1) : `Drawer ${front.index + 1}`;
  const parts = [
    { cabinet: cab.id, group: 'drawer', part: `${label} side`, qty: 2,
      length: boxD, width: boxH, thickness: t, material: drawerSheet, kind: 'sheet', grain: 'length',
      note: `grain horizontal; depth must equal the ${boxD}" nominal slide length exactly. `
        + `LOCKING RABBET both ends: a ${fmtIn(jt)}" x ${fmtIn(jd)}" dado across the INNER face at each end, its far shoulder one calipered sheet thickness in, leaving a ${fmtIn(lip)}" lip of side over the front's rabbet. Through dado — it runs out at both edges and the full-height tongue fills it` },
    { cabinet: cab.id, group: 'drawer', part: `${label} front/back`, qty: 2,
      length: r16(boxW - 2 * t + 2 * jd), width: boxH, thickness: t, material: drawerSheet, kind: 'sheet', grain: 'length',
      note: `grain horizontal, matching the sides; notch the back for the undermount locking devices. `
        + `Length includes a ${fmtIn(jd)}" tongue at EACH end — ${fmtIn(r16(boxW - 2 * t))}" between the sides plus the two tongues. Rabbet each end on the OUTER face, ${fmtIn(lip)}" x ${fmtIn(jd)}", down to a ${fmtIn(jt)}" tongue at the inner face; rabbet the inner face instead and the box goes together inside out` },
    { cabinet: cab.id, group: 'drawer', part: `${label} bottom`, qty: 1,
      length: bottomGrainAcross ? bSS : bFB, width: bottomGrainAcross ? bFB : bSS, thickness: bt,
      material: bottomSheet, kind: 'sheet', grain: 'length',
      note: (tongue < bt
        ? `${fmtIn(bt)}" panel, rabbeted on its TOP face all round to a ${fmtIn(tongue)}" tongue; the tongue sits in the same ${fmtIn(grooveD)}" groove, 1/2" up from the bottom edge, so the underside stays flush with the groove shoulder`
        : `captured in ${fmtIn(grooveD)}" grooves, 1/2" up from the bottom edge`)
        + `. Grain runs ${bottomGrainAcross ? 'side to side' : 'front to back'} — the long way across the span` },
  ];
  return { parts, warnings, boxW, boxWExact, boxD, boxH, bays, interiorW: r16(interiorW) };
}

/**
 * What to call one drawer front.
 *
 * Down a stack they are numbered. Across a row they are placed, because "left"
 * and "right" is how you will actually refer to two drawers sitting next to
 * each other — and because a number would have to mean position in the row in
 * one place and position in the stack in another.
 */
function drawerFrontLabel(front, fronts) {
  const bays = front.bays || 1;
  if (bays === 1) {
    const rows = fronts.filter((f) => f.kind === 'drawer' && !f.rowContinues).length;
    return rows > 1 ? `Drawer ${front.index + 1} front` : 'Drawer front';
  }
  const side = bays === 2 ? ['Left', 'Right'][front.pos] : `Drawer ${front.pos + 1} of ${bays} across`;
  return bays === 2 ? `${side} drawer front` : `${side} front`;
}

/** Everything for one cabinet under one door option. */
export function cabinetSpec(cab, optionKey, std = STANDARDS, sheets = {}) {
  const opt = DOOR_OPTIONS[optionKey];
  const box = cabinetBox(cab, std);
  const { fronts, warnings: layoutWarnings } = frontLayout(cab, std);
  const warnings = [...layoutWarnings.map((w) => `${cab.id}: ${w}`)];

  const parts = carcassParts(cab, std, sheets.box, sheets.back);
  const fronted = [];
  let edgeBandLf = 0;
  let doorCount = 0;
  let drawerCount = 0;

  for (const front of fronts) {
    const label = front.kind === 'door' ? 'Door'
      : front.kind === 'drawer' ? drawerFrontLabel(front, fronts)
      : 'False front';
    const fp = front.build === 'slab'
      ? slabFrontParts(front, std, label, cab.id, sheets)
      : fivePieceParts(front, opt, std, label, cab.id, sheets);
    parts.push(...fp.parts);
    warnings.push(...fp.warnings);
    edgeBandLf += fp.edgeBandLf;

    // A slab has no frame geometry at all. Null, not zeroes: everything that
    // reads geometry already guards for its absence, and a zero would draw.
    const entry = { ...front, label, geometry: fp.slab ? null
      : { openW: fp.openW, openH: fp.openH, stileW: fp.stileW, topRailW: fp.topRailW, botRailW: fp.botRailW, panelW: fp.panelW, panelH: fp.panelH, flatBack: fp.flatBack, groove: fp.groove } };
    if (fp.variants) entry.variants = fp.variants;

    if (front.kind === 'door') doorCount += front.count;
    if (front.kind === 'drawer') {
      drawerCount += 1;
      const db = drawerBoxParts(cab, front, std, sheets.drawer, sheets.panel, label.replace(/ front$/, ''));
      parts.push(...db.parts);
      warnings.push(...db.warnings);
      entry.drawerBox = { width: db.boxW, widthExact: db.boxWExact, depth: db.boxD, height: db.boxH };
    }
    fronted.push(entry);
  }

  // Edge banding on exposed box edges: front edges of sides/bottom/shelves.
  const frontEdgeLf = (2 * box.height + box.width + (cab.shelves ?? 0) * box.width) / 12;
  edgeBandLf += cab.exposedEnds ? frontEdgeLf : frontEdgeLf * 0.5;

  const hardware = cabinetHardware(cab, fronted, std);
  const finishArea = fronted.reduce((s, f) => s + f.width * f.height * f.count, 0) / 144;

  return { cabinet: cab, box, fronts: fronted, parts, hardware, warnings, edgeBandLf, doorCount, drawerCount,
           frontFinishSqFt: Math.round(finishArea * 100) / 100 };
}

export function cabinetHardware(cab, fronts, std = STANDARDS) {
  const hw = {};
  const bump = (k, n) => { hw[k] = (hw[k] || 0) + n; };
  for (const f of fronts) {
    if (f.kind === 'door') {
      bump('hinge-euro-softclose', f.count * (f.height >= 40 ? std.hingesPerDoorOver40 : std.hingesPerDoorUnder40));
      bump('pull-4in', f.count);
    } else if (f.kind === 'drawer') {
      bump('slide-undermount-21', 1);
      bump('drawer-lock-device', 1);
      bump('pull-4in', f.width >= 30 ? 2 : 1);
    }
  }
  if (cab.type !== 'wall') {
    bump('leveler', std.levelersPerCabinetFront);
    // One more under the middle of a wide bottom. Measured on the bottom's
    // own span, not the nominal cabinet width, because fillers and end
    // panels have already taken width out of several boxes.
    const box = cabinetBox(cab, std);
    const bottomSpan = r16(box.width - 2 * std.caseThickness + 2 * std.dadoDepth);
    if (!box.type.diagonal && bottomSpan > std.centreLevelerMinSpan) bump('leveler', 1);
  }
  if (cab.shelves) bump('shelf-pin', cab.shelves * 4);
  if (cab.type === 'corner' && cab.susan) bump(cab.susan, 1);
  return hw;
}

/**
 * Group a parts list into printable cut lists by material and thickness.
 *
 * Every row carries TWO sizes. `length`/`width` are the finished part — what
 * the box is built to and what every interior, housing and slide length in
 * this plan is computed from. `roughLength`/`roughWidth` are the same part
 * plus std.cutAllowance on all four sides, which is what you mark on the sheet
 * and what the nesting diagrams and the sheet count are counted off. Cut the
 * rough number first, trim to the finished number second.
 */
export function groupCutList(parts, std = STANDARDS) {
  const groups = new Map();
  for (const p of parts) {
    const key = `${p.material}`;
    if (!groups.has(key)) groups.set(key, new Map());
    const inner = groups.get(key);
    // Collapse identical parts across cabinets, keeping the cabinet list.
    const sig = `${p.part}|${p.length}|${p.width}|${p.thickness}`;
    if (!inner.has(sig)) {
      const rough = roughSize(p, std);
      inner.set(sig, { part: p.part, length: p.length, width: p.width, thickness: p.thickness,
                       roughLength: rough.length, roughWidth: rough.width,
                       material: p.material, grain: p.grain, note: p.note, qty: 0, cabinets: [] });
    }
    const row = inner.get(sig);
    row.qty += p.qty;
    if (p.cabinet && !row.cabinets.includes(p.cabinet)) row.cabinets.push(p.cabinet);
  }
  const out = {};
  for (const [material, inner] of groups) {
    out[material] = [...inner.values()].sort(
      (a, b) => b.length * b.width - a.length * a.width || a.part.localeCompare(b.part)
    );
  }
  return out;
}

/**
 * Lay the fronts out on a cabinet face: stack them from the top of the box
 * down, and place each door of a pair side by side. Used by both the cabinet
 * detail drawings and the wall elevations, so the two always agree.
 */
export function frontsWithFaces(spec, std = STANDARDS) {
  let cursor = spec.box.height - std.revealTop;
  return spec.fronts.map((fr) => {
    const top = cursor;
    // A front flagged rowContinues shares its line with the next one, so the
    // cursor stays put until the last front of the row has been placed.
    cursor -= fr.rowContinues ? 0 : fr.height + std.revealBetweenFronts;
    const totalW = fr.count === 2 ? fr.width * 2 + std.revealCenter : fr.width;
    // A blind corner's door sits at one end, not centred on the box.
    const startX = fr.align === 'explicit' ? fr.startX : (spec.box.width - totalW) / 2;
    const faces = [];
    for (let i = 0; i < fr.count; i++) {
      // Each face carries its own panel variant where the doors of a pair are
      // built differently, so a drawing can label left and right correctly.
      faces.push({ x: startX + i * (fr.width + std.revealCenter), width: fr.width,
                   variant: fr.variants?.[i] || null });
    }
    return { ...fr, top, faces };
  });
}

/**
 * Filler strips for the gaps between cabinets, runs and appliances.
 *
 * A filler is a layout part, not a cabinet part: the gap is a property of what
 * sits either side of it on the wall, so nothing inside cabinetSpec can see
 * one. Each is cut to the gap and runs the full height of the fronts beside
 * it, so its face lands in the same plane and its ends line up with theirs.
 *
 * Three things deliberately do NOT produce a filler:
 *   - a leading or trailing gap at an inside corner. That is a corner
 *     reservation for the return run, not a strip of wood.
 *   - a gap under a wall opening. The run stops at the window because the
 *     window is there.
 *   - a gap wider than std.maxFillerWidth. That is a missing cabinet or an
 *     appliance slot nobody declared, and it comes back as a warning instead.
 *
 * Returns the parts plus a description of each gap, so the site can say where
 * every strip goes rather than just listing a width.
 */

// Appliances that own a slot in a run, by the tier whose run they interrupt.
// A sink or a cooktop drops into a cabinet, so neither interrupts anything.
const APPLIANCE_TIER = {
  range: 'base', fridge: 'base', dishwasher: 'base', 'wall-oven': 'base',
  hood: 'wall', microwave: 'wall',
};

/** The height band a tier's boxes occupy, for testing against an opening. */
function tierBand(tier, std) {
  if (tier === 'wall') {
    const bottom = std.counterHeight + std.backsplashGap;
    return { bottom, top: bottom + std.wallBoxHeight };
  }
  const height = tier === 'tall' ? std.tallBoxHeight : std.baseBoxHeight;
  return { bottom: std.toeKickHeight, top: std.toeKickHeight + height };
}

export function fillerParts(kitchen, optionKey, std = STANDARDS, sheets = {}) {
  const opt = DOOR_OPTIONS[optionKey] || DOOR_OPTIONS['hw-frame-ply-panel'];
  const boxSheet = sheets.box || 'ply-0.75-maple';
  // Same stock as the fronts, so the strip takes the finish the same way and
  // what you see from the room is a face, not a sheet edge.
  const material = opt.frameMaterial || boxSheet;
  const fromSheet = !opt.frameMaterial;
  const maxW = std.maxFillerWidth ?? 4;

  const parts = [];
  const fillers = [];
  const warnings = [];
  let edgeBandLf = 0;
  // A filler face is sprayed with the fronts, so it belongs in the finish area.
  let faceSqFt = 0;

  for (const wall of kitchen.walls || []) {
    // A diagonal corner cabinet stands in both runs it touches.
    const placed = [];
    for (const c of kitchen.cabinets || []) {
      const tier = c.type === 'corner' ? 'base' : c.type;
      if (c.wall === wall.id) placed.push({ id: c.id, tier, start: c.position, end: c.position + c.width });
      else if (c.corner?.wall === wall.id) placed.push({ id: c.id, tier, start: c.corner.position, end: c.corner.position + c.width, secondLeg: true });
    }
    for (const a of kitchen.appliances || []) {
      const tier = APPLIANCE_TIER[a.kind];
      if (!tier || a.wall !== wall.id) continue;
      placed.push({ id: a.id || a.kind, tier, start: a.position, end: a.position + a.width, appliance: true });
    }

    for (const tier of ['base', 'wall', 'tall']) {
      const run = placed.filter((p) => p.tier === tier).sort((a, b) => a.start - b.start);
      for (let i = 1; i < run.length; i++) {
        const left = run[i - 1];
        const right = run[i];
        const gap = r16(right.start - left.end);
        if (gap < 1 / 16) continue;

        // The run stops for a window, not for a filler — but only where the
        // window is actually in the way. A sill 46 1/2" up interrupts the wall
        // cabinets and has nothing to do with the base run beneath it, so the
        // opening has to overlap this tier vertically as well as along the wall.
        const band = tierBand(tier, std);
        const underOpening = (wall.openings || []).some((o) => {
          const spansGap = o.start <= left.end + 0.01 && o.start + o.width >= right.start - 0.01;
          const bottom = o.sillHeight ?? 0;
          const top = o.headHeight ?? (wall.height ?? std.ceilingHeight);
          return spansGap && bottom < band.top - 0.01 && top > band.bottom + 0.01;
        });
        if (underOpening) continue;

        if (gap > maxW) {
          warnings.push(`${wall.id}: ${gap}" of ${tier} run is unaccounted for between ${left.id} and ${right.id} — too wide for a filler at ${maxW}"; it is a missing cabinet or an undeclared appliance slot`);
          continue;
        }

        const height = tier === 'wall' ? std.wallBoxHeight : tier === 'tall' ? std.tallBoxHeight : std.baseBoxHeight;
        const length = r16(height - std.revealTop - std.revealBottom);
        const onThisWall = fillers.filter((f) => f.wall === wall.id).length + 1;
        const id = `FIL-${wall.id}-${onThisWall}`;
        const appliance = left.appliance ? left : right.appliance ? right : null;
        const carrier = left.appliance ? right : left;
        const why = appliance
          ? `holds ${appliance.id} to its ${r16(appliance.end - appliance.start)}" slot and gives ${carrier.id} its door swing clear of it`
          : `closes the two runs on each other`;
        const note = `${id}: between ${left.id} and ${right.id} on ${wall.id} — ${why}. Cut to the gap; nothing here scribes to a wall. Glue and screw it to ${carrier.id}'s side from inside the box, flush with the front edge${fromSheet ? ', and band the face that shows' : ''}. Finish it with the fronts, not after them`;

        // Attributed to the cabinet it is screwed to, so it prints beside that
        // cabinet's parts rather than under an id that appears nowhere else.
        parts.push({ part: 'Filler strip', qty: 1, length, width: gap, thickness: std.doorThickness,
                     material, grain: 'length', cabinet: carrier.id, note });
        if (fromSheet) edgeBandLf += length / 12;
        faceSqFt += (gap * length) / 144;
        fillers.push({ id, wall: wall.id, tier, between: [left.id, right.id], carrier: carrier.id,
                       width: gap, height: length, at: left.end, material });
      }
    }
  }

  return { parts, fillers, warnings,
           edgeBandLf: Math.round(edgeBandLf * 100) / 100,
           faceSqFt: Math.round(faceSqFt * 100) / 100 };
}


/**
 * Every cabinet end that the room can see, and what kind of panel it needs.
 *
 * Two kinds, because the bottom of the end behaves differently:
 *
 *   'run-end'  the run simply stops — an open wall end with no inside corner.
 *              Nothing is beside it, so the panel goes to the floor and the
 *              toe kick butts the back of it.
 *   'flank'    the end is tight against an appliance slot. The appliance
 *              stands on the floor and fills the bay, so the panel covers the
 *              box only; below it the kick recess is behind the appliance.
 *
 * An end with a gap in front of it needs no panel: a filler is already there
 * and is cut from the same stock and sprayed with the same fronts.
 *
 * Every panel's thickness comes OUT OF ITS CABINET, never out of the opening
 * beside it. An appliance bay is sized by the appliance — stealing 3/4" from a
 * 36" range slot is the one mistake here you cannot fix at install.
 */
export function finishedEndPlan(kitchen, std = STANDARDS) {
  const t = std.caseThickness;
  const plan = new Map();
  const at = (id) => {
    if (!plan.has(id)) plan.set(id, { ends: [], widthLoss: 0 });
    return plan.get(id);
  };

  for (const wall of kitchen.walls || []) {
    const occupants = [];
    for (const c of kitchen.cabinets || []) {
      const tier = c.type === 'corner' ? 'base' : c.type;
      if (c.wall === wall.id) occupants.push({ id: c.id, tier, start: c.position, end: c.position + c.width, cabinet: true });
      else if (c.corner?.wall === wall.id) occupants.push({ id: c.id, tier, start: c.corner.position, end: c.corner.position + c.width, cabinet: true, secondLeg: true });
    }
    for (const a of kitchen.appliances || []) {
      const tier = APPLIANCE_TIER[a.kind];
      if (!tier || a.wall !== wall.id) continue;
      occupants.push({ id: a.id || a.kind, tier, start: a.position, end: a.position + a.width, appliance: true, kind: a.kind });
    }

    for (const tier of ['base', 'wall', 'tall']) {
      const run = occupants.filter((o) => o.tier === tier).sort((a, b) => a.start - b.start);
      for (let i = 0; i < run.length; i++) {
        const o = run[i];
        if (!o.cabinet) continue;
        const prev = run[i - 1];
        const next = run[i + 1];

        // The run stops here and the room is beyond it.
        if (Math.abs(o.start) < 0.01 && !wall.insideCornerAtStart) {
          at(o.id).ends.push({ side: 'left', kind: 'run-end', wall: wall.id, tier });
        }
        if (Math.abs(o.end - (wall.length ?? 0)) < 0.01 && !wall.insideCornerAtEnd) {
          at(o.id).ends.push({ side: 'right', kind: 'run-end', wall: wall.id, tier });
        }
        // Tight against an appliance slot. A gap means a filler is there.
        if (prev?.appliance && Math.abs(o.start - prev.end) < 1 / 16) {
          at(o.id).ends.push({ side: 'left', kind: 'flank', wall: wall.id, tier, against: prev.id, slot: r16(prev.end - prev.start) });
        }
        if (next?.appliance && Math.abs(next.start - o.end) < 1 / 16) {
          at(o.id).ends.push({ side: 'right', kind: 'flank', wall: wall.id, tier, against: next.id, slot: r16(next.end - next.start) });
        }
      }
    }
  }

  for (const entry of plan.values()) entry.widthLoss = r16(entry.ends.length * t);
  return plan;
}

/**
 * Finished end panel parts.
 *
 * Run-end panels go full height to the floor rather than skinning the box: a
 * toe-kick recess that wraps around an open end is the detail that makes a
 * kitchen look site-built. Every panel comes forward the thickness of a door
 * so its face is flush with the fronts, and all of them are cut from
 * the same 3/4" maple ply the boxes are cut from. They used to be a separate
 * sheet took neither paint nor stain without a fight.
 */
export function endPanelParts(kitchen, optionKey, std = STANDARDS, sheets = {}) {
  const t = std.caseThickness;
  const material = sheets.endPanel || 'ply-0.75-maple';
  const plan = finishedEndPlan(kitchen, std);

  const parts = [];
  const panels = [];
  const warnings = [];
  let edgeBandLf = 0;
  let faceSqFt = 0;

  for (const cab of kitchen.cabinets || []) {
    const entry = plan.get(cab.id);
    if (!entry) {
      if (cab.exposedEnds) warnings.push(`${cab.id} is marked exposedEnds but no end of it is open to the room — no finished end panel is cut for it`);
      continue;
    }
    // A diagonal corner pays for a panel in tray diameter: the leg gets
    // shorter, and the largest susan that fits is a function of the leg.
    if (cab.type === 'corner' && cab.susan) {
      const was = susanForWidth(cab.width, std);
      const now = susanForWidth(r16(cab.width - entry.widthLoss), std);
      if (was !== now) {
        warnings.push(`${cab.id}: the ${entry.widthLoss}" the end panel takes off the ${cab.width}" leg drops the largest tray that fits from ${was || 'none'} to ${now || 'none'} — the declared susan is ${cab.susan}. The appliance beside it covers that leg end completely, so this is the one panel worth skipping`);
      }
    }
    // Box geometry at the DECLARED width; the panels are what the cut width
    // gives up, so they are sized off the box they stand beside.
    const box = cabinetBox(cab, std);
    const depth = r16(box.depth + std.doorThickness);
    const toFloor = cab.type !== 'wall';

    for (const end of entry.ends) {
      const height = end.kind === 'run-end' && toFloor ? r16(box.height + std.toeKickHeight) : box.height;
      const note = end.kind === 'run-end'
        ? `${cab.id} ${end.side} end, open to the room on ${end.wall}${toFloor ? ` — runs to the floor (${std.toeKickHeight}" kick + ${box.height}" box) so nothing shows at the end` : ''}`
        : `${cab.id} ${end.side} end, against ${end.against} on ${end.wall} — box height only; the ${end.slot}" slot keeps its full width and the kick recess below is behind the appliance`;
      parts.push({ part: 'Finished end panel', qty: 1, length: height, width: depth, thickness: t,
                   material, grain: 'length', cabinet: cab.id,
                   note: `${note}. Comes ${std.doorThickness}" past the box so its face is flush with the fronts; the ${t}" it occupies is cut off the box, not off the opening. Unfinished ply: it sprays with the fronts` });
      edgeBandLf += height / 12;
      faceSqFt += (height * depth) / 144;
      panels.push({ cabinet: cab.id, side: end.side, kind: end.kind, tier: end.tier,
                    against: end.against || null, height, depth, material });
    }
  }

  return { parts, panels, warnings,
           edgeBandLf: Math.round(edgeBandLf * 100) / 100,
           faceSqFt: Math.round(faceSqFt * 100) / 100 };
}

/**
 * Every screw that holds the carcasses together, where it is driven from, and
 * what covers its head.
 *
 * The scheme is butt joints, glue and screws, and no pocket holes anywhere.
 * The thing that makes it work visually is the direction every structural
 * screw is driven: from OUTSIDE, through the face of a side, into the edge of
 * the panel it carries. finishedEndPlan() is the guarantee that this hides
 * them — it panels every end the room can see, so the only sides left bare are
 * the ones a neighbouring cabinet, a filler or a wall is already covering.
 *
 * What is left over is interior: cleats, ganging, and the screws that mount a
 * box to its ledger or its studs. Those land inside the box by necessity — a
 * fastener that reaches a wall has to start somewhere, and the only face left
 * is the one you see with the door open.
 *
 * Returns { rows, tally, visible } — rows for the build note, tally keyed by
 * catalog entry for the shopping list, and visible listing anything that would
 * end up looking at the room (which should be empty, and is asserted as such
 * by the Issues tab).
 */
export function fastenerPlan(kitchen, specs, endPanels = [], std = STANDARDS) {
  const f = std.fastener;
  const rows = [];
  const tally = {};
  const bump = (key, n) => { tally[key] = (tally[key] || 0) + n; };

  // One screw per f.jointSpacing of joint, inset from both ends, never under 2.
  const perJoint = (len) =>
    Math.max(2, Math.round(Math.max(0, len - 2 * f.jointEndInset) / f.jointSpacing) + 1);

  // Parts that butt INTO a side, and how many sides each one lands in.
  // Parts housed in a stopped dado. Glued, not screwed — the dado's cheeks are
  // raw ply on both walls, so for the first time in this carcass the glue is
  // the joint. Nothing here takes a fastener.
  const HOUSED = {
    'Bottom': 2, 'Top': 2, 'Hanging rail': 2,
    'Hanging rail, top': 2, 'Hanging rail, bottom': 2,
    'Top stretcher, front': 2, 'Top stretcher, rear': 2,
  };
  // Parts still butted between the sides and screwed through the side face —
  // the two diagonal corner cabinets only. Their bottom is a template-cut
  // pentagon landing in two panels that meet at 45 degrees, and housing that is
  // a different job from running a dado across a rectangular side. Mixing the
  // two schemes inside one box would be worse than either, so those two boxes
  // are butted throughout.
  const BUTTS = {
    'Corner bottom': 2, 'Corner front stretcher': 2, 'Corner rear nailer': 2,
  };
  // Both backs still take screws round the perimeter — glue needs clamping and
  // the back is what you square to. The rectangular box's back is housed in a
  // rabbet, the two diagonal corners' backs are still applied over the rear
  // edges, because those boxes are butted throughout.
  const SCREWED_BACK = new Set(['Back', 'Corner back']);
  // Housings open at the top edge: the part drops in instead of sliding in,
  // and no corner comes off it. Counted apart from the dados because they are
  // a different cut at the same depth.
  const NOTCHED = new Set([
    'Top stretcher, front', 'Top stretcher, rear',
    // The top panel of a wall or tall box. Open at the top edge, so it drops
    // in and takes no corner notches — same cut as a stretcher, run the full
    // depth of the side instead of 4" of it.
    'Top',
    // Corner notches: open at the rear edge AND at the top or bottom edge.
    'Hanging rail, top', 'Hanging rail, bottom',
  ]);

  let jointScrews = 0, joints = 0, backBrads = 0, cleatScrews = 0;
  let partScrews = 0, partitions = 0;
  let housedJoints = 0, housedLf = 0;
  let notchJoints = 0, notchLf = 0, rabbetJoints = 0, rabbetLf = 0;
  for (const s of specs) {
    for (const p of s.parts || []) {
      if (p.group !== 'carcass') continue;
      const housed = HOUSED[p.part];
      if (housed) {
        // The housing runs across the side, so its length is the part's width.
        if (NOTCHED.has(p.part)) {
          notchJoints += housed * p.qty;
          notchLf += (housed * p.qty * p.width) / 12;
        } else {
          housedJoints += housed * p.qty;
          housedLf += (housed * p.qty * p.width) / 12;
        }
        continue;
      }
      const ends = BUTTS[p.part];
      if (ends) {
        // The joint runs across the box, so its length is the part's width —
        // the depth it carries — not the width of the cabinet.
        const n = perJoint(p.width) * ends * p.qty;
        joints += ends * p.qty;
        jointScrews += n;
      } else if (SCREWED_BACK.has(p.part)) {
        // Brads, all four edges. A screw could only ever land in two of them —
        // along the top and bottom, where the back meets the full 3/4" rear
        // edge of the stretcher or top and of the bottom. Its two side edges
        // sit in the rabbet with a 1/4" shoulder behind them and nothing else,
        // which no screw can pilot into. A brad finds it, so the nailer gets
        // all four and the screws go to zero.
        // An INSET back is fastened only where a rail backs it up: two runs
        // across the top and bottom, into 3/4" of rail. Its side edges are
        // buried in a groove that grips both faces — nothing can reach them
        // and nothing needs to. A RABBETED back gets all four edges, because
        // its side edges are open to the rear and only glue is stopping it
        // coming back out.
        const runs = p.backScheme === 'inset'
          ? 2 * p.length
          : 2 * (p.length + p.width);
        backBrads += Math.max(p.backScheme === 'inset' ? 4 : 8, Math.round(runs / f.backSpacing)) * p.qty;
        if (p.part === 'Back') {
          // One groove or rabbet down each side, full box height either way.
          rabbetJoints += 2 * p.qty;
          rabbetLf += (2 * p.qty * p.width) / 12;
        }
      } else if (p.part === 'Slide mounting cleat') {
        cleatScrews += perJoint(p.length) * p.qty;
      } else if (/partition/i.test(p.part)) {
        // Stands on the bottom and is screwed up through it, then across into
        // the stretchers or the top. Both of those heads are already out of
        // sight — under the box in the kick void, and under the counter.
        partitions += p.qty;
        partScrews += 2 * 2 * p.qty;
        housedJoints += p.qty;
        housedLf += (p.qty * p.width) / 12;
      }
    }
  }

  // Neighbouring boxes in a run get screwed to each other. Two boxes standing
  // side by side with no gap are one run; a filler between them is not a joint.
  let gangJoints = 0;
  for (const wall of kitchen.walls || []) {
    const byTier = new Map();
    for (const c of kitchen.cabinets || []) {
      const tier = c.type === 'corner' ? 'base' : c.type;
      const on = c.wall === wall.id ? c.position
        : c.corner?.wall === wall.id ? c.corner.position : null;
      if (on === null) continue;
      if (!byTier.has(tier)) byTier.set(tier, []);
      byTier.get(tier).push({ start: on, end: on + c.width });
    }
    for (const run of byTier.values()) {
      run.sort((a, b) => a.start - b.start);
      for (let i = 1; i < run.length; i++) {
        if (Math.abs(run[i].start - run[i - 1].end) < 1 / 16) gangJoints++;
      }
    }
  }

  const baseBoxes = (kitchen.cabinets || []).filter((c) => c.type !== 'wall').length;
  const wallBoxes = (kitchen.cabinets || []).filter((c) => c.type === 'wall' || c.type === 'tall');
  const studScrews = wallBoxes.reduce((a, c) =>
    a + Math.max(2, Math.ceil(c.width / f.studSpacing)) * f.wallScrewsPerStud
      + f.wallBottomScrews, 0);

  const panelScrews = endPanels.length * f.panelScrews;
  const gangScrews = gangJoints * f.gangScrews;
  const baseWallScrews = baseBoxes * f.baseWallScrews;

  // Named off the parts that are actually housed in this schedule — the
  // prototype lost its partition on 2026-12-23 and should not list one.
  const dadoedKinds = ['bottoms', 'hanging rails', 'partitions'].filter((kind) =>
    kind !== 'partitions' || (specs || []).some((sp) => (sp.parts || []).some((pt) => /partition/i.test(pt.part))));
  rows.push({
    joint: `Stopped dados — ${dadoedKinds.join(', ')}`,
    screw: null, count: 0, glued: true,
    // Corrected 2026-12-23: the sandwich assembly brads each housing through
    // the side face into the part's edge, which is what replaced the clamp
    // that would otherwise have to reach across the box.
    driven: 'Glue, plus a brad through the side face into each part\'s edge',
    hidden: 'Nothing to hide',
    detail: `${housedJoints} stopped dados, ${Math.round(housedLf)} lf in total, ${fmtIn(std.dadoDepth)}" deep and stopped ${fmtIn(std.dadoSetback)}" short of each side's front edge. Cut the dado to the CALIPERED thickness of the sheet, never to 3/4" — a part that rattles in its dado is a worse joint than the butt joint it replaced. The dado earns its keep mechanically: it locates the part and it bears the load. Both cheeks and both faces are raw ply, so the glue line here is real — but the housing is still what you inspect and what carries the load; glue you cannot see is not a thing to design around. Nothing clamps this joint: a brad through the side face into the part's edge is what holds the housing tight while the glue cures, because no clamp reaches across the box. HOW MANY brads per housing is not specced anywhere in this plan — the ${f.backSpacing}" the backs use is the nearest existing number and the brad count below does not include them`,
  });
  rows.push({
    joint: 'Top-edge notches — base top stretchers, wall and tall tops',
    screw: null, count: 0, glued: true,
    driven: 'Glue, plus a brad through the side face into each part\'s edge',
    hidden: 'Nothing to hide',
    detail: `${notchJoints} notches, ${Math.round(notchLf)} lf, ${fmtIn(std.dadoDepth)}" deep x ${fmtIn(std.caseThickness)}" down from the top edge. Same cutter height as the dados. Open at the top, so the part drops straight in and no corner has to be notched off it. Two lengths of the same cut: 4" of it for a base stretcher, the full depth of the side for a wall or tall top. The top panel used to be a stopped dado, which would have left the sides running ${fmtIn(std.dadoDepth)}" past the top — a dust ledge at 84" doing no work, and a full-depth slide down a glued dado, which the raw ply only makes grabbier`,
  });
  rows.push({
    joint: 'Rear rabbets — the back in each side',
    screw: null, count: 0, glued: true,
    driven: 'Cut, not fastened. The brads below are what hold it',
    hidden: 'Nothing to hide',
    detail: `${rabbetJoints} rabbets, ${Math.round(rabbetLf)} lf, ${fmtIn(std.backThickness)}" wide x ${fmtIn(std.dadoDepth)}" deep, run the full height of each side's rear edge. The cheapest cut on the job: a through cut at the same cutter height as everything else, one fence setting, no stops and no corner notches. It is also what the applied back never gave you — the back is captured on both edges, so the box cannot rack past it`,
  });
  rows.push({
    joint: 'Carcass butt joints — the two diagonal corners only',
    screw: 'screws-carcass', count: jointScrews, throughSideFace: true,
    driven: 'From outside, through the face of the side into the panel edge',
    hidden: 'Applied end panel, filler, the next box, or the wall',
    detail: `${joints} joints, one screw per ${f.jointSpacing}" of joint and never fewer than 2, first and last ${f.jointEndInset}" in from the ends. Clearance ${fmtIn(f.clearanceBit, 64)}" through the side, ${fmtIn(f.pilotBit, 64)}" pilot into the edge, countersunk flush or below. SUS-1 and SUS-2 have template-cut pentagon bottoms landing in two panels that meet at 45 degrees; housing that is a different job from running a dado across a rectangular side, so those two boxes stay butted throughout, backs included. This is the ONLY place the carcass breaks the no-fasteners-but-brads rule, and it is an accepted exception as of 2026-12-23 rather than an oversight: both corners are placeholders until the design is finalised, and there is no sense cutting joinery for a cabinet that may still change`,
  });
  rows.push({
    joint: 'Backs — brads, not screws',
    screw: 'brads-18ga', count: backBrads, brad: true,
    driven: 'From the rear, through the back, all four edges',
    hidden: 'Faces the wall',
    detail: `${fmtIn(std.backThickness)}" back, 1" brads at ${f.backSpacing}" centres right round. Strike the two long lines off the PARTS behind the back, not off its edges: the bottom's rear edge is a ${fmtIn(std.caseThickness)}" band centred ${fmtIn(std.bottomRise + std.caseThickness / 2)}" up from the back's bottom edge, because the bottom now stands ${fmtIn(std.bottomRise)}" proud of the sides' bottom edges, and the stretcher or top is a ${fmtIn(std.caseThickness)}" band centred ${fmtIn(std.caseThickness / 2)}" down from the top. Every box now has a hanging rail behind the back at the top, so that line is a ${fmtIn(std.nailerWidth)}" band and not a ${fmtIn(std.caseThickness)}" one — aim ${fmtIn(std.caseThickness + std.nailerWidth / 2)}" down from the top edge and you are in the middle of it. The two side edges land in the rabbet's ${fmtIn(std.dadoDepth)}" shoulder — the reason this is a nailer's job and not a screw's`,
  });
  rows.push({
    joint: 'Finished end panels',
    screw: 'screws-panel', count: panelScrews,
    driven: 'From inside the box, through the side into the back of the panel',
    hidden: 'Head is inside the cabinet; nothing enters the show face',
    detail: `${endPanels.length} panels, ${f.panelScrews} each. Glue and clamps do the work; these hold it while the glue cures and stop it ever letting go. ${fmtIn(std.caseThickness)}" side plus ${fmtIn(std.caseThickness)}" panel is ${fmtIn(std.caseThickness * 2)}", so a 1-1/4" screw leaves ${fmtIn(std.caseThickness * 2 - 1.25)}" of panel it cannot reach. Nothing is driven through the face of a finished end, ever`,
  });
  rows.push({
    joint: 'Box to box, within a run',
    screw: 'screws-panel', count: gangScrews,
    driven: 'Through both sides, from inside one box',
    hidden: 'Head is inside the cabinet',
    detail: `${gangJoints} neighbouring pairs, ${f.gangScrews} each. Clamp the two fronts flush first — this is the joint that makes a run of boxes read as one line, and the reveals are judged against it. Put them behind where the hinge plates land so they are out of sight with the door open`,
  });
  rows.push({
    joint: 'Base box to the studs',
    screw: 'screws-mount', count: baseWallScrews,
    driven: 'From inside, through the back into the stud',
    hidden: 'Head is inside the cabinet, at the rear behind the drawers',
    detail: `${baseBoxes} base boxes, ${f.baseWallScrews} each, through the back ALONE — below the rear rail, not through it. A flush back has no void behind it anywhere, so the screw goes wherever the stud is, and routing it through the rail would cost ${fmtIn(std.caseThickness)}" of bite for nothing. Stack-up is ${fmtIn(std.backThickness)}" back + ${fmtIn(0.5)}" rock, so a 2-1/2" screw leaves ${fmtIn(2.5 - std.backThickness - 0.5)}" of bite. NOTHING is fastened to the rear ledger — the box rests on it, the sides' bottom edges bear on it, gravity is the whole fixing, and these screws only stop it tipping forward`,
  });
  rows.push({
    joint: 'Wall box to the studs',
    screw: 'screws-mount-long', count: studScrews,
    driven: 'From inside, through the hanging rail into the stud',
    hidden: 'Head is inside the cabinet, at the top rear above the shelves',
    detail: `Two different jobs, and both are driven from inside the box, so both pass through the BACK and then the rail — the rails are behind the back, and the back is what your drill meets first. HIGH: ${f.wallScrewsPerStud} per stud at ${f.studSpacing}" centres through the top rail; this is the fixing that carries the box. LOW: ${f.wallBottomScrews} per box through the bottom rail — not carrying weight, a loaded box pulls at its bottom edge with about 18 lb, they only stop it leaning out, and without that rail they would have a ${fmtIn(std.caseThickness)}" void behind them. Stack-up is ${fmtIn(std.backThickness)}" back + ${fmtIn(std.caseThickness)}" rail + ${fmtIn(0.5)}" rock = ${fmtIn(std.backThickness + std.caseThickness + 0.5)}", so a 2-1/2" screw leaves only ${fmtIn(2.5 - std.backThickness - std.caseThickness - 0.5)}" of bite and a 3" leaves ${fmtIn(3 - std.backThickness - std.caseThickness - 0.5)}". Use the 3" here: this is the one fixing in the kitchen that is holding a loaded cabinet off the ground`,
  });
  rows.push({
    joint: 'Centre partitions, at the top',
    screw: 'screws-carcass', count: partScrews,
    driven: 'Down through the stretchers into the top edge of the partition',
    hidden: 'Under the counter',
    detail: `${partitions} partition${partitions === 1 ? '' : 's'}. The bottom end is housed in a dado in the box bottom, which is what sets its position — on a side-by-side drawer bank the inner slide of every drawer lands on this panel, so cutting that dado right is the whole job. These screws only hold the top end`,
  });
  rows.push({
    joint: 'Slide mounting cleats',
    screw: 'screws-panel', count: cleatScrews,
    driven: 'From inside, into the side',
    hidden: 'Head is inside the cabinet',
    detail: 'Every drawer above the lowest one. The lowest drawer mounts to the cabinet bottom and needs no cleat',
  });

  for (const r of rows) if (r.count > 0 && r.screw) bump(r.screw, r.count);
  // Brads are not screws, and the headline count should not pretend they are.
  const bradCount = rows.reduce((a, r) => a + (r.brad ? r.count : 0), 0);

  // Nothing in the scheme should put a head on a surface the room can see. If
  // this ever comes back non-empty, a side went bare that a panel was meant to
  // cover and the Issues tab says so.
  const panelled = new Set(endPanels.map((p) => `${p.cabinet}:${p.side}`));
  const visible = [];
  for (const [id, entry] of finishedEndPlan(kitchen, std)) {
    for (const end of entry.ends) {
      if (!panelled.has(`${id}:${end.side}`)) {
        visible.push(`${id} ${end.side} end is open to the room with no panel over it — the butt-joint screws in that side would show`);
      }
    }
  }

  // Heads that end up on the OUTSIDE of a side — the only ones an applied
  // panel, a neighbour or a wall has to cover. Named rather than inferred from
  // the screw key, because several jobs share a screw and only one of them
  // points outward.
  const sideFaceScrews = rows.reduce((a, r) => a + (r.throughSideFace ? r.count : 0), 0);

  // housedJoints is stopped dados only — it is what the build notes quote.
  // `housings` is every cut that carries a part, which is what the hour
  // estimate should price. It charges a rabbet and a notch at the same rate
  // as a stopped dado, which overstates them: both are through cuts with no
  // stop block and no corner notching. Erring long on shop hours is the safe
  // direction, and the alternative is three invented rates.
  return { rows: rows.filter((r) => r.count > 0 || r.glued),
           tally, visible, joints, gangJoints, partitions, housedJoints, sideFaceScrews,
           notchJoints, rabbetJoints,
           housings: housedJoints + notchJoints + rabbetJoints,
           housedLf: Math.round(housedLf * 10) / 10,
           notchLf: Math.round(notchLf * 10) / 10,
           rabbetLf: Math.round(rabbetLf * 10) / 10,
           housingLf: Math.round((housedLf + notchLf + rabbetLf) * 10) / 10,
           bradCount,
           total: rows.reduce((a, r) => a + (r.brad ? 0 : r.count), 0) };
}
