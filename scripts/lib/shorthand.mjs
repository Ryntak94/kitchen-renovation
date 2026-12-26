// Compact cabinet entry so a whole kitchen can be typed in a couple of minutes.
//
//   B36:3D        36" base, 3 full-width drawers
//   B33:sink      33" sink base, pair of doors
//   B33:sinkff    ... with a tilt-out false front above
//   B24:1D+2d     24" base, one drawer over a pair of doors
//   B18:2D        18" base, 2 drawers
//   W30:2d        30" wall cabinet, pair of doors
//   W15:1d        15" wall cabinet, single door
//   T24:2d        24" tall/pantry, pair of doors
//   B30:open      30" open shelf base, no fronts
//
// Uppercase D = drawer, lowercase d = door. Width accepts fractions: B35 1/2:3D

import { parseInches, fmtIn } from './frac.mjs';

const TYPE = { b: 'base', w: 'wall', t: 'tall' };

export function parseCabinetSpec(raw) {
  const s = String(raw).trim();
  const m = s.match(/^([BWTbwt])\s*([\d./\s-]+?)\s*(?::\s*(.+))?$/);
  if (!m) return { error: `Could not read "${raw}". Expected something like B36:3D` };

  const type = TYPE[m[1].toLowerCase()];
  const width = parseInches(m[2]);
  if (!Number.isFinite(width) || width <= 0) return { error: `Bad width in "${raw}"` };

  const frontRaw = (m[3] || '').trim();
  const front = parseFront(frontRaw, width, type);
  if (front.error) return { error: `${front.error} (in "${raw}")` };

  return { type, width, front: front.value, shelves: front.shelves };
}

function parseFront(spec, width, type) {
  const defaultDoors = width > 24 ? 2 : 1;
  if (!spec) {
    return type === 'base'
      ? { value: { kind: 'drawers', drawerCount: 3 }, shelves: 0 }
      : { value: { kind: 'doors', doorCount: defaultDoors }, shelves: type === 'tall' ? 4 : 2 };
  }
  const low = spec.toLowerCase();

  if (low === 'open') return { value: { kind: 'open' }, shelves: 2 };

  // blind corner: blind / blindl / blindr  (which END of the cabinet is blind)
  const blind = low.match(/^blind([lr])?$/);
  if (blind) {
    return { value: { kind: 'blind', blindSide: blind[1] === 'l' ? 'left' : 'right' }, shelves: 1 };
  }
  if (low === 'sink') return { value: { kind: 'sink', doorCount: defaultDoors, falseFront: false }, shelves: 0 };
  if (low === 'sinkff') return { value: { kind: 'sink', doorCount: defaultDoors, falseFront: true, falseFrontHeight: 6 }, shelves: 0 };

  // drawer-over-doors, e.g. 1D+2d
  const combo = spec.match(/^(\d+)D\s*\+\s*(\d+)d$/);
  if (combo) {
    const n = Number(combo[1]);
    if (n < 1 || n > 3) return { error: 'Drawers over doors must be 1-3 (e.g. 1D+2d)' };
    return {
      value: n === 1
        ? { kind: 'drawer-over-doors', topDrawerHeight: 6, doorCount: Number(combo[2]) }
        : { kind: 'drawer-over-doors', drawers: new Array(n).fill(6), doorCount: Number(combo[2]) },
      shelves: 1,
    };
  }

  // n drawers
  const drawers = spec.match(/^(\d+)D$/);
  if (drawers) {
    const n = Number(drawers[1]);
    if (n < 1 || n > 5) return { error: 'Drawer count must be 1–5' };
    return { value: { kind: 'drawers', drawerCount: n }, shelves: 0 };
  }

  // n doors
  const doors = spec.match(/^(\d+)d$/);
  if (doors) {
    const n = Number(doors[1]);
    if (n < 1 || n > 2) return { error: 'Door count must be 1 or 2' };
    return { value: { kind: 'doors', doorCount: n }, shelves: type === 'tall' ? 4 : 2 };
  }

  return { error: `Unrecognised front "${spec}"` };
}

export function describeSpec(cab) {
  const f = cab.front || {};
  switch (f.kind) {
    case 'drawers': {
      const rows = f.drawers?.length || f.drawerCount;
      const across = Math.max(1, ...(f.drawers || []).map((d) => (typeof d === 'object' ? d.across : 1) || 1));
      return `${rows} drawer${rows > 1 ? 's' : ''}${across > 1 ? `, ${across} across` : ''}`;
    }
    case 'doors': return `${f.doorCount} door${f.doorCount > 1 ? 's' : ''}`;
    case 'drawer-over-doors': {
      const rows = f.drawers?.length || f.drawerCount || 1;
      const across = Math.max(1, ...(f.drawers || []).map((d) => (typeof d === 'object' ? d.across : 1) || 1));
      const stack = across > 1
        ? `${across} drawers side by side`
        : `${rows} drawer${rows > 1 ? 's' : ''}`;
      return `${stack} over ${f.doorCount} door${f.doorCount > 1 ? 's' : ''}`;
    }
    case 'sink': return `sink base, ${f.doorCount} door${f.doorCount > 1 ? 's' : ''}${f.falseFront ? ' + false front' : ''}`;
    case 'blind': return `blind corner (blind on the ${f.blindSide || 'right'})`;
    case 'open': return 'open shelving';
    default: return f.kind || '—';
  }
}

/** Render a cabinet back to its shorthand, so an edit can start from it. */
export function cabinetToShorthand(cab) {
  if (!cab) return '';
  const prefix = { base: 'B', wall: 'W', tall: 'T' }[cab.type] || 'B';
  const width = fmtIn(cab.width);
  const f = cab.front || {};
  let front = '';
  switch (f.kind) {
    case 'drawers': front = `${f.drawers?.length || f.drawerCount || 3}D`; break;
    case 'doors': front = `${f.doorCount || 1}d`; break;
    case 'drawer-over-doors': front = `${f.drawers?.length || f.drawerCount || 1}D+${f.doorCount || 2}d`; break;
    case 'sink': front = f.falseFront ? 'sinkff' : 'sink'; break;
    case 'blind': front = f.blindSide === 'left' ? 'blindL' : 'blindR'; break;
    case 'open': front = 'open'; break;
    default: front = '';
  }
  return front ? `${prefix}${width}:${front}` : `${prefix}${width}`;
}
