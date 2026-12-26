// A complete worked example: an L-shaped kitchen with a 12' sink wall and a
// 7'6" range wall. Useful for seeing the whole site populated before you have
// your own numbers in, and as a reference for the data shape.

export function demoKitchen() {
  return {
    schemaVersion: 1,
    isDemo: true,
    project: {
      name: 'Example kitchen (demo data)',
      targetStart: '2026-03-01',
      notes: 'Replace this with your own numbers: node scripts/collect.mjs',
    },
    standards: { ceilingHeight: 96, salesTaxRate: 0.07 },
    materials: {},
    sheetChoices: { box: 'ply-0.75-maple', back: 'ply-0.5-maple', drawer: 'ply-0.5-maple', panel: 'ply-0.25-maple' },
    finishPlan: { painted: true, notes: 'Sprayed waterborne alkyd, satin' },
    layout: { cooks: 1, walkways: [{ label: 'Sink wall to island', width: 44 }] },
    walls: [
      {
        id: 'W1', label: 'Sink wall', length: 144, height: 96,
        insideCornerAtStart: false, insideCornerAtEnd: true,
        openings: [{ kind: 'window', label: 'Window over sink', start: 54, width: 36, sillHeight: 42, headHeight: 78 }],
      },
      {
        id: 'W2', label: 'Range wall', length: 90, height: 96,
        insideCornerAtStart: true, insideCornerAtEnd: false,
        openings: [],
      },
      {
        id: 'W3', label: 'Pantry wall', length: 48, height: 96,
        insideCornerAtStart: false, insideCornerAtEnd: false,
        openings: [{ kind: 'door', label: 'Doorway to dining', start: 0, width: 0.01, headHeight: 80 }],
      },
    ],
    appliances: [
      { id: 'SINK-1', kind: 'sink', label: '30" single bowl', wall: 'W1', position: 58.5, width: 30, depth: 19, mount: 'drop-in', notes: 'Drop-in chosen to be kinder to the butcher block' },
      { id: 'DW-1', kind: 'dishwasher', label: 'Bosch 300', wall: 'W1', position: 33, width: 24, notes: 'Left of the sink' },
      { id: 'RANGE-1', kind: 'range', label: '30" slide-in', wall: 'W2', position: 30, width: 30, notes: '' },
      { id: 'HOOD-1', kind: 'hood', label: '30" wall hood', wall: 'W2', position: 30, width: 30, bottomHeight: 66, notes: '' },
      { id: 'FRIDGE-1', kind: 'fridge', label: '36" French door', wall: 'W3', position: 12, width: 36, depth: 36, notes: '' },
    ],
    cabinets: [
      // Sink wall: drawer bank, dishwasher bay, sink base, drawer bank
      { id: 'B1', label: 'Drawer bank', type: 'base', wall: 'W1', position: 0, width: 33, front: { kind: 'drawers', drawerCount: 3 }, shelves: 0, exposedEnds: true, notes: 'Left end is exposed to the room' },
      { id: 'B2', label: 'Sink base', type: 'base', wall: 'W1', position: 57, width: 33, front: { kind: 'sink', doorCount: 2, falseFront: false }, shelves: 0, notes: '' },
      { id: 'B3', label: 'Drawer bank', type: 'base', wall: 'W1', position: 90, width: 33, front: { kind: 'drawers', drawerCount: 3 }, shelves: 0, notes: '' },
      { id: 'B4', label: 'Utensil drawers', type: 'base', wall: 'W1', position: 123, width: 21, front: { kind: 'drawers', drawerCount: 3 }, shelves: 0, notes: '' },
      // Range wall
      { id: 'B5', label: 'Pot drawers', type: 'base', wall: 'W2', position: 0, width: 30, front: { kind: 'drawers', drawerCount: 2 }, shelves: 0, notes: '' },
      { id: 'B6', label: 'Spice drawers', type: 'base', wall: 'W2', position: 60, width: 30, front: { kind: 'drawers', drawerCount: 3 }, shelves: 0, exposedEnds: true, notes: '' },
      // Wall cabinets
      { id: 'WC1', label: 'Glassware', type: 'wall', wall: 'W1', position: 0, width: 33, front: { kind: 'doors', doorCount: 2 }, shelves: 2, notes: '' },
      { id: 'WC2', label: 'Everyday dishes', type: 'wall', wall: 'W1', position: 96, width: 30, front: { kind: 'doors', doorCount: 2 }, shelves: 2, notes: '' },
      { id: 'WC3', label: 'Baking', type: 'wall', wall: 'W1', position: 126, width: 18, front: { kind: 'doors', doorCount: 1 }, shelves: 2, notes: '' },
      { id: 'WC4', label: 'Left of hood', type: 'wall', wall: 'W2', position: 0, width: 30, front: { kind: 'doors', doorCount: 2 }, shelves: 2, notes: '' },
      { id: 'WC5', label: 'Right of hood', type: 'wall', wall: 'W2', position: 60, width: 30, front: { kind: 'doors', doorCount: 2 }, shelves: 2, notes: '' },
      // Pantry
      { id: 'T1', label: 'Pantry', type: 'tall', wall: 'W3', position: 0, width: 12, height: 84, front: { kind: 'doors', doorCount: 1 }, shelves: 5, exposedEnds: true, notes: 'Narrow pantry beside the fridge' },
    ],
    counterRuns: [
      { id: 'CT-1', wall: 'W1', start: 0, length: 144, depth: 25, finishedEnds: 1, cutouts: [{ kind: 'sink', label: '30" single bowl', width: 30, depth: 19, position: 58.5 }], notes: 'Left end exposed, needs a finished end' },
      { id: 'CT-2', wall: 'W2', start: 0, length: 30, depth: 25, finishedEnds: 0, cutouts: [], notes: 'Left of the range' },
      { id: 'CT-3', wall: 'W2', start: 60, length: 30, depth: 25, finishedEnds: 1, cutouts: [], notes: 'Right of the range, exposed end' },
    ],
    backsplashAreas: [
      { id: 'BS-1', wall: 'W1', start: 0, end: 144, bottom: 36, top: 54, trimLf: 14, deductions: [{ label: 'Window over sink', width: 36, height: 18 }], notes: '' },
      { id: 'BS-2', wall: 'W2', start: 0, end: 30, bottom: 36, top: 54, trimLf: 5, deductions: [], notes: '' },
      { id: 'BS-3', wall: 'W2', start: 30, end: 60, bottom: 36, top: 66, trimLf: 6, deductions: [], notes: 'Full height behind the range, up to the hood' },
      { id: 'BS-4', wall: 'W2', start: 60, end: 90, bottom: 36, top: 54, trimLf: 5, deductions: [], notes: '' },
    ],
    decisions: [
      { id: 'door-construction', question: 'How are the shaker doors and drawer fronts built?', options: ['hw-frame-ply-panel', 'all-solid-hardwood', 'all-plywood'], chosen: null, rationale: 'Still comparing. Leaning hardwood frame with a ply panel for stability under paint.', decidedOn: null },
      { id: 'hardwood-species', question: 'Which hardwood for the door frames?', options: ['hard maple', 'poplar (paint only)', 'white oak', 'cherry'], chosen: 'hard maple', rationale: 'Matches the butcher block if we ever go clear-finish.', decidedOn: '2026-01-15' },
      { id: 'pull-style', question: 'Pulls or knobs, and which finish?', options: ['bar pulls', 'cup pulls + knobs', 'knobs only'], chosen: null, rationale: '', decidedOn: null },
      { id: 'interior-finish', question: 'Cabinet interiors: prefinished ply, site-finished, or left raw?', options: ['prefinished maple ply', 'site-finished', 'left raw'], chosen: 'left raw', rationale: 'Saves a week of finishing and the interiors look better than we could spray.', decidedOn: '2026-01-10' },
      { id: 'sink-mount', question: 'Sink mounting in butcher block?', options: ['undermount (seal carefully)', 'drop-in (safer on wood)', 'farmhouse'], chosen: 'drop-in (safer on wood)', rationale: 'Water at an undermount seam is the most common way an oiled wood top fails.', decidedOn: '2026-01-20' },
      { id: 'tile-choice', question: 'Which backsplash tile?', options: ['subway', 'zellige', 'handmade square', 'slab/stone'], chosen: null, rationale: 'Zellige is the favourite but may not fit the cap.', decidedOn: null },
    ],
    backsplashQuotes: [
      { vendor: 'Example Tile Co', amount: 1250, scope: 'labor-only', leadTimeDays: 21, notes: 'We supply tile and trim' },
      { vendor: 'Another Installer', amount: 1850, scope: 'supply-install', leadTimeDays: 10, notes: 'Includes their subway tile' },
    ],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}
