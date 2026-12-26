// The prototype's wall facade: a freestanding stud wall to hang the test
// cabinet on.
//
// The prototype on its own stands on four levelers, which rehearses the one
// thing the kitchen never does — every base cabinet in the kitchen is carried
// at the rear by a 2x4 ledger screwed through drywall into studs, and that
// scheme currently gets tried for the first time on demo week with nineteen
// boxes waiting. The facade is where it gets tried instead.
//
// What it has to be is a reference surface: dead flat, dead plumb, studs where
// the ledger screws go, 1/2" rock so the back of the box lands where the depth
// budget says it does. Built right, any reveal that will not come even on the
// prototype is the cabinet's fault and not the wall's — which is the opposite
// of the kitchen, where the wall is the suspect, and knowing the difference is
// most of what this piece buys.
//
// None of this is cabinet material: nothing here is nested, ripped to width or
// finished, so it does not go through the cut-list engine. It is framing, and
// framing is a length-packing problem — which is all this module is.

import { STANDARDS, MATERIALS, PROTOTYPE } from './defaults.mjs';
import { fmtIn } from './frac.mjs';

const money = (v) => Math.round(v * 100) / 100;
// Only one part on this thing has an irregular plural, and it is the one the
// whole wall stands on.
const plural = (word, n) => (n === 1 ? word : word === 'foot' ? 'feet' : `${word}s`);
const r16 = (v) => Math.round(v * 16) / 16;
const floor16 = (v) => Math.floor(v * 16) / 16;
const ceil16 = (v) => Math.ceil(v * 16) / 16;

/**
 * Cut a list of parts out of sticks of one length, first-fit-decreasing.
 *
 * Returns null if any single part is longer than a stick. The trim is one
 * squaring cut at one end of each stick — framing lumber arrives cut to length
 * and roughly square, so this is a quarter inch, not the inch of end check a
 * hardwood strip gets.
 */
function packSticks(parts, stickLen, trim, kerf) {
  const usable = stickLen - trim;
  const items = parts
    .flatMap((p) => Array.from({ length: p.qty }, () => ({ part: p.part, len: p.lengthIn })))
    .sort((a, b) => b.len - a.len);
  const sticks = [];
  for (const it of items) {
    if (it.len > usable + 1e-9) return null;
    let stick = sticks.find((s) => s.used + (s.items.length ? kerf : 0) + it.len <= usable + 1e-9);
    if (!stick) sticks.push((stick = { used: 0, items: [] }));
    stick.used = money(stick.used + (stick.items.length ? kerf : 0) + it.len);
    stick.items.push(it);
  }
  return sticks.map((s, i) => ({
    index: i + 1,
    used: s.used,
    left: money(usable - s.used),
    items: s.items.map((x) => ({ part: x.part, lengthIn: x.len })),
  }));
}

/**
 * Pick the stick length to buy.
 *
 * Cheapest wins; ties go to the SHORTER stick, because a tie between four
 * 12-footers and three 16-footers is not a tie in a car park. Price per foot
 * is flat across lengths here, so the whole contest is packing yield.
 */
function planStock(parts, lengthsIn, pricePerLf, trim, kerf) {
  const options = [];
  for (const lengthIn of [...new Set(lengthsIn)].sort((a, b) => a - b)) {
    const sticks = packSticks(parts, lengthIn, trim, kerf);
    if (!sticks) continue;
    const lf = money((sticks.length * lengthIn) / 12);
    options.push({
      lengthIn,
      lengthFt: Math.round(lengthIn / 12),
      count: sticks.length,
      lf,
      cost: money(lf * pricePerLf),
      pricePerLf,
      offcutLf: money(sticks.reduce((a, s) => a + s.left, 0) / 12),
      sticks,
    });
  }
  if (!options.length) return null;
  const best = [...options].sort((a, b) => a.cost - b.cost || a.lengthIn - b.lengthIn)[0];
  return { ...best, options: options.map(({ sticks, ...o }) => o) };
}

/**
 * Plan the facade.
 *
 * opts.cabinetWidth     the box it has to carry, so the stud layout can be
 *                       checked against it rather than assumed
 * opts.planMaterialKeys material keys the kitchen already buys
 */
export function planFacade(cfg = {}, std = STANDARDS, materials = MATERIALS, opts = {}) {
  const f = { ...PROTOTYPE.facade, ...cfg };
  if (f.enabled === false) return null;

  const stockEntry = materials.lumber[f.stock];
  const rockEntry = materials.construction?.[f.rock];
  const warnings = [];
  if (!stockEntry) return null;

  const t = f.stockThickness;          // 1 1/2" — a plate's thickness, a stud's depth
  const w = f.stockWidth;              // 3 1/2" — the wall's thickness
  const rockT = f.rockThickness;
  const width = f.width;
  // Default height is derived, not chosen: floor to the underside of where the
  // kitchen's wall cabinets start. That makes the whole backsplash field real.
  const height = f.height ?? (std.counterHeight + std.backsplashGap);
  const plates = 2;                    // single bottom, single top
  // The feet go UNDER the bottom plate, so the whole wall stands one foot
  // thickness off the floor and the studs lose it out of their length. That
  // standoff is not cosmetic: the rock stops where the plate stops, and the
  // ledger has to sit wholly ON the rock or it pivots on its bottom edge —
  // which on the one part whose level sets the height of a kitchen is not
  // something to find out later. So the ledger is ripped to suit, the same way
  // the kitchen's own ledger is ripped.
  const standoff = t;
  const studLength = r16(height - plates * t - standoff);

  // ---- stud layout ------------------------------------------------------
  // End studs flush with the ends so the rock lands on them; the rest on the
  // kitchen's own 16" centres, measured from the left edge.
  const centres = [r16(w / 2)];
  for (let c = f.studSpacing; c <= width - w; c += f.studSpacing) centres.push(c);
  if (width - w / 2 - centres[centres.length - 1] > 1e-9) centres.push(r16(width - w / 2));
  const studs = centres.map((centre) => ({ centre, left: r16(centre - w / 2), right: r16(centre + w / 2) }));

  // What the cabinet actually lands on, sitting centred. This is the number
  // the whole facade exists for: a ledger screwed to one stud is a shelf
  // bracket, not the kitchen's support scheme.
  const cabWidth = opts.cabinetWidth ?? PROTOTYPE.cabinet.width;
  const cabLeft = r16((width - cabWidth) / 2);
  const behind = studs.filter((s) => s.left >= cabLeft - 1e-9 && s.right <= cabLeft + cabWidth + 1e-9);
  if (behind.length < 2) {
    warnings.push(`only ${behind.length} stud${behind.length === 1 ? '' : 's'} falls behind the ${fmtIn(cabWidth)}" cabinet — the ledger wants at least two, which is what the kitchen gives it`);
  }

  // ---- feet -------------------------------------------------------------
  // The feet are what makes it stand, and they run BOTH ways. Backward only
  // does nothing about tipping forward, and forward is only available because
  // the cabinet box starts 4 1/2" off the floor and its kick is set back 3" —
  // so a 2x4 on the flat runs under the box, inside the toe-kick void, 1 1/2"
  // tall in a 4 1/2" gap, without ever touching the plane the levelers set.
  const finishedDepth = r16(std.baseBoxDepth + std.doorThickness);
  const kickLine = r16(finishedDepth - std.toeKickSetback);   // kick face, off the rock
  // Centre of the plate measured back from the rock face; the foot is centred
  // on it, so this is half the difference between the two projections.
  const plateCentre = rockT + w / 2;
  // As long as the toe-kick void allows, less a clearance — the tip stops short
  // of the kick face rather than at it, because a chop saw does not cut to the
  // sixteenth and a foot that pokes out past the kick is a foot you trip on.
  const maxFoot = floor16(2 * (kickLine - f.footClearance + plateCentre));
  const footLength = maxFoot;
  const footForward = r16(footLength / 2 - plateCentre);      // in front of the rock face
  const footBack = r16(footLength / 2 + plateCentre - (rockT + w));
  const kickClear = r16(kickLine - footForward);
  if (footLength < f.footMin) warnings.push(`the toe-kick void only allows a ${fmtIn(footLength)}" foot, which is not enough of a lever to keep ${fmtIn(height)}" of wall upright on its own`);
  if (kickClear < 0) warnings.push(`the feet project ${fmtIn(footForward)}" past the rock face against a kick line at ${fmtIn(kickLine)}" — they would stand proud of the toe kick`);

  // ---- braces -----------------------------------------------------------
  const braceRise = r16(f.braceHeight - t);
  const braceLength = ceil16(Math.hypot(footBack, braceRise));
  const frameHeight = r16(studLength + plates * t);
  const frameDiagonal = Math.hypot(width, frameHeight);
  const braceAngle = Math.round((Math.atan2(footBack, braceRise) * 180) / Math.PI);

  // ---- what it weighs, and what it takes to push over -------------------
  // Worth a real number rather than "it should be fine": this thing stands in
  // a shop next to you with nothing hung on it for as long as it takes to
  // build the box.
  const parts = [
    { part: 'Stud', qty: studs.length, lengthIn: studLength,
      note: `crown every one the same way, crowns toward the face. ${studs.length} studs: ends flush, the rest on ${f.studSpacing}" centres` },
    { part: 'Bottom plate', qty: 1, lengthIn: width, note: 'the rock laps over its face, so it lives behind the wall' },
    { part: 'Top plate', qty: 1, lengthIn: width, note: 'single plate — nothing is bearing on this wall from above' },
    { part: 'Foot', qty: 2, lengthIn: footLength,
      note: `on the flat under the bottom plate, centred on the studs at ${behind.map((s) => `${fmtIn(s.centre)}"`).join(' and ') || 'the inner studs'}. Runs ${fmtIn(footForward)}" forward through the toe-kick void and ${fmtIn(footBack)}" back` },
    { part: 'Brace', qty: 2, lengthIn: braceLength,
      note: `foot tip up to its own stud, about ${braceAngle}° off vertical. Cut to fit at both ends` },
    { part: 'Ledger', qty: 1, lengthIn: width,
      note: `ripped to ${fmtIn(std.ledgerHeightAboveFloor - standoff)}" wide, top edge ${fmtIn(std.ledgerHeightAboveFloor)}" off the floor — that width is what puts its bottom edge on the bottom edge of the rock instead of over the gap under it. The kitchen's own ledger detail, full size` },
  ];
  const partLf = money(parts.reduce((a, p) => a + (p.qty * p.lengthIn) / 12, 0));
  const stock = planStock(parts, f.stockLengthsIn, stockEntry.price, f.endTrim, std.kerf);
  if (!stock) warnings.push('no stock length in the catalog is long enough for the longest part on the facade');

  // Only the standing wall counts — the ledger is screwed to it and the feet
  // are under it, but nothing here is the cabinet, which brings its own weight
  // onto its own levelers.
  const standingLf = money(parts.filter((p) => p.part !== 'Ledger').reduce((a, p) => a + (p.qty * p.lengthIn) / 12, 0));
  const rockSqFt = money((width * (height - t)) / 144);
  const weight = Math.round(standingLf * f.stockWeightPerLf + rockSqFt * f.rockWeightPerSqFt);
  // Tipping, either way, about the tip of a foot. The centre of mass sits
  // essentially over the plate; the arm is whatever the foot projects past it.
  const tipArm = r16(footLength / 2);
  const tipForce = Math.round((weight * tipArm) / height);

  // ---- rock -------------------------------------------------------------
  // The rock covers the plates, not the standoff — bottom edge flush with the
  // underside of the bottom plate, which is where a real wall's rock stops too.
  const rockHeight = r16(height - standoff);
  const rockFits = width <= f.rockSheet.width + 1e-9 && rockHeight <= f.rockSheet.length + 1e-9;
  if (!rockFits) warnings.push(`a ${fmtIn(width)}" × ${fmtIn(rockHeight)}" face does not come off one ${f.rockSheet.width} × ${f.rockSheet.length} sheet in one piece`);
  const rockSheets = rockFits ? 1 : Math.ceil((width * rockHeight) / (f.rockSheet.width * f.rockSheet.length));
  const rock = {
    key: f.rock,
    label: rockEntry?.label || f.rock,
    thickness: rockT,
    sheets: rockSheets,
    sheet: `${f.rockSheet.width / 12} x ${f.rockSheet.length / 12}`,
    cut: { length: rockHeight, width },
    bottomAboveFloor: standoff,
    offcut: rockFits ? { length: r16(f.rockSheet.length - rockHeight), width } : null,
    sqFt: rockSqFt,
    fieldSqFt: money((width * (height - std.counterHeight)) / 144),
  };

  // ---- screws -----------------------------------------------------------
  // Counted rather than guessed, because one of the counts is a spec: the
  // ledger screw has to get through 1/2" of rock and 1 1/2" of ledger before
  // it reaches wood that holds, and that is the kitchen's arithmetic too.
  const framingJoints = studs.length * 2 + parts.find((p) => p.part === 'Foot').qty + 2 * parts.find((p) => p.part === 'Brace').qty;
  const screws = {
    framing: framingJoints * f.screwsPerJoint,
    drywall: studs.length * Math.ceil(height / f.rockScrewSpacing) + 2 * Math.ceil(width / f.rockScrewSpacing),
    ledger: studs.length * f.ledgerScrewsPerStud,
    ledgerLength: f.ledgerScrewLength,
    ledgerBite: r16(f.ledgerScrewLength - rockT - t),
    shortBite: r16(3 - rockT - t),
  };

  // ---- the bill ---------------------------------------------------------
  const seen = opts.planMaterialKeys || new Set();
  const lines = [];
  if (stock) {
    lines.push({
      category: 'Wall facade', key: f.stock,
      item: `${stockEntry.label.replace(/ \(.*\)$/, '')} — ${stock.count} × ${stock.lengthFt}-ft`,
      qty: stock.lf, unit: 'lf', unitPrice: stockEntry.price, total: stock.cost,
      newToPlan: !seen.has(f.stock),
      note: `${partLf} lf of parts out of ${stock.lf} lf. ${stock.count} × ${stock.lengthFt}-ft is the cheapest way to cut ${parts.reduce((a, p) => a + p.qty, 0)} pieces`
        + (stock.options.length > 1
          ? `; the same parts out of 8-footers take ${stock.options.find((o) => o.lengthIn === 96)?.count ?? '—'} sticks`
          : '')
        + `. About ${money(stock.offcutLf)} lf left over, which the kitchen's own ledger eats`,
    });
  }
  if (rockEntry) {
    lines.push({
      category: 'Wall facade', key: f.rock, item: rockEntry.label,
      qty: rockSheets, unit: 'sheet', unitPrice: rockEntry.price, total: money(rockSheets * rockEntry.price),
      newToPlan: !seen.has(f.rock),
      note: `one cut at ${fmtIn(height)}" gives the ${fmtIn(width)}" × ${fmtIn(height)}" face`
        + (rock.offcut ? ` and leaves ${fmtIn(rock.offcut.width)}" × ${fmtIn(rock.offcut.length)}" over` : ''),
    });
  }
  for (const [key, qty, note] of [
    ['screws-framing-box', 1, `${screws.framing} screws into ${framingJoints} joints, ${f.screwsPerJoint} a joint`],
    ['screws-drywall-box', 1, `about ${screws.drywall} into the studs and plates`],
    ['screws-ledger-4in', 1, `${screws.ledger} into the studs, ${f.ledgerScrewsPerStud} a stud — ${fmtIn(screws.ledgerBite)}" of bite past the rock and the ledger`],
  ]) {
    const e = materials.construction?.[key];
    if (!e) continue;
    lines.push({
      category: 'Wall facade', key, item: e.label, qty, unit: e.unit, unitPrice: e.price,
      total: money(qty * e.price), newToPlan: !seen.has(key), note,
    });
  }
  const total = money(lines.reduce((a, l) => a + l.total, 0));

  // ---- build order ------------------------------------------------------
  const steps = [
    `Cut the facade: ${parts.map((p) => `${p.qty} × ${fmtIn(p.lengthIn)}" ${plural(p.part.toLowerCase(), p.qty)}`).join(', ')}`
      + (stock ? `, out of ${stock.count} × ${stock.lengthFt}-ft ${f.stock}` : ''),
    `Lay the frame out flat: plates top and bottom, ${studs.length} studs — the end ones flush with the ends so the rock lands on them, the inner ones at ${studs.slice(1, -1).map((s) => `${fmtIn(s.centre)}"`).join(' and ')} on centre from the left edge. Sight every stud for crown first and turn them all the same way, crowns toward the face`,
    `Screw through the plates into the end grain of each stud, ${f.screwsPerJoint} a joint. Then measure both diagonals across the frame: ${fmtIn(frameDiagonal)}" and equal. Square it now — once the rock is on, it is whatever it is`,
    `Straightedge or string the FACE of the studs before any rock goes on, and plane or shim anything proud of the line. This is the one wall in the whole project you get to make flat on purpose, and that is its job: ${fmtIn(std.revealOuter, 32)}" reveals on a frameless box are judged against the plane the box lands on, so if the prototype's reveals come out uneven you want the wall to be above suspicion`,
    `Screw the two feet flat to the underside of the bottom plate, centred on the studs at ${behind.map((s) => `${fmtIn(s.centre)}"`).join(' and ')}. They run ${fmtIn(footForward)}" forward of the rock face and ${fmtIn(footBack)}" back. Forward they pass under the box inside the toe-kick void — ${fmtIn(t)}" tall in a ${fmtIn(std.toeKickHeight)}" gap, tips ${fmtIn(kickClear)}" behind the ${fmtIn(kickLine)}" kick line, and clear of every leveler`,
    `Brace each foot back to its own stud with the ${fmtIn(braceLength)}" pieces, about ${braceAngle}° off vertical, cut to fit at both ends. Without the braces the feet are two screws in end grain and the wall hinges on them`,
    `Cut the rock to ${fmtIn(width)}" × ${fmtIn(rockHeight)}" — one cut off a ${f.rockSheet.width / 12} x ${f.rockSheet.length / 12} sheet — and hang it with its bottom edge flush with the UNDERSIDE of the bottom plate, screws into every stud and both plates. That is ${fmtIn(rockHeight)}" and not ${fmtIn(height)}" because the wall stands ${fmtIn(standoff)}" off the floor on its feet, and the rock stops where the framing stops, exactly as it does on a real wall. No tape and no mud — the back of a cabinet does not care, and the only reason to finish it is if you want to try the substrate question the tile sub will ask about`,
    `Stand it up. At about ${weight} lb with nothing on it, it takes roughly ${tipForce} lb at the top plate to tip it either way over a foot tip — enough to work beside, not enough to lean a sheet of plywood against. Until the box is on it, keep a weight on the rear feet or a clamp to the bench`,
    `Rip the ledger to ${fmtIn(std.ledgerHeightAboveFloor - standoff)}" wide. Full ${fmtIn(w)}" and its bottom edge hangs ${fmtIn(standoff)}" below the bottom edge of the rock, over the gap the feet leave — which means the one part in this project whose level sets the height of a kitchen would be pivoting on an unsupported edge. The kitchen's ledger gets ripped too`,
    `Snap a level line at ${fmtIn(std.ledgerHeightAboveFloor)}" off the HIGH point of the floor and screw the ${fmtIn(width)}" ledger to every stud, ${f.ledgerScrewsPerStud} × ${fmtIn(f.ledgerScrewLength)}" structural screws a stud. ${fmtIn(rockT)}" of rock plus ${fmtIn(t)}" of ledger is ${fmtIn(rockT + t)}" gone before the screw reaches the stud, so a 3" screw leaves ${fmtIn(screws.shortBite)}" of bite and a ${fmtIn(f.ledgerScrewLength)}" leaves ${fmtIn(screws.ledgerBite)}". The kitchen's ledger has exactly this arithmetic and carries nineteen boxes`,
  ];
  const installSteps = [
    `Set the box on the ledger and wind the ${PROTOTYPE.extraRearLevelers || 2} rear levelers clear of the floor — against a wall the ledger carries the back, which is the whole point, and a rear leveler still touching is a third support fighting the other two. Two front levelers take up the floor, same as the kitchen`,
    `Screw through the back of the box into the ledger, two screws, and check both diagonals and the reveals again. A box that read square on the bench and crooked on the wall was racked by the shimming, and that is what happens to ${opts.kitchenCabinets ?? 19} boxes on install day`,
  ];

  // ---- the numbers to take off it ---------------------------------------
  const checks = [
    { group: 'Wall facade', item: 'Facade: width across the top plate', target: width, tol: 1 / 16,
      why: 'It is one drywall width on purpose, so the rock needs no rip and both edges land on a stud.' },
    { group: 'Wall facade', item: 'Facade: height to the top of the top plate, off the floor', target: height, tol: 1 / 8,
      why: `${fmtIn(std.counterHeight)}" counter + ${fmtIn(std.backsplashGap)}" of backsplash gap — floor to where the kitchen's wall cabinets start. Above the block it is ${money((width * (height - std.counterHeight)) / 144)} sq ft of real backsplash field. Measured off the floor, so it includes the ${fmtIn(standoff)}" the feet hold it up by.` },
    { group: 'Wall facade', item: 'Rock: bottom edge flush with the underside of the bottom plate', target: standoff, tol: 1 / 16,
      why: `The wall stands on its feet, so the framing starts ${fmtIn(standoff)}" up and the rock stops with it. What this check is really protecting is the ledger: ripped to ${fmtIn(std.ledgerHeightAboveFloor - standoff)}" its bottom edge lands exactly here, fully backed. Any lower and it is bridging the gap the feet leave.` },
    { group: 'Wall facade', item: 'Frame: both diagonals, corner to corner', target: frameDiagonal, tol: 1 / 8,
      why: `Across the frame itself — ${fmtIn(width)}" × ${fmtIn(frameHeight)}", which is the facade less the ${fmtIn(standoff)}" the feet hold it up by. Measure both. Equal means square, and square is cheap to fix before the rock goes on and impossible after.` },
    { group: 'Wall facade', item: 'Face of the studs: deviation from a string line', target: 0, tol: 1 / 16,
      why: 'Shim or plane anything proud. This is the reference plane the box lands on — build it flat and an uneven reveal on the prototype is the box, not the wall. In the kitchen it is the other way round, and the only way to tell them apart is to have met a wall you know is flat.' },
    { group: 'Wall facade', item: 'Rock face: out of plumb, top to bottom', target: 0, tol: 1 / 16,
      why: 'Out of plumb and the box leans, the block does not sit level front to back, and the overhang arithmetic is measured off a slope.' },
    ...studs.slice(1, -1).map((s) => ({
      group: 'Wall facade', item: `Stud centre at ${fmtIn(s.centre)}" from the left edge`, target: s.centre, tol: 1 / 8,
      why: `Mark it on the rock before you lose it. What matters is not the ${f.studSpacing}" — it is that ${behind.length} studs fall behind the ${fmtIn(cabWidth)}" cabinet, so the ledger is screwed the way the kitchen's is and not into one stud and a prayer.`,
    })),
    { group: 'Wall facade', item: 'Ledger: top edge above the floor', target: std.ledgerHeightAboveFloor, tol: 1 / 32,
      why: 'The one number that sets the height of an entire kitchen. Off here and every counter and every door line is off — and in the kitchen it is set off the floor\'s high point, with the front levelers taking up the low spots.' },
    { group: 'Wall facade', item: 'Ledger: level end to end', targetText: 'dead level, both ways off the bubble', tol: null,
      why: 'Check it, then flip the level end for end and check it again. A level that reads 1/32" out in one direction reads it the other way round when you turn it over, and this is the one place in the project where that matters.' },
    { group: 'Wall facade', item: 'Feet: clearance under the box to the leveler plane', targetText: `${fmtIn(t)}" of foot in a ${fmtIn(std.toeKickHeight)}" void, nothing touching`, tol: null,
      why: 'Sight along the floor under the box. If a foot is carrying any of the cabinet, the stackup is measured off the foot and not the floor, and the counter height is wrong by the thickness of a 2x4 on the flat.' },
    { group: 'Wall facade', item: 'Feet: tips behind the toe-kick line', target: kickClear, tol: 1 / 8,
      why: `${fmtIn(footForward)}" of foot in front of the rock against a kick face at ${fmtIn(kickLine)}".` },
    { group: 'Wall facade', item: 'Box on the ledger: finished depth off the rock face, doors shut', target: finishedDepth, tol: 1 / 16,
      why: `${fmtIn(std.baseBoxDepth)}" box + ${fmtIn(std.doorThickness)}" door. The counter is ${fmtIn(std.counterDepth)}" of stock and the overhang is ${fmtIn(std.counterOverhang)}", so there is nothing spare in this number — anything scribed off the back edge in the kitchen comes straight out of the overhang.` },
    { group: 'Wall facade', item: 'Box on the ledger: back edge of the block against the rock', targetText: 'closed along the whole length', tol: null,
      why: 'If the gap opens at one end, the face of the box is not parallel to the wall. In the kitchen that is what shimming the boxes out to a straight face line is for, and the tile covers what is left. Here there is nothing to blame but the box.' },
    { group: 'Wall facade', item: 'Box on the ledger: counter height off the floor', target: std.counterHeight, tol: 1 / 16,
      why: `${fmtIn(std.toeKickHeight)}" of ledger height + ${fmtIn(std.baseBoxHeight)}" box + ${fmtIn(std.counterThickness)}" block, carried at the back by the ledger instead of by two more levelers. Same stackup, different support — this is the one the kitchen actually uses.` },
  ];

  return {
    width, height, studLength, plates, standoff, frameHeight, frameDiagonal: r16(frameDiagonal),
    stockKey: f.stock,
    stock: { nominal: '2x4', thickness: t, width: w, ...(stock || {}) },
    studs, studSpacing: f.studSpacing, behind, cabinetWidth: cabWidth, cabinetLeft: cabLeft,
    feet: { count: 2, length: footLength, forward: footForward, back: footBack,
            maxLength: maxFoot, kickLine, kickClear, clearance: f.footClearance, thickness: t },
    braces: { count: 2, length: braceLength, angle: braceAngle, atHeight: f.braceHeight, rise: braceRise },
    ledger: { length: width, rip: r16(std.ledgerHeightAboveFloor - standoff),
              topAboveFloor: std.ledgerHeightAboveFloor, screws: screws.ledger,
              screwLength: f.ledgerScrewLength, bite: screws.ledgerBite, shortBite: screws.shortBite },
    rock, screws, parts, partLf, finishedDepth,
    weight, tipForce, tipArm,
    lines, total, steps, installSteps, checks,
    hours: f.hours,
    warnings,
  };
}
