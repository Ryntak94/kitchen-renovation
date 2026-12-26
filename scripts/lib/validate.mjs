// Layout sanity checks. These are the mistakes that are cheap to fix on paper
// and expensive to fix after the sheets are cut.

import { STANDARDS, CABINET_TYPES } from './defaults.mjs';
import { cabinetBox, frontLayout } from './cutlist.mjs';
import { fmtIn } from './frac.mjs';

const f = (v) => fmtIn(v, 16);

const MIN_CLEARANCES = {
  walkwaySingleCook: 42,
  walkwayTwoCook: 48,
  sinkToWallMin: 3,
  landingBesideRange: 12,
  landingBesideSink: 18,
  dishwasherToSink: 36,
  rangeToWallCabinetAbove: 30, // with a hood; 24" is the absolute minimum
  doorSwingClearance: 2,
};

export function validate(kitchen, std = { ...STANDARDS, ...(kitchen.standards || {}) }) {
  const issues = [];
  const add = (severity, scope, message, fix) => issues.push({ severity, scope, message, fix });

  const walls = kitchen.walls || [];
  // Expand each diagonal corner into its second leg so the overlap, filler and
  // countertop-support checks see the space it actually takes on both walls.
  const cabinets = (kitchen.cabinets || []).flatMap((c) =>
    c.corner?.wall
      ? [c, { ...c, wall: c.corner.wall, position: c.corner.position, secondLeg: true }]
      : [c]);
  const appliances = kitchen.appliances || [];
  const wallById = Object.fromEntries(walls.map((w) => [w.id, w]));

  // ---- cabinets fit their walls, and do not overlap each other -----------
  for (const wall of walls) {
    const onWall = cabinets.filter((c) => c.wall === wall.id);
    const tierOf = (c) => (c.type === 'corner' ? 'base' : c.type);
    for (const tier of ['base', 'wall', 'tall']) {
      const tierCabs = onWall.filter((c) => tierOf(c) === tier).sort((a, b) => a.position - b.position);
      for (const c of tierCabs) {
        const end = c.position + c.width;
        if (c.position < -0.01) add('error', c.id, `starts at ${f(c.position)}" — before the start of wall ${wall.id}`, 'Fix the position.');
        if (end > wall.length + 0.01) {
          add('error', c.id, `runs to ${f(end)}" but wall ${wall.id} is only ${f(wall.length)}" long`, `Reduce the width by ${f(end - wall.length)}" or move it.`);
        }
      }
      for (let i = 1; i < tierCabs.length; i++) {
        const prev = tierCabs[i - 1];
        const cur = tierCabs[i];
        const prevEnd = prev.position + prev.width;
        if (cur.position < prevEnd - 0.01) {
          add('error', `${prev.id}/${cur.id}`, `overlap by ${f(prevEnd - cur.position)}" on wall ${wall.id}`, 'Move one, or narrow one.');
        } else if (cur.position > prevEnd + 0.01) {
          const gap = cur.position - prevEnd;
          const occupiedByAppliance = appliances.some(
            (a) => a.wall === wall.id && a.position < cur.position - 0.01 && a.position + a.width > prevEnd + 0.01
          );
          if (!occupiedByAppliance) {
            add(gap > 4 ? 'warning' : 'info', `${prev.id}/${cur.id}`,
              `${f(gap)}" gap between them on wall ${wall.id}`,
              gap > 4 ? 'Widen a cabinet or confirm an appliance goes here.' : `Cut a ${f(gap)}" filler strip.`);
          }
        }
      }
      // Trailing / leading gaps against the wall ends
      if (tierCabs.length) {
        const first = tierCabs[0];
        const last = tierCabs[tierCabs.length - 1];
        const lead = first.position;
        const trail = wall.length - (last.position + last.width);
        if (lead > 0.125 && lead <= 4) add('info', first.id, `${f(lead)}" to the start of wall ${wall.id}`, `Cut a ${f(lead)}" filler strip.`);
        if (trail > 0.125 && trail <= 4) add('info', last.id, `${f(trail)}" to the end of wall ${wall.id}`, `Cut a ${f(trail)}" filler strip.`);
      }
    }
  }

  // ---- appliances do not land inside a cabinet --------------------------
  for (const a of appliances) {
    const wall = wallById[a.wall];
    if (!wall) { add('error', a.id || a.kind, `references unknown wall "${a.wall}"`); continue; }
    const aEnd = a.position + a.width;
    if (aEnd > wall.length + 0.01) add('error', a.id || a.kind, `extends ${f(aEnd - wall.length)}" past the end of wall ${a.wall}`);

    if (a.kind === 'range' || a.kind === 'cooktop' || a.kind === 'fridge' || a.kind === 'dishwasher') {
      const clash = cabinets.filter(
        (c) => c.wall === a.wall && c.type === 'base' && c.position < aEnd - 0.01 && c.position + c.width > a.position + 0.01
      );
      // A dishwasher and a cooktop sit in/under cabinetry by design; a range
      // and a fridge need an empty slot.
      if (clash.length && (a.kind === 'range' || a.kind === 'fridge')) {
        add('error', a.id || a.kind, `${a.kind} at ${f(a.position)}"–${f(aEnd)}" on wall ${a.wall} overlaps ${clash.map((c) => c.id).join(', ')}`, 'Leave an open slot for it.');
      }
      if (a.kind === 'cooktop' && !clash.length) {
        add('warning', a.id || a.kind, `cooktop at ${f(a.position)}" has no base cabinet beneath it`, 'A cooktop needs a cabinet to drop into.');
      }
      if (a.kind === 'dishwasher' && clash.length) {
        add('warning', a.id || a.kind, `dishwasher overlaps ${clash.map((c) => c.id).join(', ')}`, 'A dishwasher needs its own open bay, not a cabinet.');
      }
    }

    // Landing space either side of a range or cooktop
    if (a.kind === 'range' || a.kind === 'cooktop') {
      const left = a.position;
      const right = wall.length - aEnd;
      if (left < MIN_CLEARANCES.landingBesideRange && left > 0.5) {
        add('warning', a.id || a.kind, `only ${f(left)}" of counter to the left of the ${a.kind} (want ${MIN_CLEARANCES.landingBesideRange}")`, 'Shift the run or accept the tight landing.');
      }
      if (right < MIN_CLEARANCES.landingBesideRange && right > 0.5) {
        add('warning', a.id || a.kind, `only ${f(right)}" of counter to the right of the ${a.kind} (want ${MIN_CLEARANCES.landingBesideRange}")`, 'Shift the run or accept the tight landing.');
      }
      // Wall cabinets directly above
      const above = cabinets.filter(
        (c) => c.wall === a.wall && c.type === 'wall' && c.position < aEnd - 0.01 && c.position + c.width > a.position + 0.01
      );
      if (above.length) {
        // An over-the-range microwave is the hood.
        const hood = appliances.find((x) => (x.kind === 'hood' || x.kind === 'microwave') && x.wall === a.wall
          && x.position < aEnd - 0.01 && x.position + x.width > a.position + 0.01);
        const clearsHood = hood?.bottomHeight != null && hood?.height != null
          && above.every((c) => (c.bottomHeight ?? (std.counterHeight + std.backsplashGap)) >= hood.bottomHeight + hood.height - 0.01);
        if (hood && clearsHood) {
          add('info', above.map((c) => c.id).join(', '),
            `sits above the ${hood.kind}, which sits above the ${a.kind}`,
            'Confirm the microwave manual\'s clearance to the cabinet above it.');
        } else {
          add(hood ? 'info' : 'warning', above.map((c) => c.id).join(', '),
            `sits directly above the ${a.kind}`,
            hood ? 'Confirm the hood height leaves the clearance the range specifies.' : `No hood listed. Keep at least ${MIN_CLEARANCES.rangeToWallCabinetAbove}" above the cooking surface, and check the range manual.`);
        }
      }
    }

    if (a.kind === 'sink') {
      const host = cabinets.find(
        (c) => c.wall === a.wall && c.type === 'base' && c.position <= a.position + 0.01 && c.position + c.width >= aEnd - 0.01
      );
      if (!host) {
        add('error', a.id || 'sink', `sink at ${f(a.position)}"–${f(aEnd)}" is not fully inside a single base cabinet`, 'Widen or reposition the sink base.');
      } else {
        const box = cabinetBox(host, std);
        const interior = box.width - 2 * std.caseThickness;
        const sinkNeeds = a.width + 1.5; // rim bearing + room to drop it in
        if (sinkNeeds > interior) {
          add('error', host.id, `a ${f(a.width)}" sink will not fit a ${f(box.width)}" cabinet (${f(interior)}" interior, needs ~${f(sinkNeeds)}")`, `Go to a ${f(Math.ceil((sinkNeeds + 2 * std.caseThickness) / 3) * 3)}" sink base.`);
        } else if (interior - sinkNeeds < 1) {
          add('info', host.id, `the ${f(a.width)}" sink leaves only ${f(interior - a.width)}" of play in a ${f(box.width)}" cabinet`, 'Workable, but confirm the sink\'s real cut-out dimension first.');
        }
        if ((host.front?.kind || '') !== 'sink') {
          add('info', host.id, `hosts the sink but its front is set to "${host.front?.kind}"`, 'Set the front kind to "sink" so the cut list omits a drawer that cannot exist.');
        }
      }
      const dw = appliances.find((x) => x.kind === 'dishwasher' && x.wall === a.wall);
      if (dw) {
        const gap = dw.position > a.position ? dw.position - aEnd : a.position - (dw.position + dw.width);
        if (gap > MIN_CLEARANCES.dishwasherToSink) {
          add('warning', 'dishwasher', `is ${f(gap)}" from the sink`, `Keep it within ${MIN_CLEARANCES.dishwasherToSink}" of the sink or the plumbing run gets awkward.`);
        }
      }
    }
  }

  // ---- appliances mounted above the counter ----------------------------
  for (const a of appliances) {
    if (a.bottomHeight == null || a.height == null) continue;
    const top = a.bottomHeight + a.height;
    if (top > std.ceilingHeight + 0.01) {
      add('error', a.id || a.kind, `top lands at ${f(top)}" against a ${f(std.ceilingHeight)}" ceiling`);
    }
    if (a.kind === 'microwave' || a.kind === 'hood') {
      const cooking = appliances.find((x) => (x.kind === 'range' || x.kind === 'cooktop') && x.wall === a.wall);
      if (cooking) {
        const clear = a.bottomHeight - std.counterHeight;
        // A microwave is designed to sit low; a canopy hood is not.
        const min = a.kind === 'hood' ? 24 : 13;
        const want = a.kind === 'hood' ? 30 : 18;
        if (clear < min) {
          add('error', a.id || a.kind, `only ${f(clear)}" above the cooking surface — ${a.kind === 'hood' ? 'a canopy hood wants 24" minimum' : 'manufacturers want 13" minimum for an over-the-range unit'}`, 'Raise it.');
        } else if (clear < want) {
          add('info', a.id || a.kind, `${f(clear)}" above the cooking surface`, `Within spec but under the usual ${want}" recommendation. Check the manual.`);
        }
        if (Math.abs(a.width - cooking.width) > 0.01) {
          add('warning', a.id || a.kind, `is ${f(a.width)}" wide over a ${f(cooking.width)}" ${cooking.kind}`, 'These normally match.');
        }
      }
    }
  }

  // ---- windows and wall cabinets ---------------------------------------
  for (const wall of walls) {
    for (const op of wall.openings || []) {
      const opEnd = op.start + op.width;
      const wallCabs = cabinets.filter(
        (c) => c.wall === wall.id && c.type !== 'base' && c.position < opEnd - 0.01 && c.position + c.width > op.start + 0.01
      );
      if (wallCabs.length) {
        const cabBottom = std.counterHeight + std.backsplashGap;
        if (op.kind === 'window' && op.headHeight != null && op.headHeight > cabBottom) {
          add('error', wallCabs.map((c) => c.id).join(', '), `overlaps the ${op.label || 'window'} on wall ${wall.id} — the window head is at ${f(op.headHeight)}" and wall cabinets start at ${f(cabBottom)}"`, 'Move the cabinets clear of the window.');
        } else if (op.kind === 'door') {
          add('error', wallCabs.map((c) => c.id).join(', '), `crosses the ${op.label || 'doorway'} on wall ${wall.id}`, 'Move the cabinets.');
        }
      }
      // Base cabinets vs a doorway
      const baseCabs = cabinets.filter(
        (c) => c.wall === wall.id && c.type === 'base' && c.position < opEnd - 0.01 && c.position + c.width > op.start + 0.01
      );
      if (op.kind === 'door' && baseCabs.length) {
        add('error', baseCabs.map((c) => c.id).join(', '), `blocks the ${op.label || 'doorway'} on wall ${wall.id}`, 'Move the cabinets.');
      }
      if (op.kind === 'window' && op.sillHeight != null && op.sillHeight < std.counterHeight) {
        add('warning', wall.id, `the ${op.label || 'window'} sill is at ${f(op.sillHeight)}", below the ${f(std.counterHeight)}" counter`, 'The counter will run into the window. Check the sill detail.');
      }
    }
  }

  // ---- tall cabinets vs the ceiling ------------------------------------
  for (const c of cabinets) {
    const box = cabinetBox(c, std);
    if (c.type === 'tall' && std.toeKickHeight + box.height > std.ceilingHeight) {
      add('error', c.id, `${f(std.toeKickHeight + box.height)}" overall exceeds the ${f(std.ceilingHeight)}" ceiling`, 'Shorten the box.');
    }
    if (c.type === 'wall') {
      const bottom = c.bottomHeight ?? (std.counterHeight + std.backsplashGap);
      if (bottom + box.height > std.ceilingHeight + 0.01) {
        add('warning', c.id, `top lands at ${f(bottom + box.height)}" against a ${f(std.ceilingHeight)}" ceiling`, 'Shorten the box or plan a soffit/crown detail.');
      }
    }
    if (c.type === 'corner' && !c.secondLeg) {
      if (c.width < std.cornerMinWidth) {
        add('warning', c.id, `${f(c.width)}" legs are under the ${f(std.cornerMinWidth)}" a lazy susan really needs`, 'Widen it, or use a blind corner instead.');
      }
      if (!c.corner?.wall) add('error', c.id, 'is a diagonal corner but has no second leg recorded', 'Set corner: { wall, position }.');
      const tray = c.width - std.cornerSusanClearance;
      if (c.susan) add('info', c.id, `${f(c.width)}" legs take about a ${f(tray)}" susan tray`);
    }
    if (!CABINET_TYPES[c.type]) add('error', c.id, `unknown cabinet type "${c.type}"`);
    if (!c.wall || !wallById[c.wall]) add('error', c.id, `references unknown wall "${c.wall}"`);
  }

  // ---- door swings at inside corners and wall ends ---------------------
  for (const wall of walls) {
    const bases = cabinets.filter((c) => c.wall === wall.id && c.type === 'base').sort((a, b) => a.position - b.position);
    const first = bases[0];
    if (first && first.position < 1 && wall.insideCornerAtStart) {
      const { fronts } = frontLayout(first, std);
      const hasDoor = fronts.some((x) => x.kind === 'door');
      if (hasDoor) {
        add('warning', first.id, `is at an inside corner on wall ${wall.id} and has a door`,
          `Add a ${f(3)}" filler at the corner or the door will bind on the adjacent run.`);
      }
    }
  }

  // ---- counter runs vs the cabinets under them -------------------------
  // Compared per run span, since a wall usually carries several runs split by
  // a range or a fridge.
  const union = (intervals) => {
    const sorted = [...intervals].filter((i) => i[1] > i[0]).sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const iv of sorted) {
      const last = out[out.length - 1];
      if (last && iv[0] <= last[1] + 0.01) last[1] = Math.max(last[1], iv[1]);
      else out.push([...iv]);
    }
    return out;
  };
  const clip = (iv, lo, hi) => [Math.max(iv[0], lo), Math.min(iv[1], hi)];
  const lengthOf = (ivs) => ivs.reduce((s2, i) => s2 + (i[1] - i[0]), 0);

  const runsByWall = {};
  for (const run of kitchen.counterRuns || []) (runsByWall[run.wall] ||= []).push(run);

  for (const [wallId, runs] of Object.entries(runsByWall)) {
    const wall = wallById[wallId];
    const supports = union([
      ...cabinets.filter((c) => c.wall === wallId && (c.type === 'base' || c.type === 'tall' || c.type === 'corner')).map((c) => [c.position, c.position + c.width]),
      ...appliances.filter((a) => a.wall === wallId && a.kind === 'dishwasher').map((a) => [a.position, a.position + a.width]),
    ]);

    for (const run of runs) {
      const lo = run.start ?? 0;
      const hi = lo + run.length;
      const covered = lengthOf(union(supports.map((iv) => clip(iv, lo, hi))));
      const uncovered = run.length - covered;
      if (uncovered > 3) {
        add('warning', run.id, `${f(uncovered)}" of this ${f(run.length)}" run has nothing under it`, 'Check the run length, or add a cabinet.');
      }
      if (wall && hi > wall.length + 0.01) {
        add('error', run.id, `ends at ${f(hi)}" past the ${f(wall.length)}" end of wall ${wallId}`);
      }
      const depth = run.depth ?? std.counterDepth;
      if (depth < std.baseBoxDepth + std.doorThickness) {
        add('warning', run.id, `${f(depth)}" deep is less than the ${f(std.baseBoxDepth + std.doorThickness)}" finished cabinet depth — no overhang at all`, 'Increase the depth.');
      }
      const widestSlab = Math.max(...Object.values((kitchen.materials?.counter) || {}).map((v) => v.width).concat([25, 30, 39]));
      if (depth > widestSlab) {
        add('warning', run.id, `${f(depth)}" deep is wider than any catalogued slab (${widestSlab}")`, 'Edge-glue an addition or order custom.');
      }
    }

    // Cabinetry with no counter over it at all.
    const runSpans = union(runs.map((r) => [r.start ?? 0, (r.start ?? 0) + r.length]));
    for (const c of cabinets.filter((x) => x.wall === wallId && (x.type === 'base' || x.type === 'corner'))) {
      const mine = [c.position, c.position + c.width];
      const over = lengthOf(union(runSpans.map((iv) => clip(iv, mine[0], mine[1]))));
      if (c.width - over > 3) {
        add('warning', c.id, `${f(c.width - over)}" of this base cabinet has no countertop run over it`, 'Extend a run or add one.');
      }
    }
  }

  // ---- backsplash areas line up with reality ---------------------------
  for (const a of kitchen.backsplashAreas || []) {
    if (Math.abs((a.bottom ?? 0) - std.counterHeight) > 0.5) {
      add('info', a.id, `starts at ${f(a.bottom)}" rather than the ${f(std.counterHeight)}" counter height`, 'Confirm this is intentional.');
    }
    const wall = wallById[a.wall];
    if (wall && a.end > wall.length + 0.01) add('error', a.id, `ends at ${f(a.end)}" past the ${f(wall.length)}" wall`);
    if (a.top <= a.bottom) add('error', a.id, `top (${f(a.top)}") is not above bottom (${f(a.bottom)}")`);
  }

  // ---- walkways between opposing runs ----------------------------------
  if (kitchen.layout?.walkways) {
    for (const w of kitchen.layout.walkways) {
      const min = kitchen.layout.cooks === 2 ? MIN_CLEARANCES.walkwayTwoCook : MIN_CLEARANCES.walkwaySingleCook;
      if (w.width < min) {
        add('warning', w.label || 'walkway', `${f(w.width)}" clear is under the ${min}" guideline`, 'Reduce a counter depth or accept the pinch.');
      }
    }
  }

  const counts = { error: 0, warning: 0, info: 0 };
  issues.forEach((i) => counts[i.severity]++);
  return { issues, counts, clearances: MIN_CLEARANCES };
}
