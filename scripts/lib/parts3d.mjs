// Solid models of the real parts, built from the plan's own joinery rules.
//
// Sizes come out of the computed cut list; POSITIONS come out of STANDARDS --
// dadoDepth, dadoSetback, bottomRise, stretcherWidth, nailerWidth and the
// cabinet type's rearScheme. So this file never restates a dimension the cut
// list already owns, and a change to the joinery moves the drawing with it.
//
// Axes: X across the cabinet's width, Y up from the sides' bottom edges, Z
// from the back of the box (z = 0) forward toward the room.

import { bx, at, cut, move, bounds, clip } from './solid.mjs';

// How far a part travels at full explode, as a fraction of the model's longest
// dimension. gltf.mjs exports it so the Godot app reproduces these offsets
// rather than approximating them.
export const EXPLODE_FRACTION = 0.55;
import { STANDARDS } from './defaults.mjs';

// Maple, unfinished, everywhere -- so parts are told apart by sheet face
// against sawn edge rather than by colour. edgeAxis is the axis through the
// sheet's thickness: faces perpendicular to it are the sheet's two faces,
// every other face is an edge and renders darker.
const PLY = { name: 'ply', color: [234, 210, 173], edge: [196, 155, 100] };
const PLY_THIN = { name: 'plyThin', color: [238, 217, 184], edge: [202, 163, 110] };
const HARDWOOD = { name: 'hardwood', color: [220, 174, 114], edge: [188, 138, 80] };
// The prototype's wall. Framing lumber and rock are not part of the kitchen at
// all, so they read as what they are rather than as more maple.
const SOFTWOOD = { name: 'softwood', color: [226, 206, 162], edge: [198, 174, 126] };
const DRYWALL = { name: 'drywall', color: [236, 234, 229], edge: [206, 203, 196] };
const BUTCHER = { name: 'butcher', color: [214, 170, 112], edge: [180, 134, 78] };

const mirrorX = (solid, w) => solid.map((b) => bx(w - b.x1, b.y0, b.z0, w - b.x0, b.y1, b.z1));

let seq = 0;
function part(label, solid, mat, edgeAxis, explode, note, extra = {}) {
  return { id: `p${++seq}`, label, solid, mat: mat.name, color: mat.color, edge: mat.edge, edgeAxis, explode, note, ...extra };
}

/**
 * The cut list's own verdict on grain, by row name. Not a derivation -- the
 * cut list owns grain the same way it owns every other dimension here, and a
 * drawing that works it out again is a second opinion waiting to disagree.
 *
 *   'length'  pinned. The row's `length` IS the grain direction.
 *   'any'     free, so the nester may rotate it -- this drawing must not
 *             claim a direction for it.
 *
 * Applied to a finished parts list rather than threaded through 27 part()
 * calls, so the solid arithmetic above stays untouched.
 */
function tagGrain(parts, cab, rows) {
  for (const p of parts) {
    // The model names repeated parts per hand or per position -- "Side, left",
    // "Adjustable shelf 2" -- where the cut list has one row and a quantity.
    const base = rowBase(p.label);
    // Wall boxes name their two rails in the cut list; base boxes have one row
    // called just "Hanging rail". Try the mapped row, then the label itself.
    const row = findPart(cab, rows[base]) || findPart(cab, p.label);
    if (!row) continue;
    p.grain = row.grain ?? null;
    p.grainLength = row.length ?? null;
  }
  return parts;
}

/** A model part's label reduced to the cut-list row name it belongs to. */
export const rowBase = (label) => label.split(',')[0].trim().replace(/\s+\d+$/, '');

const findPart = (cab, name) => (cab.parts || []).find((p) => p.part === name);
const hasPart = (cab, name) => Boolean(findPart(cab, name));

// ---- carcass -------------------------------------------------------------

/**
 * One cabinet carcass, every part in its assembled position.
 * Diagonal corner boxes are butted throughout and are not modelled here.
 */
export function carcassModel(cab, std = STANDARDS) {
  const box = cab.box;
  const W = box.width, H = box.height, D = box.depth;
  const t = std.caseThickness, bt = std.backThickness;
  const dd = std.dadoDepth, ds = std.dadoSetback, rise = std.bottomRise;
  const type = box.type;
  const inset = type.rearScheme === 'inset';

  // Where the back sits, and therefore where every housed part's rear edge
  // lands. An inset back leaves a caseThickness pocket behind it for the two
  // rails; a rabbeted one finishes flush with the sides' rear edges.
  const backZ0 = inset ? t : 0;
  const backFront = backZ0 + bt;
  const interiorD = D - backFront;
  const hx0 = t - dd, hx1 = W - t + dd;        // housed parts run into the dados

  const bottomPly = findPart(cab, 'Bottom');
  const doubler = findPart(cab, 'Bottom doubler');
  const bottomT = (bottomPly?.thickness || t) + (doubler?.thickness || 0);
  const tongue = bottomT - rise;               // only the tongue enters the dado

  const parts = [];

  // --- the side, and every housing cut into it -----------------------------
  const cuts = [];
  const face = (y0, y1, z0, z1) => bx(t - dd, y0, z0, t, y1, z1);

  cuts.push(face(0, H, backZ0, backFront));    // back's rabbet or groove, full height
  cuts.push(face(rise, rise + tongue, backZ0, D - ds));  // bottom's stopped dado
  if (type.hasTop) cuts.push(face(H - t, H, 0, D));      // top drops into a through notch
  if (type.hasStretchers) {
    cuts.push(face(H - t, H, D - std.stretcherWidth, D));            // front stretcher
    cuts.push(face(H - t, H, 0, backFront + std.stretcherWidth));    // rear: one cut with the rabbet
  }
  if (inset) {
    // Two rails behind the back, each in a corner notch open at the rear edge.
    cuts.push(face(H - std.nailerWidth, H, 0, t));
    cuts.push(face(0, std.nailerWidth, 0, t));
  } else if (hasPart(cab, 'Hanging rail')) {
    // One rail inside, standing on edge against the back's front face.
    cuts.push(face(H - t - std.nailerWidth, H - t, backFront, backFront + t));
  }

  const sideNote = inset
    ? `${t}" ply, full box height x full depth. One cutter height: a ${bt}" x ${dd}" groove for the back with its front face ${interiorD}" back from the front edge, a ${dd}" x ${t}" through notch along the top edge, a stopped dado for the bottom with its lower cheek ${rise}" up, and a ${t}" x ${std.nailerWidth}" corner notch at the top rear and the bottom rear for the two rails.`
    : `${t}" ply, full box height x full depth. One cutter height: a ${bt}" x ${dd}" rabbet down the rear edge for the back, a stopped dado for the bottom with its lower cheek ${rise}" up and dying ${ds}" short of the front edge, ${type.hasStretchers ? `top-edge notches for the two ${std.stretcherWidth}" stretchers` : `a ${dd}" x ${t}" through notch along the top edge for the top`}, and a dado for the hanging rail. No toe-kick notch -- this edge is the bearing surface.`;
  const sideSolid = cut([bx(0, 0, 0, t, H, D)], ...cuts);
  parts.push(part('Side, left', sideSolid, PLY, 0, [-1, 0, 0], sideNote, { qty: 2 }));
  parts.push(part('Side, right', mirrorX(sideSolid, W), PLY, 0, [1, 0, 0], sideNote, { qty: 2, sameAs: 'Side, left' }));

  // --- bottom: rabbeted underside at each end, notched front corners -------
  const bottomCuts = [
    bx(hx0, 0, backFront, t, rise, D), bx(W - t, 0, backFront, hx1, rise, D),
    bx(hx0, 0, D - ds, t, bottomT, D), bx(W - t, 0, D - ds, hx1, bottomT, D),
  ];
  const plyTop = bottomT - (doubler?.thickness || 0);
  parts.push(part('Bottom', cut([bx(hx0, 0, backFront, hx1, plyTop, D)], ...bottomCuts), PLY, 1, [0, -1, 0],
    `${bottomPly?.thickness || t}" ply. Rabbet the UNDERSIDE of each end ${dd}" x ${rise}", leaving a ${tongue}" tongue at the TOP: the tongue goes in the dado, the rabbet shoulder bears on the ${rise}" of side below it, and the underside finishes LEVEL with the sides' bottom edges. Notched ${dd}" x ${ds}" off both front corners because the dado stops short of the banded front edge.`));
  if (doubler) {
    parts.push(part('Bottom doubler', cut([bx(hx0, plyTop, backFront, hx1, bottomT, D)],
      bx(hx0, plyTop, D - ds, t, bottomT, D), bx(W - t, plyTop, D - ds, hx1, bottomT, D)), PLY_THIN, 1, [0, 1, 0],
      `${doubler.thickness}" ply laminated to the bottom's TOP face, full width, out to the ends. Glue both layers proud, then trim and rabbet the pair as ONE ${bottomT}" board -- machining after the glue-up is what keeps the two ends registered. On top, so the underside plane never moves. Takes this box's bottom dado to ${tongue}" wide.`));
  }

  // --- top, or the two stretchers -----------------------------------------
  if (type.hasTop) {
    parts.push(part('Top', [bx(hx0, H - t, backFront, hx1, H, D)], PLY, 1, [0, 1, 0],
      `${t}" ply, dropped into the through notch along each side's top edge and finishing flush with them. NO corner notches -- the housing is open at the top, so nothing has to be cut off this part. Rear edge butts the front face of the back.`));
  }
  if (type.hasStretchers) {
    parts.push(part('Top stretcher, front', [bx(hx0, H - t, D - std.stretcherWidth, hx1, H, D)], PLY, 1, [0, 1, 0],
      `${std.stretcherWidth}" x ${t}" ply, dropped into a ${dd}" x ${t}" notch in the top edge of each side, flush with the front edge. Band its front edge with the side's. Also anchors the countertop.`));
    parts.push(part('Top stretcher, rear', [bx(hx0, H - t, backFront, hx1, H, backFront + std.stretcherWidth)], PLY, 1, [0, 1, 0],
      `${std.stretcherWidth}" x ${t}" ply at the rear, its rear edge butting the front face of the back. Its notch runs on into the back's rabbet, so that corner is one ${dd}"-deep cut ${bt + std.stretcherWidth}" long.`));
  }

  // --- hanging rails -------------------------------------------------------
  if (inset) {
    parts.push(part('Hanging rail, top', [bx(hx0, H - std.nailerWidth, 0, hx1, H, t)], PLY, 2, [0, 0.9, -1.1],
      `${std.nailerWidth}" x ${t}" ply BEHIND the back, in a corner notch in each side. Its rear face is flush with the sides' rear edges, so it is this part and not the back that lands on the wall, and the wall screw passes through ${t}" of rail into the stud. Glued face to face against the back. This is the one that carries the box.`));
    parts.push(part('Hanging rail, bottom', [bx(hx0, 0, 0, hx1, std.nailerWidth, t)], PLY, 2, [0, -0.9, -1.1],
      `The same part at the bottom rear. Not carrying weight -- it only stops the box leaning out, and it closes the bottom of the pocket behind the back.`));
  } else if (hasPart(cab, 'Hanging rail')) {
    parts.push(part('Hanging rail', [bx(hx0, H - t - std.nailerWidth, backFront, hx1, H - t, backFront + t)], PLY, 2, [0, 0, 1.4],
      `${std.nailerWidth}" x ${t}" ply standing ON EDGE inside the box, hard against the front face of the back, top edge butting the underside of the rear stretcher. Housed in a dado each end that opens into the stretcher's notch, so it is not stopped at the top. No front notch -- it never reaches the front.`));
  }

  // --- back ----------------------------------------------------------------
  parts.push(part('Back', [bx(hx0, 0, backZ0, hx1, H, backFront)], PLY_THIN, 2, [0, 0, -1],
    inset
      ? `${bt}" ply in a ${dd}"-deep groove in each side. The groove grips both faces, so this back cannot be pulled out rearward at all and takes no fastener on its side edges -- glue only, and unreachable once together.`
      : `${bt}" ply in a ${bt}" x ${dd}" rabbet in each side's rear edge, finishing flush at ${D}" so the sides and the back land on the wall together. Captured on both edges, so it cannot rack: this is what squares the box. Its bottom edge is in the same plane as the sides' and bears on the ledger across the full width.`));

  // --- shelves -------------------------------------------------------------
  const shelf = findPart(cab, 'Adjustable shelf');
  if (shelf) {
    const nosing = findPart(cab, 'Shelf nosing');
    const sw = shelf.length, sx0 = (W - sw) / 2;
    const nosT = nosing?.thickness || 0, nosH = nosing?.width || 0;
    const frontZ = D - std.shelfSetback;
    const n = shelf.qty;
    const lo = bottomT + 6, hi = (type.hasTop ? H - t : H) - 6;
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? (lo + hi) / 2 : lo + ((hi - lo) * i) / (n - 1);
      parts.push(part(`Adjustable shelf ${i + 1}`, [bx(sx0, y, frontZ - shelf.width, sx0 + sw, y + shelf.thickness, frontZ - nosT)],
        PLY, 1, [0, 0, 1],
        `${shelf.length}" x ${shelf.width}" x ${shelf.thickness}" ply, grain the long way across the span. ${nosing ? `No front banding: the maple nosing takes its place, and this panel is cut ${nosT}" narrower so finished depth is unchanged.` : 'Edge-band the front edge.'}`,
        { shelf: true }));
      if (nosing) {
        parts.push(part(`Shelf nosing ${i + 1}`, [bx(sx0, y + shelf.thickness - nosH, frontZ - nosT, sx0 + sw, y + shelf.thickness, frontZ)],
          HARDWOOD, 2, [0, 0, 1],
          `${nosT}" x ${nosH}" solid maple, glued to the shelf's front edge and flush-trimmed on TOP, so ${nosH - shelf.thickness}" hangs below. The drop is the whole point: level with the panel it adds about 2% stiffness, hanging below it roughly doubles the shelf.`,
          { shelf: true }));
      }
    }
  }

  // --- slide cleats --------------------------------------------------------
  const cleat = findPart(cab, 'Slide mounting cleat');
  if (cleat) {
    const drawers = (cab.fronts || []).filter((f) => f.kind === 'drawer' && f.drawerBox);
    const bottoms = drawers.map((f) => f.top - f.height);
    const lowest = Math.min(...bottoms);
    // The lowest drawer rides on the cabinet bottom, which fixes the one
    // offset the plan does not state: box underside minus front bottom edge.
    // Every cleat above it is set to the same offset, off the box bottom.
    const drop = bottomT - lowest;
    for (const f of drawers) {
      const fb = f.top - f.height;
      if (Math.abs(fb - lowest) < 1e-6) continue;
      const under = fb + drop;
      const note = `${cleat.width}" x ${cleat.thickness}" ply, flush with the front edge, dead level, and level with its pair. Set here so its top face is the drawer box's underside: ${drop}" above this front's bottom edge, which is the offset the LOWEST drawer gets for free by riding on the cabinet bottom. Height is the one thing here the plan leaves to the slide maker's spec -- set the real ones off the box bottom with a story stick.`;
      parts.push(part(`Slide cleat, ${f.label.replace(' front', '')} left`, [bx(t, under - cleat.width, D - cleat.length, t + cleat.thickness, under, D)], PLY, 0, [-1, 0, 0], note, { cleat: true }));
      parts.push(part(`Slide cleat, ${f.label.replace(' front', '')} right`, [bx(W - t - cleat.thickness, under - cleat.width, D - cleat.length, W - t, under, D)], PLY, 0, [1, 0, 0], note, { cleat: true }));
    }
  }

  // --- toe kick ------------------------------------------------------------
  const kick = findPart(cab, 'Toe kick skin');
  if (kick) {
    parts.push(part('Toe kick skin', [bx(0, -std.toeKickHeight, D - std.toeKickSetback - kick.thickness, W, 0, D - std.toeKickSetback)],
      PLY, 2, [0, 0, 1],
      `${kick.width}" x ${kick.thickness}" ply clipped to the levelers, set back ${std.toeKickSetback}" from the face of the door. Not part of the carcass sandwich -- it goes on after the box is standing. Cut continuous per run where you can.`,
      { kick: true }));
  }

  tagGrain(parts, cab, {
    'Side': 'Side', 'Bottom': 'Bottom', 'Bottom doubler': 'Bottom doubler',
    'Top': 'Top', 'Top stretcher': 'Top stretcher, front', 'Hanging rail': 'Hanging rail',
    'Back': 'Back', 'Adjustable shelf': 'Adjustable shelf', 'Shelf nosing': 'Shelf nosing',
    'Slide cleat': 'Slide mounting cleat', 'Toe kick skin': 'Toe kick skin',
  });

  return {
    kind: 'carcass',
    view: { azimuth: -32, elevation: 22 },
    id: `${cab.id}-carcass`,
    label: `${cab.id} carcass -- ${cab.label}`,
    subtitle: `${type.label}, ${W}" x ${H}" x ${D}" box`,
    parts,
    geom: { W, H, D, t, bt, dd, ds, rise, backZ0, backFront, hx0, hx1, bottomT, tongue, inset, interiorD },
  };
}

// ---- drawer box ----------------------------------------------------------

/**
 * One drawer box: locking rabbet at all four corners, in the rabbet-and-dado
 * form, and a grooved bottom rabbeted on its top face to a tongue.
 */
export function drawerBoxModel(cab, front, std = STANDARDS) {
  const b = front.drawerBox;
  const W = b.width, H = b.height, D = b.depth;
  const th = findPart(cab, `${front.label.replace(' front', '')} side`)?.thickness || std.drawerBoxThickness;
  const tg = std.drawerJointTongue, jd = std.drawerJointDepth;
  const bottomT = std.drawerBottomThickness, bTongue = std.drawerBottomTongue;
  const groove = { y0: bottomT, y1: bottomT + bTongue };   // 1/2" up from the bottom edge
  const parts = [];

  // Side: a through dado near each end, its far shoulder one sheet thickness
  // in, leaving a lip of side over the front's rabbet. Plus the bottom groove.
  const sideCuts = [
    bx(th - jd, 0, D - th, th, H, D - th + tg),            // front corner dado
    bx(th - jd, 0, th - tg, th, H, th),                    // back corner dado
    bx(th - jd, groove.y0, 0, th, groove.y1, D),           // bottom groove
  ];
  const sideSolid = cut([bx(0, 0, 0, th, H, D)], ...sideCuts);
  const sideNote = `${th}" ply, running the FULL box depth -- its end is the box's front face. LOCKING RABBET both ends: a ${tg}" x ${jd}" dado across the INNER face, its far shoulder one calipered sheet thickness back from the end, leaving a ${jd}" lip of side over the front's rabbet. Through dado: it runs out at both edges and the full-height tongue fills it. Pull the front and the tongue bears on that lip -- that bearing is the whole point of the joint.`;
  parts.push(part('Drawer side, left', sideSolid, PLY_THIN, 0, [-1, 0, 0], sideNote, { qty: 2 }));
  parts.push(part('Drawer side, right', mirrorX(sideSolid, W), PLY_THIN, 0, [1, 0, 0], sideNote, { qty: 2, sameAs: 'Drawer side, left' }));

  // Front and back: rabbeted at each end on the OUTER face down to a tongue at
  // the inner face. Rabbet the inner face instead and the box assembles inside
  // out, with the lip pointing into the drawer.
  const fx0 = th - jd, fx1 = W - th + jd;
  const faceBoard = (z0, outerAtHighZ) => {
    const z1 = z0 + th;
    const outer = outerAtHighZ ? bx(fx0, 0, z0 + tg, fx1, H, z1) : bx(fx0, 0, z0, fx1, H, z1 - tg);
    const keep = [bx(fx0, 0, z0, fx1, H, z1)];
    return cut(keep,
      // left end rabbet: everything outboard of the tongue
      bx(fx0, 0, outer.z0, th, H, outer.z1),
      bx(W - th, 0, outer.z0, fx1, H, outer.z1),
      // the bottom groove crosses both tongues, leaving a short ear below it
      outerAtHighZ ? bx(fx0, groove.y0, z0, fx1, groove.y1, z0 + bTongue)
                   : bx(fx0, groove.y0, z1 - bTongue, fx1, groove.y1, z1));
  };
  const frontNote = `${th}" ply. Length includes a ${jd}" tongue at EACH end. Rabbet each end on the OUTER (show) face, ${tg}" x ${jd}", down to a ${tg}" tongue at the inner face. The bottom groove crosses both tongues, so at each end the tongue is interrupted over the groove's width and leaves a short ear below it -- normal, and glued in the dado the ear does not care. Do not lever on it dry-fitting.`;
  parts.push(part('Drawer front', faceBoard(D - th, true), PLY_THIN, 2, [0, 0, 1], frontNote, { qty: 2 }));
  parts.push(part('Drawer back', faceBoard(0, false), PLY_THIN, 2, [0, 0, -1],
    `${frontNote} The back is also notched for the undermount locking devices -- not drawn.`, { qty: 2, sameAs: 'Drawer front' }));

  // Bottom: rabbeted on its TOP face all round to a tongue, so the underside
  // stays in one plane. The undermount hardware references that underside.
  const bInner = { x0: th - jd, x1: W - th + jd, z0: th - jd, z1: D - th + jd };
  parts.push(part('Drawer bottom', cut([bx(bInner.x0, groove.y0, bInner.z0, bInner.x1, groove.y0 + bottomT, bInner.z1)],
    bx(bInner.x0, groove.y1, bInner.z0, th, groove.y0 + bottomT, bInner.z1),
    bx(W - th, groove.y1, bInner.z0, bInner.x1, groove.y0 + bottomT, bInner.z1),
    bx(bInner.x0, groove.y1, bInner.z0, bInner.x1, groove.y0 + bottomT, th),
    bx(bInner.x0, groove.y1, D - th, bInner.x1, groove.y0 + bottomT, bInner.z1)),
    PLY_THIN, 1, [0, -1, 0],
    `${bottomT}" ply, rabbeted on its TOP face all round to a ${bTongue}" tongue. The tongue sits in the same ${bTongue}" groove, ${bottomT}" up from the bottom edge, so the underside stays flush with the groove shoulder and in one plane -- a full-thickness ${bottomT}" groove would cut a ${th}" side in half. Grain front to back, the long way across the span.`));

  const pfx = front.label.replace(' front', '');
  tagGrain(parts, cab, {
    'Drawer side': `${pfx} side`, 'Drawer front': `${pfx} front/back`,
    'Drawer back': `${pfx} front/back`, 'Drawer bottom': `${pfx} bottom`,
  });

  return {
    kind: 'drawer',
    view: { azimuth: -32, elevation: 26 },
    id: `${cab.id}-${front.label.replace(/\s+/g, '-')}-box`,
    label: `${cab.id} ${front.label.replace(' front', '')} box`,
    subtitle: `${W}" x ${H}" x ${D}" outside, locking rabbet all four corners`,
    parts,
    geom: { W, H, D, th, tg, jd },
  };
}

// ---- fronts --------------------------------------------------------------

/** Five-piece shaker front: cope-and-stick frame around a panel in a groove. */
export function fivePieceModel(cab, front, std = STANDARDS) {
  const g = front.geometry;
  const W = front.width, H = front.height, T = std.doorThickness;
  const gd = g.groove.depth, slot = g.groove.slot, recess = g.groove.frontRecess;
  const z0 = T - recess - slot, z1 = T - recess;           // the groove, front face at z = T
  const sx = g.stileW, tr = g.topRailW, br = g.botRailW;
  const parts = [];

  const stile = (x0) => cut([bx(x0, 0, 0, x0 + sx, H, T)],
    x0 === 0 ? bx(x0 + sx - gd, 0, z0, x0 + sx, H, z1) : bx(x0, 0, z0, x0 + gd, H, z1));
  const stileNote = `${sx}" x ${T}" hard maple, full front height. The stick cutter leaves a ${slot}" slot ${recess}" back from the front face, ${gd}" deep, run the full length of the inner edge.`;
  parts.push(part('Stile, left', stile(0), HARDWOOD, 0, [-1, 0, 0], stileNote, { qty: 2 }));
  parts.push(part('Stile, right', stile(W - sx), HARDWOOD, 0, [1, 0, 0], stileNote, { qty: 2, sameAs: 'Stile, left' }));

  // Rails run into the stiles' grooves: the coped end is a tongue the same
  // thickness as the slot. The decorative half of the cope profile is not
  // drawn -- this is the square-edge read of it.
  const rail = (y0, y1) => {
    const keep = [bx(sx - gd, y0, 0, W - sx + gd, y1, T)];
    const notTongue = (x0, x1) => [bx(x0, y0, 0, x1, y1, z0), bx(x0, y0, z1, x1, y1, T)];
    return cut(keep, ...notTongue(sx - gd, sx), ...notTongue(W - sx, W - sx + gd),
      // the rail's own groove, on the edge facing the panel
      y0 === 0 ? bx(sx, y1 - gd, z0, W - sx, y1, z1) : bx(sx, y0, z0, W - sx, y0 + gd, z1));
  };
  const railNote = (w) => `${w}" x ${T}" hard maple, ${g.openW + 2 * gd}" long including a ${gd}" coped tongue at each end. Cut the cope FIRST on a backer, then the stick. The allowance cannot be trimmed back off a coped end -- see the Issues tab.`;
  parts.push(part('Top rail', rail(H - tr, H), HARDWOOD, 1, [0, 1, 0], railNote(tr)));
  parts.push(part('Bottom rail', rail(0, br), HARDWOOD, 1, [0, -1, 0], railNote(br)));

  const px0 = (W - g.panelW) / 2, py0 = (H - g.panelH) / 2;
  const panelT = g.flatBack ? g.groove.flushThickness : std.doorPanelThickness;
  const panelSolid = g.flatBack
    ? cut([bx(px0, py0, z0 - (panelT - slot), px0 + g.panelW, py0 + g.panelH, z1)],
        bx(px0, py0, z0 - (panelT - slot), px0 + gd + g.panelW - g.panelW, py0 + g.panelH, z0))
    : [bx(px0, py0, z0, px0 + g.panelW, py0 + g.panelH, z1)];
  parts.push(part('Panel', panelSolid, PLY_THIN, 2, [0, 0, 1],
    `${panelT}" maple ply, ${g.panelW}" x ${g.panelH}", floating in the groove with ${std.panelGap}" of total clearance. Recessed ${recess}" from the front face -- the groove fixes that, whatever thickness goes in it.`));

  tagGrain(parts, cab, {
    'Stile': `${front.label} stile`, 'Top rail': `${front.label} top rail`,
    'Bottom rail': `${front.label} bottom rail`, 'Panel': `${front.label} panel`,
  });

  return {
    kind: 'front',
    view: { azimuth: -22, elevation: 14 },
    id: `${cab.id}-${front.label.replace(/\s+/g, '-')}`,
    label: `${cab.id} ${front.label}`,
    subtitle: `Five-piece shaker, ${W}" x ${H}", ${sx}" stiles`,
    parts,
    geom: { W, H, T, slot, recess, gd, sx },
  };
}

/** Flat-panel front: one board, four banded or solid edges, nothing else. */
export function slabModel(cab, front, std = STANDARDS) {
  const W = front.width, H = front.height;
  const solidStock = std.flatPanelStock === 'hardwood';
  const T = std.doorThickness;
  return {
    kind: 'front',
    view: { azimuth: -22, elevation: 14 },
    id: `${cab.id}-${front.label.replace(/\s+/g, '-')}`,
    label: `${cab.id} ${front.label}`,
    subtitle: `Flat panel, ${W}" x ${H}", ${solidStock ? 'one solid maple board' : 'ply, four banded edges'}`,
    parts: [part('Flat front', [bx(0, 0, 0, W, H, T)], solidStock ? HARDWOOD : PLY, 2, [0, 0, 1],
      solidStock
        ? `One board of hard maple, ${W}" x ${H}" x ${T}". No frame, no groove, no glue-up -- at ${H}" tall it comes off a single board up to ${std.widestBoard}" wide: rip to height, crosscut to length. Solid edges on the front you pull every day, and no banding. A screw can land anywhere on it, unlike the five-piece fronts.`
        : `${T}" maple ply, all four edges banded.`)],
    geom: { W, H, T },
  };
}

// ---- catalogue -----------------------------------------------------------

/** Build a model by id, lazily -- the whole kitchen at once is wasted work. */
export function buildModel(payload, id, std = STANDARDS) {
  if (id.startsWith('proto-')) {
    if (id === 'proto-piece') return prototypePieceModel(payload, std);
    if (id === 'proto-facade') return facadeModel(payload, std);
    if (id === 'proto-top') return prototypeTopModel(payload, std);
    const cab = prototypeCab(payload);
    if (!cab) return null;
    if (id === 'proto-carcass') return carcassModel(cab, std);
    for (const f of cab.fronts || []) {
      const slug = f.label.replace(/\s+/g, '-');
      if (id === `proto-${slug}-box`) return drawerBoxModel(cab, f, std);
      if (id === `proto-${slug}`) return f.build === 'slab' ? slabModel(cab, f, std) : fivePieceModel(cab, f, std);
    }
    return null;
  }
  for (const cab of payload.cabinets || []) {
    if (id === `${cab.id}-carcass`) return carcassModel(cab, std);
    for (const f of cab.fronts || []) {
      const slug = f.label.replace(/\s+/g, '-');
      if (id === `${cab.id}-${slug}-box`) return drawerBoxModel(cab, f, std);
      if (id === `${cab.id}-${slug}`) return f.build === 'slab' ? slabModel(cab, f, std) : fivePieceModel(cab, f, std);
    }
  }
  const j = JOINTS.find((x) => x.id === id);
  if (j) return jointModel(payload, j, std);
  return null;
}

/** Everything that can be looked at, grouped for the picker. */
export function catalog(payload) {
  const groups = [{ group: 'Joints', items: JOINTS.map((j) => ({ id: j.id, label: j.label, note: j.note })) }];

  // The prototype first, because it is the thing that gets built first.
  const proto = prototypeCab(payload);
  if (proto) {
    const items = [{ id: 'proto-piece', label: 'The whole piece, on its wall' },
      { id: 'proto-carcass', label: 'Carcass, assembled' }];
    for (const f of proto.fronts || []) {
      const slug = f.label.replace(/\s+/g, '-');
      if (f.drawerBox) items.push({ id: `proto-${slug}-box`, label: `${f.label.replace(' front', '')} box` });
      items.push({ id: `proto-${slug}`, label: `${f.label}${f.build === 'slab' ? ' (flat)' : ''}` });
    }
    if (payload.prototype?.top) items.push({ id: 'proto-top', label: 'Butcher block top' });
    const f = payload.prototype?.facade;
    if (f && f.enabled !== false) items.push({ id: 'proto-facade', label: 'The wall it hangs on' });
    groups.push({ group: `PROTO -- ${proto.label || 'the test piece'}`, items });
  }

  for (const cab of payload.cabinets || []) {
    if (cab.box.type.diagonal) continue;   // butted throughout, not modelled
    const items = [{ id: `${cab.id}-carcass`, label: 'Carcass, assembled' }];
    for (const f of cab.fronts || []) {
      const slug = f.label.replace(/\s+/g, '-');
      if (f.drawerBox) items.push({ id: `${cab.id}-${slug}-box`, label: `${f.label.replace(' front', '')} box` });
      items.push({ id: `${cab.id}-${slug}`, label: `${f.label}${f.build === 'slab' ? ' (flat)' : ''}` });
    }
    groups.push({ group: `${cab.id} -- ${cab.label}`, items });
  }
  return groups;
}

// ---- the prototype -------------------------------------------------------
//
// The test piece is not one of the kitchen cabinets, so it is not in
// payload.cabinets and the catalogue never saw it. But prototype.cabinet
// carries the same `box` a kitchen cabinet does, and prototype.parts are
// cut-list rows with the same row names, so the carcass, the fronts and the
// drawer box all come out of the model functions above unchanged. That is the
// point: the piece you build first is drawn by the same code as the nineteen
// it rehearses, or it is not a rehearsal.

/** prototype.* reshaped into the cabinet those functions expect. */
export function prototypeCab(payload) {
  const pr = payload.prototype;
  if (!pr || !pr.cabinet) return null;
  return { ...pr.cabinet, parts: pr.parts || [], fronts: pr.fronts || [] };
}

/**
 * The butcher block top.
 *
 * Datum is the carcass's: y = 0 at the sides' bottom edges, z = 0 at the back
 * of the box. So the slab starts at the box height and the overhangs fall out
 * of the numbers rather than being placed by eye -- and floor to the top of
 * this slab is toe kick + box + slab, which is the counter height the plan
 * states and a check worth having.
 */
export function prototypeTopModel(payload, std = STANDARDS) {
  const pr = payload.prototype;
  const cab = prototypeCab(payload);
  if (!pr?.top || !cab) return null;
  const t = pr.top, W = cab.box.width, H = cab.box.height;
  const side = t.overhang.sides;
  const parts = [part('Butcher block top',
    [bx(-side, H, 0, W + side, H + t.thickness, t.width)], BUTCHER, 1, [0, 1, 0],
    `${t.length}" x ${t.width}" x ${t.thickness}" maple butcher block, ${side}" over each end and ${t.overhang.front}" at the front -- at ${t.width}" deep it finishes flush with the door faces, where the kitchen counters get ${t.overhang.kitchenStandard}". Floor to the top of it is ${std.toeKickHeight} + ${H} + ${t.thickness} = ${std.toeKickHeight + H + t.thickness}".`,
    { grain: 'length', grainLength: t.length })];
  return {
    kind: 'prototype',
    view: { azimuth: -32, elevation: 22 },
    id: 'proto-top',
    label: 'Prototype butcher block top',
    subtitle: `${t.length}" x ${t.width}" x ${t.thickness}", ${side}" overhang each end`,
    parts,
  };
}

/**
 * The stud wall the test piece hangs on.
 *
 * Same datum as the carcass, which is what makes the assembly below free: y = 0
 * is the plane the LEDGER sets and the box's sides bear on, so the floor is at
 * -toeKickHeight and every wall part is placed from the same zero the cabinet
 * is. z = 0 is the front face of the rock, which is also the box's rear plane
 * -- the back lands on the rock, not on the ledger.
 *
 * The two braces are NOT drawn. They run about 31 degrees off vertical and
 * solid.mjs is axis-aligned boxes by design -- that restriction is what makes
 * the boundary extraction exact. A stair-stepped approximation of a brace
 * would be a drawing of something nobody is building.
 */
export function facadeModel(payload, std = STANDARDS) {
  const f = payload.prototype?.facade;
  if (!f || f.enabled === false) return null;
  const th = f.stock.thickness, wd = f.stock.width;       // 1 1/2 x 3 1/2
  const floor = -std.toeKickHeight;
  const rockZ0 = -f.rock.thickness;                        // rock front face at z = 0
  const frameZ1 = rockZ0, frameZ0 = rockZ0 - wd;
  const footY1 = floor + th;                               // feet under the bottom plate
  const plateY1 = footY1 + th;
  const studY1 = plateY1 + f.studLength;
  const parts = [];

  for (const [i, st] of f.studs.entries()) {
    parts.push(part(`Stud ${i + 1}`, [bx(st.left, plateY1, frameZ0, st.right, studY1, frameZ1)],
      SOFTWOOD, 2, [0, 0, -1],
      `${f.stock.nominal}, ${f.studLength}" long, centre at ${st.centre}". Crown every one the same way, crowns toward the face. Ends flush, the rest on ${f.studSpacing}" centres.`,
      { qty: f.studs.length }));
  }
  parts.push(part('Bottom plate', [bx(0, footY1, frameZ0, f.width, plateY1, frameZ1)],
    SOFTWOOD, 1, [0, -1, 0],
    `${f.width}" of ${f.stock.nominal} on the flat. The rock laps over its face, so it lives behind the wall. It sits on the feet, which is why the whole wall stands ${f.standoff}" off the floor and the rock is cut ${f.rock.cut.length}" and not ${f.height}".`));
  parts.push(part('Top plate', [bx(0, studY1, frameZ0, f.width, studY1 + th, frameZ1)],
    SOFTWOOD, 1, [0, 1, 0],
    `Single plate -- nothing is bearing on this wall from above.`));

  for (const [i, b] of f.behind.entries()) {
    parts.push(part(`Foot ${i + 1}`, [bx(b.left, floor, frameZ0 - f.feet.back, b.right, footY1, f.feet.forward)],
      SOFTWOOD, 1, [0, -1, 0],
      `${f.feet.length}" of ${f.stock.nominal} on the flat, under the bottom plate, centred on the stud at ${b.centre}". Runs ${f.feet.forward}" FORWARD through the toe-kick void and ${f.feet.back}" back. Forward is the direction a 48" wall actually tips, and the void is ${std.toeKickHeight}" tall so a ${th}" foot passes under the box without touching the plane the levelers set. A foot under a leveler would put the counter height out by the thickness of a ${f.stock.nominal}.`,
      { qty: f.feet.count }));
  }

  parts.push(part('Rock', [bx(0, floor + f.rock.bottomAboveFloor, rockZ0, f.width, floor + f.rock.bottomAboveFloor + f.rock.cut.length, 0)],
    DRYWALL, 2, [0, 0, 1],
    `${f.rock.label}, cut ${f.rock.cut.length}" x ${f.rock.cut.width}". It stops where the framing stops, which is ${f.standoff}" off the floor, not at the floor.`));

  parts.push(part('Ledger', [bx(0, -f.ledger.rip, 0, f.ledger.length, 0, th)],
    SOFTWOOD, 1, [0, 0, 1],
    `${f.stock.nominal} ripped to ${f.ledger.rip}" wide, top edge ${f.ledger.topAboveFloor}" off the floor -- which is this drawing's y = 0, the plane the box's sides bear on. Ripped and not left at ${wd}" because full width its bottom edge would hang below the bottom edge of the rock and bridge the gap the feet leave, and the one part whose level sets a counter height does not get to pivot on an unsupported edge. ${f.ledger.screws} screws at ${f.ledger.screwLength}": ${f.rock.thickness}" of rock plus ${th}" of ledger is ${f.rock.thickness + th}" gone before the screw reaches wood that holds.`));

  return {
    kind: 'facade',
    view: { azimuth: 148, elevation: 18 },
    id: 'proto-facade',
    label: 'Prototype wall facade',
    subtitle: `${f.width}" x ${f.height}", ${f.studs.length} studs at ${f.studSpacing}" centres -- braces not drawn`,
    note: `The ${f.braces.count} braces, ${f.braces.length}" at about ${f.braces.angle} degrees off vertical, are not in this model. solid.mjs is axis-aligned boxes on purpose and an angled part cannot be one. Everything the section is actually about -- the ledger as a shelf in the kick void, the box back landing on the rock, the feet passing under the box without touching it -- is square and is here.`,
    parts,
  };
}

/** The whole piece: the wall, the box on it, and the top. */
export function prototypePieceModel(payload, std = STANDARDS) {
  const f = payload.prototype?.facade;
  const cab = prototypeCab(payload);
  if (!cab) return null;
  const dx = f && f.enabled !== false ? f.cabinetLeft : 0;
  const shift = (m) => (m ? m.parts.map((pt) => ({ ...pt, solid: move(pt.solid, dx, 0, 0) })) : []);
  const wall = f && f.enabled !== false ? facadeModel(payload, std) : null;
  // The wall is CONTEXT here and the subject in proto-facade, which is why the
  // flag is set at this call site and not in facadeModel. It is the surface the
  // box hangs on: you need it to read the ledger and the reveal, and you need
  // to be able to look straight through it the moment you orbit behind it.
  const parts = [
    ...(wall ? wall.parts.map((pt) => ({ ...pt, context: true })) : []),
    ...shift(carcassModel(cab, std)),
    ...shift(prototypeTopModel(payload, std)),
  ];
  return {
    kind: 'prototype',
    view: { azimuth: -34, elevation: 18 },
    id: 'proto-piece',
    label: 'Prototype, the whole piece',
    subtitle: wall
      ? `${cab.box.width}" box on its ${f.width}" x ${f.height}" wall, ${cab.box.left || dx}" from the left`
      : `${cab.box.width}" box and its top`,
    note: 'Floor to the top of the slab is the toe kick plus the box plus the slab. The box stands on its own front levelers and only BEARS on the ledger; the feet run forward under it through the kick void and touch nothing.',
    parts,
    explodeDefault: 0,
  };
}

// ---- joint close-ups -----------------------------------------------------
//
// Every one of these is the real assembly above, cropped. Nothing here draws a
// joint a second time, so a close-up cannot drift from the cabinet it is in.

export const JOINTS = [
  { id: 'joint-bottom-dado', view: { azimuth: 40, elevation: 20 }, label: 'Bottom: stopped dado + rabbeted underside', cab: 'base',
    note: 'Why the bottom is rabbeted and not simply dropped in a dado: only the tongue enters the housing, the rabbet shoulder bears on the side below it, and the panel\'s underside finishes level with the sides\' bottom edges so the box has no feet in the air and the toe kick has no slot along its top.',
    crop: (g) => bx(-1, -1, g.D - 8, g.t + 3, g.bottomT + 3, g.D + 1) },
  { id: 'joint-bottom-front-corner', view: { azimuth: 45, elevation: 28 }, label: 'Bottom: notched front corner', cab: 'base',
    note: 'The dado dies half an inch short of the front edge, because that edge gets iron-on banding and banding will not lie flat over a notch. So the panel is notched to match, and nothing shows under the band.',
    crop: (g) => bx(-0.5, -0.5, g.D - 2.5, g.t + 1.5, g.bottomT + 1, g.D + 0.5) },
  { id: 'joint-top-notch', view: { azimuth: 40, elevation: 35 }, label: 'Base: stretcher in a top-edge notch', cab: 'base',
    note: 'Open at the top, so the stretcher drops straight in and nothing has to be notched off it. The only load a dado would add resistance to here is uplift, which does not exist on this part.',
    crop: (g) => bx(-1, g.H - 4, g.D - 7, g.t + 3, g.H + 1, g.D + 1) },
  { id: 'joint-back-rabbet', view: { azimuth: 128, elevation: 25 }, label: 'Base: back in a rear-edge rabbet', cab: 'base',
    note: 'A through cut, one fence setting, no stops and no corner notches -- the cheapest cut on the job. The back finishes flush with the sides so all three land on the wall together, and captured on both edges it cannot rack. That is what squares the box.',
    crop: (g) => bx(-1, g.H - 8, -1, g.t + 3, g.H + 1, g.backFront + 5) },
  { id: 'joint-wall-rail-notch', view: { azimuth: 132, elevation: 22 }, label: 'Wall: rail in a rear corner notch', cab: 'wall',
    note: 'The rail sits BEHIND the back with its rear face flush with the sides\' rear edges, so it is the rail and not the back that lands on the wall, and the wall screw passes through 3/4" of rail into the stud instead of 1/2" of back.',
    crop: (g) => bx(-1, g.H - 6, -1, g.t + 3, g.H + 1, g.backFront + 3) },
  { id: 'joint-wall-back-groove', view: { azimuth: 40, elevation: 15 }, label: 'Wall: back in a groove', cab: 'wall',
    note: 'The groove grips both faces, so this back cannot be pulled out rearward at all. It takes no fastener on its side edges -- they are glue only, and unreachable once the box is together.',
    crop: (g) => bx(-1, g.H / 2 - 3, -1, g.t + 3, g.H / 2 + 3, g.backFront + 3) },
  { id: 'joint-locking-rabbet', view: { azimuth: 42, elevation: 25 }, label: 'Drawer: locking rabbet, front corner', cab: 'drawer',
    note: 'Rabbet-and-dado form, the one this shop already has the setups for. Pull the front and the tongue bears on the lip of side over it, which is why the front\'s screws and the pull\'s bolts are no longer hanging off a glue line in end grain.',
    crop: (g) => bx(-0.5, -0.5, g.D - 2.5, g.th + 2, g.H + 0.5, g.D + 0.5) },
  { id: 'joint-drawer-bottom', view: { azimuth: 42, elevation: 30 }, label: 'Drawer: bottom tongue crossing the corner', cab: 'drawer',
    note: 'The bottom groove crosses both tongues of the front, so at each end the tongue is interrupted and leaves a short ear below the groove. Expected, and glued in the dado the ear does not care -- just do not lever on it dry-fitting.',
    crop: (g) => bx(-0.5, -0.5, g.D - 2.5, g.th + 2.5, 2, g.D + 0.5) },
  { id: 'joint-cope-and-stick', view: { azimuth: 40, elevation: 20 }, label: 'Shaker front: cope and stick', cab: 'front',
    note: 'The stick cutter leaves a 1/4" slot centred in 3/4" stock, and the rail\'s coped end is a tongue of the same thickness. Drawn square-edged: the decorative half of the profile is omitted, the fit is not.',
    crop: (g) => bx(-0.5, -0.5, -0.5, g.sx + 2.5, 3.5, g.T + 0.5) },
];

function jointModel(payload, j, std) {
  const pick = {
    base: () => payload.cabinets.find((c) => c.type === 'base'),
    wall: () => payload.cabinets.find((c) => c.type === 'wall'),
  };
  let model;
  if (j.cab === 'drawer') {
    const cab = payload.cabinets.find((c) => (c.fronts || []).some((f) => f.drawerBox));
    const f = cab.fronts.find((x) => x.drawerBox);
    model = drawerBoxModel(cab, f, std);
  } else if (j.cab === 'front') {
    const cab = payload.cabinets.find((c) => (c.fronts || []).some((x) => x.geometry));
    const f = cab.fronts.find((x) => x.geometry);
    model = fivePieceModel(cab, f, std);
  } else {
    model = carcassModel(pick[j.cab](), std);
  }
  const crop = j.crop(model.geom);
  // A close-up is one side's inner face and whatever lands in it, so the side
  // itself is pinned and only the housed parts come away. Letting the side
  // slide sideways just hides the housing behind the part that fills it.
  const parts = model.parts
    .map((p) => ({ ...p, explode: [0, p.explode[1], p.explode[2]], solid: clip(p.solid, crop), _rects: undefined, _lines: undefined }))
    .filter((p) => p.solid.length);
  return { kind: 'joint', id: j.id, view: j.view, label: j.label, subtitle: `${model.label}, cropped`, note: j.note, parts, geom: model.geom, explodeDefault: 0.9 };
}

/**
 * Pull the parts apart along the directions they assemble from. Amount 0 is
 * the assembled box; 1 pulls each part clear of the others. The distance is
 * scaled off the model, so a cropped joint and a whole carcass both come
 * apart at a sensible rate.
 */
export function explode(model, amount) {
  if (!amount) return model.parts;
  const b = bounds(model.parts.flatMap((p) => p.solid));
  const k = amount * EXPLODE_FRACTION * Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0);
  return model.parts.map((p) => {
    const [dx, dy, dz] = p.explode || [0, 0, 0];
    if (!dx && !dy && !dz) return p;
    return { ...p, solid: move(p.solid, dx * k, dy * k, dz * k), _rects: undefined, _lines: undefined };
  });
}

export { bounds, move, at };
