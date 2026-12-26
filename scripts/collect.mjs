#!/usr/bin/env node
// Interactive collection wizard. Writes data/kitchen.json.
//
//   node scripts/collect.mjs                  full run, or resume menu
//   node scripts/collect.mjs --section walls  re-do one section
//   node scripts/collect.mjs --demo           write a worked example, no prompts
//   node scripts/collect.mjs --list           list section names
//
// Everything is saved after each section, so you can stop whenever and pick it
// back up — useful when you are measuring with the laptop on the counter.

import fs from 'node:fs';
import path from 'node:path';
import { STANDARDS, MATERIALS, DOOR_OPTIONS } from './lib/defaults.mjs';
import { parseInches, fmtIn, fmtInMark, fmtFeetIn } from './lib/frac.mjs';
import { parseCabinetSpec, describeSpec, cabinetToShorthand } from './lib/shorthand.mjs';
import { ask, askInches, askNumber, askYesNo, askChoice, askList, pickIndex, heading, note, warn, ok, style, table, closePrompt, EndOfInput } from './lib/ask.mjs';
import { demoKitchen } from './lib/demo.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'kitchen.json');

const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const next = argv[i + 1];
  return next && !next.startsWith('--') ? next : true;
};

function load() {
  if (!fs.existsSync(DATA_FILE)) return emptyKitchen();
  try {
    return { ...emptyKitchen(), ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) };
  } catch (e) {
    warn(`${DATA_FILE} could not be parsed (${e.message}). Starting fresh — the old file is left in place.`);
    return emptyKitchen();
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  data.updatedAt = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n');
}

function emptyKitchen() {
  return {
    schemaVersion: 1,
    project: {},
    standards: {},
    materials: {},
    sheetChoices: {},
    finishPlan: {},
    walls: [],
    appliances: [],
    cabinets: [],
    counterRuns: [],
    backsplashAreas: [],
    decisions: [],
    backsplashQuotes: [],
    layout: {},
  };
}

// ---------------------------------------------------------------- sections

async function sectionProject(d) {
  heading('Project');
  d.project.name = await ask('Project name', { default: d.project.name || 'Kitchen remodel' });
  d.project.targetStart = await ask('Target start date (YYYY-MM-DD, or blank)', { default: d.project.targetStart, allowEmpty: true });
  d.project.notes = await ask('Any overall notes (blank to skip)', { default: d.project.notes, allowEmpty: true });
  return d;
}

async function sectionStandards(d) {
  heading('Global dimensions');
  note('These drive every cut. Press enter to accept the standard value.');
  const s = { ...STANDARDS, ...d.standards };
  const setIf = (key, value) => { if (value !== undefined && value !== STANDARDS[key]) d.standards[key] = value; else delete d.standards[key]; };

  setIf('ceilingHeight', await askInches('Ceiling height', { default: fmtIn(s.ceilingHeight), min: 84, max: 144 }));
  setIf('counterHeight', await askInches('Finished counter height', { default: fmtIn(s.counterHeight), min: 30, max: 42 }));
  setIf('counterThickness', await askInches('Butcher block thickness', { default: fmtIn(s.counterThickness), min: 0.75, max: 4 }));
  setIf('toeKickHeight', await askInches('Toe kick height (floor to underside of box)', { default: fmtIn(s.toeKickHeight), min: 2, max: 8 }));

  const merged = { ...STANDARDS, ...d.standards };
  const boxH = merged.counterHeight - merged.counterThickness - merged.toeKickHeight;
  console.log(style.dim(`    base box height works out to ${fmtInMark(boxH)}`));
  if (await askYesNo(`Use ${fmtInMark(boxH)} as the base box height?`, true)) {
    d.standards.baseBoxHeight = boxH;
  } else {
    d.standards.baseBoxHeight = await askInches('Base box height', { default: fmtIn(boxH) });
  }

  setIf('baseBoxDepth', await askInches('Base box depth (box only, door adds 3/4")', { default: fmtIn(s.baseBoxDepth), min: 9, max: 36 }));
  setIf('wallBoxHeight', await askInches('Wall cabinet height', { default: fmtIn(s.wallBoxHeight), min: 12, max: 60 }));
  setIf('wallBoxDepth', await askInches('Wall cabinet depth', { default: fmtIn(s.wallBoxDepth), min: 6, max: 24 }));
  setIf('backsplashGap', await askInches('Counter to underside of wall cabinets', { default: fmtIn(s.backsplashGap), min: 12, max: 30 }));

  const cd = await askInches('Countertop depth (front edge to wall)', { default: fmtIn(s.counterDepth), min: 12, max: 48 });
  setIf('counterDepth', cd);
  const widestSlab = Math.max(...Object.values(MATERIALS.counter).map((v) => v.width));
  if (cd > widestSlab) warn(`${fmtInMark(cd)} is wider than the widest catalogued slab (${widestSlab}") — you will be edge-gluing or buying custom.`);

  heading('Shaker proportions');
  setIf('doorStileWidth', await askInches('Door rail/stile width', { default: fmtIn(s.doorStileWidth), min: 1.5, max: 4 }));
  d.standards.doorTopRailWidth = d.standards.doorStileWidth ?? s.doorStileWidth;
  const wideBottom = await askYesNo('Wider bottom rail on doors (a traditional shaker detail)?', false);
  d.standards.doorBottomRailWidth = wideBottom
    ? await askInches('Bottom rail width', { default: fmtIn(2.75), min: 2, max: 5 })
    : (d.standards.doorStileWidth ?? s.doorStileWidth);
  setIf('drawerFrontStileWidth', await askInches('Drawer front rail/stile width', { default: fmtIn(s.drawerFrontStileWidth), min: 1.25, max: 3.5, help: 'Narrower than the doors keeps short drawer fronts from looking cramped.' }));
  d.standards.drawerFrontRailWidth = d.standards.drawerFrontStileWidth ?? s.drawerFrontStileWidth;

  heading('Hardware');
  setIf('slideLength', await askInches('Undermount slide nominal length', { default: fmtIn(s.slideLength), min: 9, max: 30, help: 'Drawer box depth must equal this exactly.' }));
  const interiorDepth = (d.standards.baseBoxDepth ?? s.baseBoxDepth) - s.backThickness;
  const sl = d.standards.slideLength ?? s.slideLength;
  if (interiorDepth < sl + 0.75) warn(`A ${fmtInMark(sl)} slide wants about ${fmtInMark(sl + 0.75)} of interior depth; you have ${fmtInMark(interiorDepth)}.`);

  heading('Finish plan');
  d.finishPlan.painted = await askYesNo('Painting the cabinets (rather than stain/clear)?', true);
  d.finishPlan.notes = await ask('Finish notes (colour, sheen, sprayer — blank to skip)', { default: d.finishPlan.notes, allowEmpty: true });
  return d;
}

/** Everything that points at a wall by id, so a rename can follow it. */
function remapWallId(d, from, to) {
  if (!from || from === to) return 0;
  let n = 0;
  for (const list of [d.cabinets, d.appliances, d.counterRuns, d.backsplashAreas]) {
    for (const item of list || []) {
      if (item.wall === from) { item.wall = to; n++; }
    }
  }
  return n;
}

async function sectionWalls(d) {
  heading('Walls');
  note('Work around the room in order. Each wall needs a length and any openings in it.');
  note('Positions are measured from the LEFT end of that wall, looking at it.');

  d.walls = await askList('walls', async (siblings, current) => {
    const n = siblings.length + 1;
    const prevId = current?.id;

    const id = await ask('Wall id', { default: current?.id ?? `W${n}` });
    const label = await ask('Describe it', { default: current?.label ?? `Wall ${n}`, allowEmpty: true });
    const length = await askInches('Wall length', {
      default: current ? fmtIn(current.length) : undefined,
      min: 6,
    });
    const height = await askInches('Wall height', {
      default: fmtIn(current?.height ?? d.standards.ceilingHeight ?? STANDARDS.ceilingHeight),
    });
    const insideCornerAtStart = await askYesNo('Is there an inside corner at the start (position 0) of this wall?', current?.insideCornerAtStart ?? false);
    const insideCornerAtEnd = await askYesNo('Is there an inside corner at the far end?', current?.insideCornerAtEnd ?? false);

    // In a U or L shaped room the two arms are seen from opposite sides, so
    // one of them has to be drawn mirrored to match what you actually see.
    note('Stand in the room and look at this wall.');
    const datumSide = await askChoice('Where does position 0 appear from there?', [
      { value: 'left', label: 'On my left', note: 'drawn normally' },
      { value: 'right', label: 'On my right', note: 'elevation is drawn mirrored' },
    ], { default: current?.mirrored ? 'right' : 'left' });
    const mirrored = datumSide === 'right';
    const datumLabel = await ask('What is at position 0? (e.g. "the W2 corner")', {
      default: current?.datumLabel, allowEmpty: true,
    });

    const openings = await askList('openings', async (_others, op) => {
      const kind = await askChoice('Opening type', [
        { value: 'window', label: 'Window' },
        { value: 'door', label: 'Door / doorway' },
        { value: 'opening', label: 'Cased opening / pass-through' },
      ], { default: op?.kind });
      const oLabel = await ask('Label it', { default: op?.label ?? kind, allowEmpty: true });
      const start = await askInches(`Distance from the left end of ${id} to the left edge of the ${kind}`, {
        default: op ? fmtIn(op.start) : undefined, min: 0, max: length,
      });
      const width = await askInches(`${kind} width`, {
        default: op ? fmtIn(op.width) : undefined, min: 1, max: length,
      });
      const o = { kind, label: oLabel, start, width };
      if (kind === 'window') {
        o.sillHeight = await askInches('Sill height above the floor', { default: op?.sillHeight != null ? fmtIn(op.sillHeight) : undefined, min: 0 });
        o.headHeight = await askInches('Head height above the floor', { default: op?.headHeight != null ? fmtIn(op.headHeight) : undefined, min: o.sillHeight });
      } else {
        o.headHeight = await askInches('Head height above the floor', { default: fmtIn(op?.headHeight ?? 80) });
      }
      return o;
    }, {
      singular: 'opening',
      article: 'an',
      existing: current?.openings || [],
      describe: (o) => `${o.label || o.kind} — ${fmtIn(o.width)}" wide at ${fmtIn(o.start)}"`,
    });

    const moved = remapWallId(d, prevId, id);
    if (moved) note(`Renamed ${prevId} to ${id}; updated ${moved} reference(s) in cabinets, appliances, counter runs and backsplash areas.`);

    if (current && length !== current.length) {
      const overrun = (d.cabinets || []).filter((c) => c.wall === id && c.position + c.width > length + 0.01);
      if (overrun.length) {
        warn(`${overrun.map((c) => c.id).join(', ')} now run past the end of this ${fmtInMark(length)} wall.`);
        note('Fix them with: node scripts/collect.mjs --section cabinets');
      }
    }

    return { id, label, length, height, insideCornerAtStart, insideCornerAtEnd, mirrored, datumLabel, openings };
  }, {
    singular: 'wall',
    existing: d.walls,
    atLeastOne: true,
    describe: (w) => `${w.id} — ${w.label || ''} ${fmtFeetIn(w.length)}${(w.openings || []).length ? `, ${w.openings.length} opening(s)` : ''}`,
    onDelete: (wall) => {
      const deps = [...(d.cabinets || []), ...(d.appliances || []), ...(d.counterRuns || []), ...(d.backsplashAreas || [])]
        .filter((x) => x.wall === wall.id);
      if (deps.length) {
        warn(`${deps.length} item(s) still point at ${wall.id} and will be dropped from the plan.`);
        d.cabinets = (d.cabinets || []).filter((x) => x.wall !== wall.id);
        d.appliances = (d.appliances || []).filter((x) => x.wall !== wall.id);
        d.counterRuns = (d.counterRuns || []).filter((x) => x.wall !== wall.id);
        d.backsplashAreas = (d.backsplashAreas || []).filter((x) => x.wall !== wall.id);
      }
    },
  });

  if (d.walls.length) {
    table(d.walls, [
      { header: 'id', get: (w) => w.id },
      { header: 'label', get: (w) => w.label },
      { header: 'length', get: (w) => fmtFeetIn(w.length) },
      { header: 'drawn', get: (w) => (w.mirrored ? 'mirrored' : 'normal') },
      { header: 'openings', get: (w) => (w.openings || []).map((o) => `${o.label} @ ${fmtIn(o.start)}`).join(', ') || '—' },
    ]);
  }
  return d;
}

async function sectionAppliances(d) {
  heading('Appliances and fixtures');
  note('Use the real cut-out dimensions from the spec sheet, not the nominal size.');
  if (!d.walls.length) { warn('No walls recorded yet — run the walls section first.'); return d; }

  d.appliances = await askList('appliances', async (siblings, current) => {
    const kind = await askChoice('What is it?', [
      { value: 'range', label: 'Range / slide-in cooker', note: 'needs its own open bay' },
      { value: 'cooktop', label: 'Cooktop', note: 'drops into a base cabinet' },
      { value: 'wall-oven', label: 'Wall oven' },
      { value: 'fridge', label: 'Refrigerator', note: 'needs its own open bay' },
      { value: 'dishwasher', label: 'Dishwasher', note: 'needs its own open bay' },
      { value: 'sink', label: 'Sink', note: 'sits inside a base cabinet' },
      { value: 'hood', label: 'Range hood / microwave' },
      { value: 'other', label: 'Something else' },
    ], { default: current?.kind });
    const id = await ask('Id', { default: current?.id ?? `${kind.toUpperCase()}-${siblings.filter((a) => a.kind === kind).length + 1}` });
    const label = await ask('Make/model (helps later when you check clearances)', { default: current?.label, allowEmpty: true });
    const wall = await askChoice('Which wall?', d.walls.map((w) => ({ value: w.id, label: `${w.id} — ${w.label} (${fmtFeetIn(w.length)})` })), { default: current?.wall });
    const wallObj = d.walls.find((w) => w.id === wall);
    const position = await askInches(`Distance from the left end of ${wall} to its left edge`, {
      default: current ? fmtIn(current.position) : undefined, min: 0, max: wallObj.length,
    });
    const defaultWidth = { range: 30, cooktop: 30, 'wall-oven': 30, fridge: 36, dishwasher: 24, sink: 30, hood: 30 }[kind];
    const width = await askInches('Width (cut-out width where that applies)', {
      default: fmtIn(current?.width ?? defaultWidth ?? 30), min: 1,
    });
    const a = { id, kind, label, wall, position, width };
    if (kind === 'sink') {
      a.depth = await askInches('Sink cut-out front-to-back', { default: fmtIn(current?.depth ?? 19), min: 6 });
      a.mount = await askChoice('Mounting', [
        { value: 'undermount', label: 'Undermount', note: 'needs the cut edge sealed very well in butcher block' },
        { value: 'drop-in', label: 'Drop-in / top mount', note: 'more forgiving on a wood counter' },
        { value: 'farmhouse', label: 'Farmhouse / apron front', note: 'needs a modified sink base' },
      ], { default: current?.mount ?? 'undermount' });
    }
    if (kind === 'cooktop') a.depth = await askInches('Cooktop cut-out front-to-back', { default: fmtIn(current?.depth ?? 20), min: 6 });
    if (kind === 'fridge') a.depth = await askInches('Depth including the doors', { default: fmtIn(current?.depth ?? 36), min: 12 });
    if (kind === 'hood') a.bottomHeight = await askInches('Height of the underside of the hood above the floor', { default: fmtIn(current?.bottomHeight ?? 66), min: 30 });
    a.notes = await ask('Notes (blank to skip)', { default: current?.notes, allowEmpty: true });
    return a;
  }, {
    singular: 'appliance',
    existing: d.appliances,
    describe: (a) => `${a.id} — ${a.kind} ${fmtIn(a.width)}" on ${a.wall} at ${fmtIn(a.position)}"${a.label ? ` (${a.label})` : ''}`,
  });

  if (d.appliances.length) {
    table(d.appliances, [
      { header: 'id', get: (a) => a.id },
      { header: 'kind', get: (a) => a.kind },
      { header: 'wall', get: (a) => a.wall },
      { header: 'at', get: (a) => fmtIn(a.position) + '"' },
      { header: 'width', get: (a) => fmtIn(a.width) + '"' },
    ]);
  }
  return d;
}

/** Collect or amend one cabinet. `current` pre-fills every prompt. */
async function enterCabinet(d, wall, siblings, { parsed, current } = {}) {
  // On an edit the shorthand is re-offered, so type, width and front can all change.
  while (!parsed) {
    const spec = await ask('  type, width and front (shorthand)', { default: cabinetToShorthand(current) });
    const p = parseCabinetSpec(spec);
    if (p.error) { warn(p.error); continue; }
    parsed = p;
  }

  const tier = parsed.type;
  const sameTier = siblings.filter((c) => c.type === tier);
  const tierEnd = sameTier.length ? Math.max(...sameTier.map((c) => c.position + c.width)) : 0;

  const position = await askInches(`  position from the left end of ${wall.id}`, {
    default: fmtIn(current ? current.position : tierEnd), min: 0, max: wall.length,
  });
  if (position + parsed.width > wall.length + 0.01) {
    warn(`That puts the right edge at ${fmtInMark(position + parsed.width)}, past the ${fmtInMark(wall.length)} wall.`);
  }

  // 'WC' for wall cabinets so ids never collide with wall ids like W1.
  const idPrefix = { base: 'B', wall: 'WC', tall: 'T' }[tier];
  const id = await ask('  id', { default: current?.id ?? `${idPrefix}${sameTier.length + 1}` });
  const label = await ask('  label (blank to skip)', { default: current?.label, allowEmpty: true });

  const cab = {
    id, label, type: tier, wall: wall.id, position,
    width: parsed.width, front: parsed.front, shelves: parsed.shelves,
  };

  if (parsed.front.kind === 'drawers') {
    const n = parsed.front.drawers?.length || parsed.front.drawerCount;
    const prev = current?.front?.kind === 'drawers' && Array.isArray(current.front.drawers) && current.front.drawers.length === n
      ? current.front.drawers : null;
    const hadCustom = !!prev?.some((x) => x?.height);
    const custom = await askYesNo('  set drawer front heights by hand? (otherwise lower drawers are made deeper automatically)', hadCustom);
    if (custom) {
      const heights = [];
      for (let i = 0; i < n; i++) {
        const was = prev?.[i]?.height;
        for (;;) {
          const raw = await ask(`    drawer ${i + 1} front height, or "auto"`, { default: was != null ? fmtIn(was) : 'auto' });
          if (/^auto$/i.test(raw)) { heights.push({}); break; }
          const v = parseInches(raw);
          if (Number.isFinite(v) && v >= 2) { heights.push({ height: v }); break; }
          warn('Enter a height of at least 2", or "auto".');
        }
      }
      cab.front = { kind: 'drawers', drawers: heights };
    }
  }
  if (tier !== 'wall') {
    cab.exposedEnds = await askYesNo('  is either end of this cabinet exposed to the room?', current?.exposedEnds ?? false);
  }
  if (parsed.front.kind === 'doors' || parsed.front.kind === 'open') {
    cab.shelves = await askNumber('  adjustable shelves', { default: current?.shelves ?? parsed.shelves, int: true, min: 0, max: 8 });
  }
  cab.notes = await ask('  notes (blank to skip)', { default: current?.notes, allowEmpty: true });
  return cab;
}

const cabinetRow = (c) => `${c.id} — ${c.type} ${fmtIn(c.width)}" at ${fmtIn(c.position)}", ${describeSpec(c)}`;

async function sectionCabinets(d) {
  heading('Cabinets');
  if (!d.walls.length) { warn('No walls recorded yet — run the walls section first.'); return d; }
  note('Shorthand:  B36:3D = 36" base, 3 drawers   W30:2d = 30" wall, 2 doors');
  note('            B33:sink   B33:sinkff   B24:1D+2d   T24:2d   B30:open');
  note('Uppercase D is a drawer, lowercase d is a door. Fractions are fine: B35 1/2:3D');

  const byWall = {};
  for (const c of d.cabinets) (byWall[c.wall] ||= []).push(c);

  const kept = [];
  for (const wall of d.walls) {
    heading(`${wall.id} — ${wall.label} (${fmtFeetIn(wall.length)})`);
    const apps = d.appliances.filter((a) => a.wall === wall.id);
    if (apps.length) {
      note('Appliances on this wall:');
      apps.forEach((a) => note(`  ${a.kind} ${fmtIn(a.width)}" at ${fmtIn(a.position)}"–${fmtIn(a.position + a.width)}"`));
    }

    const onWall = [...(byWall[wall.id] || [])].sort((a, b) => a.position - b.position);

    for (;;) {
      if (onWall.length) {
        table(onWall, [
          { header: '#', get: (c, i) => onWall.indexOf(c) + 1 },
          { header: 'id', get: (c) => c.id },
          { header: 'type', get: (c) => c.type },
          { header: 'at', get: (c) => fmtIn(c.position) + '"' },
          { header: 'w', get: (c) => fmtIn(c.width) + '"' },
          { header: 'front', get: (c) => describeSpec(c) },
          { header: 'label', get: (c) => c.label || '' },
        ]);
        const act = await askChoice(`${wall.id}: what now?`, [
          { value: 'keep', label: 'Keep these — move to the next wall' },
          { value: 'edit', label: 'Change one of them' },
          { value: 'add', label: 'Add more cabinets to this wall' },
          { value: 'delete', label: 'Delete one of them' },
          { value: 'redo', label: 'Re-enter this wall from scratch', note: 'discards all of them' },
        ], { default: 'keep' });

        if (act === 'keep') break;

        if (act === 'edit') {
          const i = await pickIndex(onWall, cabinetRow, 'Which cabinet do you want to change?');
          if (i >= 0) {
            note('Press enter to keep the value shown in brackets.');
            const updated = await enterCabinet(d, wall, onWall.filter((_, j) => j !== i), { current: onWall[i] });
            if (updated) { onWall[i] = updated; ok(`Updated ${updated.id}`); }
          }
          continue;
        }

        if (act === 'delete') {
          const i = await pickIndex(onWall, cabinetRow, 'Which cabinet do you want to delete?');
          if (i >= 0 && (await askYesNo(`Delete ${onWall[i].id}?`, false))) {
            const [gone] = onWall.splice(i, 1);
            ok(`Deleted ${gone.id}`);
          }
          continue;
        }

        if (act === 'redo') {
          if (await askYesNo(`Discard all ${onWall.length} cabinet(s) on ${wall.id}?`, false)) onWall.length = 0;
          continue;
        }
        // 'add' falls through
      }

      for (;;) {
        // Report per tier — base and wall runs are laid out independently.
        const report = ['base', 'wall', 'tall']
          .map((t) => {
            const on = onWall.filter((c) => c.type === t);
            if (!on.length) return null;
            const used = Math.max(...on.map((c) => c.position + c.width));
            return `${t}: ${fmtInMark(used)} placed, ${fmtInMark(wall.length - used)} left`;
          })
          .filter(Boolean);
        console.log(style.dim(`    ${report.length ? report.join('  ·  ') : `nothing placed yet, ${fmtInMark(wall.length)} of wall`}`));

        const spec = await ask(`${wall.id} next cabinet (shorthand, or "done")`, { allowEmpty: true, default: 'done' });
        if (!spec || /^done$/i.test(spec)) break;

        const parsed = parseCabinetSpec(spec);
        if (parsed.error) { warn(parsed.error); continue; }

        const cab = await enterCabinet(d, wall, onWall, { parsed });
        if (cab) {
          onWall.push(cab);
          ok(`${cab.id}: ${cab.type} ${fmtIn(cab.width)}" at ${fmtIn(cab.position)}" — ${describeSpec(cab)}`);
        }
      }
      if (!onWall.length) break;
    }

    onWall.sort((a, b) => a.position - b.position);
    kept.push(...onWall);
  }
  d.cabinets = kept;

  if (d.cabinets.length) {
    heading('Cabinet schedule');
    table(d.cabinets, [
      { header: 'id', get: (c) => c.id },
      { header: 'wall', get: (c) => c.wall },
      { header: 'type', get: (c) => c.type },
      { header: 'at', get: (c) => fmtIn(c.position) + '"' },
      { header: 'width', get: (c) => fmtIn(c.width) + '"' },
      { header: 'front', get: (c) => describeSpec(c) },
      { header: 'shelves', get: (c) => c.shelves || '' },
    ]);
  }
  return d;
}

/** Suggest counter runs: contiguous spans of base cabinetry, split at a range or fridge. */
function suggestCounterRuns(d, std) {
  const runs = [];
  for (const wall of d.walls) {
    const items = [
      ...d.cabinets.filter((c) => c.wall === wall.id && c.type === 'base').map((c) => ({ start: c.position, end: c.position + c.width, counter: true })),
      ...d.appliances.filter((a) => a.wall === wall.id && (a.kind === 'dishwasher')).map((a) => ({ start: a.position, end: a.position + a.width, counter: true })),
      ...d.appliances.filter((a) => a.wall === wall.id && (a.kind === 'range' || a.kind === 'fridge')).map((a) => ({ start: a.position, end: a.position + a.width, counter: false })),
    ].sort((a, b) => a.start - b.start);

    let cur = null;
    for (const it of items) {
      if (!it.counter) { if (cur) { runs.push(cur); cur = null; } continue; }
      if (cur && it.start <= cur.end + 0.5) cur.end = Math.max(cur.end, it.end);
      else { if (cur) runs.push(cur); cur = { wall: wall.id, start: it.start, end: it.end }; }
    }
    if (cur) runs.push(cur);
  }
  return runs.map((r, i) => {
    const cutouts = [];
    for (const a of d.appliances) {
      if (a.wall !== r.wall) continue;
      if ((a.kind === 'sink' || a.kind === 'cooktop') && a.position >= r.start - 0.5 && a.position + a.width <= r.end + 0.5) {
        cutouts.push({ kind: a.kind, label: a.label || a.kind, width: a.width, depth: a.depth ?? (a.kind === 'sink' ? 19 : 20), position: a.position - r.start });
      }
    }
    return {
      id: `CT-${i + 1}`, wall: r.wall, start: r.start, length: Math.round((r.end - r.start) * 16) / 16,
      depth: std.counterDepth, finishedEnds: 0, cutouts, notes: '',
    };
  });
}

async function sectionCounters(d) {
  heading('Countertop runs');
  const std = { ...STANDARDS, ...d.standards };
  const suggested = suggestCounterRuns(d, std);
  if (suggested.length) {
    note('Worked out from the cabinet layout:');
    table(suggested, [
      { header: 'id', get: (r) => r.id },
      { header: 'wall', get: (r) => r.wall },
      { header: 'from', get: (r) => fmtIn(r.start) + '"' },
      { header: 'length', get: (r) => fmtFeetIn(r.length) },
      { header: 'cutouts', get: (r) => r.cutouts.map((c) => c.kind).join(', ') || '—' },
    ]);
  }
  if (d.counterRuns.length) note(`You already have ${d.counterRuns.length} run(s) recorded — answer no to keep and edit those instead.`);
  const useSuggested = suggested.length && await askYesNo('Replace with these suggested runs?', !d.counterRuns.length);
  let runs = useSuggested ? suggested : [];

  if (useSuggested) {
    for (const r of runs) {
      r.finishedEnds = await askNumber(`${r.id}: how many ends are exposed and need finishing?`, { default: 0, int: true, min: 0, max: 2 });
      r.notes = await ask(`${r.id}: notes (blank to skip)`, { allowEmpty: true });
    }
  } else {
    runs = await askList('counter runs', async (siblings, current) => {
      const id = await ask('Run id', { default: current?.id ?? `CT-${siblings.length + 1}` });
      const wall = await askChoice('Which wall?', d.walls.map((w) => ({ value: w.id, label: `${w.id} — ${w.label}` })), { default: current?.wall });
      const start = await askInches('Starts at (from the left end of that wall)', { default: fmtIn(current?.start ?? 0), min: 0 });
      const length = await askInches('Run length', { default: current ? fmtIn(current.length) : undefined, min: 6 });
      const depth = await askInches('Depth', { default: fmtIn(current?.depth ?? std.counterDepth), min: 12 });
      const finishedEnds = await askNumber('Exposed ends needing finishing', { default: current?.finishedEnds ?? 0, int: true, min: 0, max: 2 });
      const cutouts = await askList('cutouts', async (_others, cut) => {
        const kind = await askChoice('Cutout for', ['sink', 'cooktop', 'other'], { default: cut?.kind });
        return {
          kind,
          label: await ask('Label', { default: cut?.label ?? kind, allowEmpty: true }),
          width: await askInches('Cut-out width', { default: cut ? fmtIn(cut.width) : undefined, min: 1 }),
          depth: await askInches('Cut-out front-to-back', { default: cut ? fmtIn(cut.depth) : undefined, min: 1 }),
          position: await askInches('Distance from the left end of this run to the cut-out', { default: cut ? fmtIn(cut.position) : undefined, min: 0 }),
        };
      }, {
        singular: 'cutout',
        existing: current?.cutouts || [],
        describe: (c) => `${c.label || c.kind} — ${fmtIn(c.width)}" × ${fmtIn(c.depth)}" at ${fmtIn(c.position)}"`,
      });
      return { id, wall, start, length, depth, finishedEnds, cutouts, notes: await ask('Notes', { default: current?.notes, allowEmpty: true }) };
    }, {
      singular: 'counter run',
      existing: d.counterRuns,
      describe: (r) => `${r.id} — ${r.wall}, ${fmtFeetIn(r.length)} from ${fmtIn(r.start ?? 0)}"${(r.cutouts || []).length ? `, ${r.cutouts.length} cutout(s)` : ''}`,
    });
  }
  d.counterRuns = runs;

  heading('Butcher block');
  note('Species and finish are already decided: maple, pure tung oil.');
  const coats = await askNumber('How many tung oil coats are you planning?', { default: std.tungOilCoats, int: true, min: 3, max: 8 });
  if (coats !== STANDARDS.tungOilCoats) d.standards.tungOilCoats = coats;
  const wait = await askNumber('Days you will allow between coats', { default: std.tungOilCureDaysBetweenCoats, int: true, min: 1, max: 14 });
  if (wait !== STANDARDS.tungOilCureDaysBetweenCoats) d.standards.tungOilCureDaysBetweenCoats = wait;
  return d;
}

function suggestBacksplash(d, std) {
  const areas = [];
  let n = 1;
  for (const wall of d.walls) {
    const runs = d.counterRuns.filter((r) => r.wall === wall.id);
    for (const run of runs) {
      const start = run.start ?? 0;
      const end = start + run.length;
      const hood = d.appliances.find((a) => a.kind === 'hood' && a.wall === wall.id);
      const deductions = (wall.openings || [])
        .filter((o) => o.start < end && o.start + o.width > start)
        .map((o) => {
          const left = Math.max(o.start, start);
          const right = Math.min(o.start + o.width, end);
          const bottom = Math.max(o.sillHeight ?? std.counterHeight, std.counterHeight);
          const top = Math.min(o.headHeight ?? (std.counterHeight + std.backsplashGap), std.counterHeight + std.backsplashGap);
          const h = Math.max(0, top - bottom);
          return h > 0 ? { label: o.label || o.kind, width: right - left, height: h } : null;
        })
        .filter(Boolean);
      areas.push({
        id: `BS-${n++}`, wall: wall.id, start, end,
        bottom: std.counterHeight,
        top: std.counterHeight + std.backsplashGap,
        trimLf: 0, deductions, notes: '',
      });
      if (hood && hood.wall === wall.id && hood.position >= start && hood.position + hood.width <= end) {
        areas.push({
          id: `BS-${n++}`, wall: wall.id, start: hood.position, end: hood.position + hood.width,
          bottom: std.counterHeight + std.backsplashGap,
          top: (hood.bottomHeight ?? std.counterHeight + 30),
          trimLf: 0, deductions: [], notes: 'full-height area behind the range, up to the hood',
        });
      }
    }
  }
  return areas.filter((a) => a.top > a.bottom && a.end > a.start);
}

async function sectionBacksplash(d) {
  heading('Backsplash');
  const std = { ...STANDARDS, ...d.standards };
  const suggested = suggestBacksplash(d, std);
  if (suggested.length) {
    note('Worked out from the counter runs and wall cabinets:');
    table(suggested, [
      { header: 'id', get: (a) => a.id },
      { header: 'wall', get: (a) => a.wall },
      { header: 'span', get: (a) => `${fmtIn(a.start)}"–${fmtIn(a.end)}"` },
      { header: 'height', get: (a) => `${fmtIn(a.bottom)}"–${fmtIn(a.top)}"` },
      { header: 'sq ft', get: (a) => (((a.end - a.start) * (a.top - a.bottom)) / 144).toFixed(1) },
      { header: 'deducts', get: (a) => a.deductions.map((x) => x.label).join(', ') || '—' },
    ]);
  }
  if (d.backsplashAreas.length) note(`You already have ${d.backsplashAreas.length} area(s) recorded — answer no to keep and edit those instead.`);
  let areas = suggested;
  if (!suggested.length || !(await askYesNo('Replace with these suggested areas?', !d.backsplashAreas.length))) {
    areas = await askList('backsplash areas', async (siblings, current) => {
      const id = await ask('Area id', { default: current?.id ?? `BS-${siblings.length + 1}` });
      const wall = await askChoice('Which wall?', d.walls.map((w) => ({ value: w.id, label: `${w.id} — ${w.label}` })), { default: current?.wall });
      return {
        id, wall,
        start: await askInches('Starts at', { default: fmtIn(current?.start ?? 0), min: 0 }),
        end: await askInches('Ends at', { default: current ? fmtIn(current.end) : undefined, min: 1 }),
        bottom: await askInches('Bottom height above the floor', { default: fmtIn(current?.bottom ?? std.counterHeight) }),
        top: await askInches('Top height above the floor', { default: current ? fmtIn(current.top) : undefined, min: 1 }),
        trimLf: current?.trimLf ?? 0,
        deductions: current?.deductions || [],
        notes: await ask('Notes', { default: current?.notes, allowEmpty: true }),
      };
    }, {
      singular: 'area',
      existing: d.backsplashAreas,
      describe: (a) => `${a.id} — ${a.wall}, ${fmtIn(a.start)}"–${fmtIn(a.end)}" at ${fmtIn(a.bottom)}"–${fmtIn(a.top)}"`,
    });
  }
  for (const a of areas) {
    a.trimLf = await askNumber(`${a.id}: linear feet of edge/pencil trim`, { default: Math.ceil((a.top - a.bottom) / 12 * 2), min: 0 });
  }
  d.backsplashAreas = areas;

  heading('Backsplash budget and tile');
  const bs = { ...MATERIALS.backsplash, ...(d.materials.backsplash || {}) };
  d.materials.backsplash = { ...bs };
  d.materials.backsplash.budgetCap = await askNumber('Hard budget cap for the backsplash ($)', { default: bs.budgetCap, min: 0 });
  d.materials.backsplash.tilePricePerSqFt = await askNumber('Tile price per sq ft ($)', { default: bs.tilePricePerSqFt, min: 0 });
  d.materials.backsplash.laborPricePerSqFt = await askNumber('Installer labour per sq ft ($)', { default: bs.laborPricePerSqFt, min: 0, help: 'If you have a quote, back it out to a per-sq-ft number here.' });
  d.materials.backsplash.setMaterialsPerSqFt = await askNumber('Setting materials per sq ft ($)', { default: bs.setMaterialsPerSqFt, min: 0 });
  d.materials.backsplash.trimPricePerLf = await askNumber('Trim per linear ft ($)', { default: bs.trimPricePerLf, min: 0 });
  d.materials.backsplash.minimumJobCharge = await askNumber('Installer minimum job charge ($)', { default: bs.minimumJobCharge, min: 0 });

  d.backsplashQuotes = await askList('quotes', async (_siblings, current) => ({
    vendor: await ask('Installer / company name', { default: current?.vendor }),
    amount: await askNumber('Quoted amount ($)', { default: current?.amount, min: 0 }),
    scope: await askChoice('Scope', [
      { value: 'labor-only', label: 'Labour only, you supply tile' },
      { value: 'supply-install', label: 'Supply and install' },
    ], { default: current?.scope }),
    leadTimeDays: await askNumber('Lead time in days', { default: current?.leadTimeDays ?? 14, min: 0 }),
    notes: await ask('Notes', { default: current?.notes, allowEmpty: true }),
  }), {
    singular: 'quote',
    existing: d.backsplashQuotes,
    describe: (q) => `${q.vendor} — $${q.amount} ${q.scope === 'labor-only' ? '(labour only)' : '(supply + install)'}`,
  });
  return d;
}

async function sectionPrices(d) {
  heading('Material prices');
  note('Local prices make the estimate worth reading. Enter what your yard actually charges.');
  d.materials.sheet = { ...(d.materials.sheet || {}) };
  d.materials.lumber = { ...(d.materials.lumber || {}) };
  d.materials.counter = { ...(d.materials.counter || {}) };
  d.materials.hardware = { ...(d.materials.hardware || {}) };

  const editGroup = async (groupName, catalog, target, unitLabel) => {
    if (!(await askYesNo(`Update ${groupName} prices?`, false))) return;
    for (const [key, entry] of Object.entries(catalog)) {
      const current = target[key]?.price ?? entry.price;
      const v = await askNumber(`  ${entry.label} ($/${entry.unit || unitLabel})`, { default: current, min: 0 });
      if (v !== entry.price) target[key] = { ...entry, ...(target[key] || {}), price: v };
      else delete target[key];
    }
  };
  await editGroup('plywood', MATERIALS.sheet, d.materials.sheet, 'sheet');
  await editGroup('hardwood and framing lumber', MATERIALS.lumber, d.materials.lumber, 'bf');
  await editGroup('butcher block', MATERIALS.counter, d.materials.counter, 'each');
  await editGroup('hardware', MATERIALS.hardware, d.materials.hardware, 'each');

  heading('Plywood choices');
  d.sheetChoices.box = await askChoice('Carcass plywood', Object.entries(MATERIALS.sheet)
    .filter(([k]) => k.includes('0.75'))
    .map(([value, v]) => ({ value, label: v.label, note: `$${v.price}/sheet` })), { default: d.sheetChoices.box || 'ply-0.75-maple' });
  d.sheetChoices.back = await askChoice('Back panel plywood', Object.entries(MATERIALS.sheet)
    .filter(([k]) => k.includes('0.5') || k.includes('0.25'))
    .map(([value, v]) => ({ value, label: v.label, note: `$${v.price}/sheet` })), { default: d.sheetChoices.back || 'ply-0.5-maple' });
  d.sheetChoices.drawer = await askChoice('Drawer box plywood', Object.entries(MATERIALS.sheet)
    .filter(([k]) => k.includes('0.5'))
    .map(([value, v]) => ({ value, label: v.label, note: `$${v.price}/sheet` })), { default: d.sheetChoices.drawer || 'ply-0.5-maple' });

  const tax = await askNumber('Sales tax rate as a percentage (0 for none)', { default: (d.standards.salesTaxRate ?? STANDARDS.salesTaxRate) * 100, min: 0, max: 30 });
  d.standards.salesTaxRate = tax / 100;
  const cont = await askNumber('Contingency as a percentage', { default: (d.standards.contingency ?? STANDARDS.contingency) * 100, min: 0, max: 50 });
  d.standards.contingency = cont / 100;
  return d;
}

async function sectionDecisions(d) {
  heading('Open decisions');
  const existing = Object.fromEntries((d.decisions || []).map((x) => [x.id, x]));
  const decisions = [];

  const doorDec = existing['door-construction'] || {};
  note('The door construction is the live one. The site prices all three and shows the deltas.');
  const chosen = await askChoice('Door construction', [
    ...Object.entries(DOOR_OPTIONS).map(([value, v]) => ({ value, label: v.label })),
    { value: '', label: 'Still undecided — keep comparing' },
  ], { default: doorDec.chosen || '' });
  decisions.push({
    id: 'door-construction',
    question: 'How are the shaker doors and drawer fronts built?',
    options: Object.keys(DOOR_OPTIONS),
    chosen: chosen || null,
    rationale: chosen ? await ask('Why? (recorded so you remember in six months)', { default: doorDec.rationale, allowEmpty: true }) : (doorDec.rationale || ''),
    decidedOn: chosen ? new Date().toISOString().slice(0, 10) : null,
  });

  const extras = [
    { id: 'hardwood-species', question: 'Which hardwood for the door frames?', options: ['hard maple', 'poplar (paint only)', 'white oak', 'cherry'] },
    { id: 'pull-style', question: 'Pulls or knobs, and which finish?', options: ['bar pulls', 'cup pulls + knobs', 'knobs only'] },
    { id: 'interior-finish', question: 'Cabinet interiors: prefinished ply or site-finished?', options: ['prefinished maple ply', 'site-finished'] },
    { id: 'sink-mount', question: 'Sink mounting in butcher block?', options: ['undermount (seal carefully)', 'drop-in (safer on wood)', 'farmhouse'] },
    { id: 'tile-choice', question: 'Which backsplash tile?', options: ['subway', 'zellige', 'handmade square', 'slab/stone'] },
  ];
  for (const e of extras) {
    const prev = existing[e.id] || {};
    const pick = await askChoice(e.question, [...e.options.map((o) => ({ value: o, label: o })), { value: '', label: 'Undecided' }], { default: prev.chosen || '' });
    decisions.push({
      id: e.id, question: e.question, options: e.options,
      chosen: pick || null,
      rationale: pick ? await ask('  why? (blank to skip)', { default: prev.rationale, allowEmpty: true }) : (prev.rationale || ''),
      decidedOn: pick ? new Date().toISOString().slice(0, 10) : null,
    });
  }
  d.decisions = decisions;
  return d;
}

// ------------------------------------------------------------------- driver

const SECTIONS = [
  { id: 'project', label: 'Project details', fn: sectionProject },
  { id: 'standards', label: 'Global dimensions and shaker proportions', fn: sectionStandards },
  { id: 'walls', label: 'Walls and openings', fn: sectionWalls },
  { id: 'appliances', label: 'Appliances and fixtures', fn: sectionAppliances },
  { id: 'cabinets', label: 'Cabinet schedule', fn: sectionCabinets },
  { id: 'counters', label: 'Countertop runs and tung oil plan', fn: sectionCounters },
  { id: 'backsplash', label: 'Backsplash areas, budget, quotes', fn: sectionBacksplash },
  { id: 'prices', label: 'Material prices and plywood choices', fn: sectionPrices },
  { id: 'decisions', label: 'Open decisions', fn: sectionDecisions },
];

async function main() {
  if (flag('list')) {
    console.log('Sections:');
    SECTIONS.forEach((s) => console.log(`  ${s.id.padEnd(12)} ${s.label}`));
    return;
  }

  if (flag('demo')) {
    const data = demoKitchen();
    save(data);
    ok(`Wrote a worked example to ${path.relative(ROOT, DATA_FILE)}`);
    note('Run `npm run build` to generate the site from it, then replace it with your own numbers.');
    return;
  }

  let data = load();
  const only = typeof flag('section') === 'string' ? flag('section') : undefined;

  let toRun = SECTIONS;
  if (only) {
    const match = SECTIONS.filter((s) => s.id.startsWith(only.toLowerCase()));
    if (match.length !== 1) {
      warn(`"${only}" matched ${match.length} sections. Use --list to see the names.`);
      process.exitCode = 1;
      return;
    }
    toRun = match;
  } else if (data.walls?.length || data.cabinets?.length) {
    heading('Existing data found');
    note(`${data.walls.length} walls, ${data.cabinets.length} cabinets, ${data.counterRuns.length} counter runs.`);
    const pick = await askChoice('What do you want to do?', [
      { value: 'all', label: 'Walk through every section again' },
      ...SECTIONS.map((s) => ({ value: s.id, label: `Just: ${s.label}` })),
    ], { default: 'all' });
    if (pick !== 'all') toRun = SECTIONS.filter((s) => s.id === pick);
  }

  for (const section of toRun) {
    data = await section.fn(data);
    save(data);
    ok(`Saved after "${section.label}"`);
  }

  heading('Done');
  note(`Data is in ${path.relative(ROOT, DATA_FILE)}`);
  note('Next:  npm run validate     check the layout for problems');
  note('       npm run build        generate the website');
  note('       npm run serve        open it in a browser');
}

main()
  .catch((e) => {
    if (e instanceof EndOfInput) {
      warn('Input ended before the section finished — anything already saved is still in data/kitchen.json.');
      note('Pick up where you left off with: node scripts/collect.mjs');
      return;
    }
    console.error(style.red(`\nError: ${e.stack || e.message}`));
    process.exitCode = 1;
  })
  .finally(() => closePrompt());
