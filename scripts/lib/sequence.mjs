// Build sequence. Dependencies are real: the tile setter cannot come before
// the counters are down, the counters cannot go down before the boxes are
// installed and levelled, and pure tung oil needs weeks it will not give back.

import { STANDARDS } from './defaults.mjs';
import { fmtIn } from './frac.mjs';

export function buildSequence(ctx, std = STANDARDS) {
  const { cabinetCount, doorCount, drawerCount, hours, partCount, tungOil, backsplash, painting, prototype } = ctx;
  const drawerBoxes = drawerCount;
  const fronts = doorCount + drawerCount;

  const phases = [
    {
      id: 'design',
      name: 'Finalise design and decisions',
      days: 7,
      depends: [],
      owner: 'you',
      tasks: [
        'Close out the door construction decision — it changes the material order',
        'Confirm appliance model numbers and their actual cut-out dimensions, not the brochure numbers',
        'Confirm sink model and whether it is undermount (undermount in butcher block needs careful sealing)',
        'Order the cope-and-stick bit set if going with a hardwood frame',
        'Get three backsplash quotes, priced labor-only and supply-and-install',
      ],
      notes: ['Nothing downstream is cheap to change after the plywood is cut.'],
    },
    {
      id: 'order',
      name: 'Order materials',
      days: 3,
      depends: ['design'],
      owner: 'you',
      tasks: [
        'Plywood — ask the yard to pull sheets with clean faces and check for voids on the edges',
        'Hardwood, if applicable — buy the full board-foot quantity in one trip so the colour matches',
        'Butcher block slabs — inspect on delivery for cupping and end checks',
        'Undermount slides, hinges, pulls, levelers',
        'Pure tung oil and citrus solvent',
      ],
      notes: ['Let the butcher block acclimate indoors, flat and supported, for at least a week before you cut it.'],
    },
    {
      id: 'demo',
      name: 'Demo and prep',
      days: 2,
      depends: ['order'],
      owner: 'you',
      tasks: [
        'Pull old cabinets, counters, and backsplash',
        'Patch and skim the walls — a flat wall is what makes frameless cabinets look right',
        'Find and mark every stud; mark the ledger line dead level around the room',
        'Move any plumbing or electrical that the new layout requires',
        'Check the floor for level and record the worst dip — the levelers have to absorb it',
      ],
      notes: ['Measure the room again once it is bare. Compare it to the plan before cutting anything.'],
    },
    {
      id: 'ledger',
      name: 'Install wall ledger',
      days: 1,
      depends: ['demo'],
      owner: 'you',
      tasks: [
        `Rip and install the ${std.ledgerStock} ledger with its top edge at exactly ${std.ledgerHeightAboveFloor}" above the high point of the floor`,
        'Screw into every stud, two screws per stud',
        'Check level along the whole run and across corners',
        'Then check the top face for FLATNESS, not just level, and plane or shim any high spot. Three things land on it in one plane: the bottom edge of each side, and the full width of the back\'s bottom edge, because the back runs the whole box height. A high spot anywhere under a box lifts it on the back\'s edge and rocks it, and the levelers at the front cannot take that out',
      ],
      notes: [
        'The ledger sets the height of the entire kitchen. If it is off, every counter and every door line is off.',
        'Set it off the HIGH point of the floor, then let the front levelers take up the low spots.',
      ],
    },
    {
      id: 'carcasses',
      name: 'Cut and assemble carcasses',
      // Trimming is in this phase, not its own: the second pass happens at the
      // same bench on the same day as the breakdown, part by part.
      days: Math.max(2, Math.ceil((hours.carcasses + (hours.trimming || 0)) / 7)),
      depends: ['order'],
      owner: 'you',
      parallelWith: ['demo', 'ledger'],
      tasks: [
        `Trim the factory edge off ALL FOUR sides of every sheet first — ${fmtIn(std.nestMargin, 32)}" a side, so a 96" x 48" sheet becomes ${fmtIn(std.sheetLength - 2 * std.nestMargin)}" x ${fmtIn(std.sheetWidth - 2 * std.nestMargin)}". The diagrams are laid out in that rectangle and every coordinate on them is measured from the near trimmed corner, so this is not optional tidying — it is the datum the whole layout references`,
        ...(std.cutAllowance > 0 ? [
          `Break down sheets following the cutting diagrams, at the ROUGH sizes they show — every part ${fmtIn(std.cutAllowance, 32)}" proud on all four sides. Circular saw and a straightedge is enough here and that is the point: the rough pass does not have to be accurate, so nothing on a full sheet has to be`,
          `Then cut every part to the FINISHED size on the cut list, on the table saw against a fence, with the part flat and manageable. Two passes on all ${partCount} parts. Label each one as it comes off the saw and tick it off the list, because a part that is still rough looks exactly like a part that is done`,
          `Keep the rough and the finished numbers straight: finished is what every housing, interior, drawer box and appliance slot in this plan was computed from. A part left at its rough size is ${fmtIn(2 * std.cutAllowance, 32)}" too big in both directions and will not go into a dado`,
        ] : ['Break down sheets following the cutting diagrams — label every part as it comes off the saw']),
        'Caliper the box ply and set the dado width to the measured thickness, not to 3/4". Test the fit in an offcut before a single side is cut',
        'Mark the B face on every 3/4" sheet before you break it down, and mark which way it points on each part as it comes off the saw. The 3/4" is B-2, and the two parts it makes want OPPOSITE faces showing: a BOX SIDE puts its B face INWARD, because the interiors are unfinished and that is the surface you see with a door open; an END PANEL puts its B face OUTWARD, because that is the show face. Get one backwards and you find out at finishing, with the box glued up',
        'Set the cutter to 1/4" deep ONCE — every housing on every side is that depth, and it stays there for the next four steps',
        'BASE sides: rabbet the rear edge 1/2" wide, full height, for the back. Through cut, one fence setting, no stops — do these first, they are the easiest and they get your hand in',
        'WALL sides: groove for the back 1/2" wide, full height, with its front wall 13 3/4" back from the front edge — the back sits 3/4" forward of the rear edge and two rails fill the pocket behind it. Second fence setting, still the same 1/4" depth',
        'EVERY bottom dado is cut to the TONGUE, not to the sheet — 3/8" wide on a plain bottom, 5/8" on WC2, WC5 and WC6 where a doubler takes the panel to 1". Both nominal numbers, so these are the housings on the job you do not caliper: cut the dado, then take the rabbet down until the tongue drops in',
        'EVERY bottom gets its UNDERSIDE rabbeted 1/4" x 3/8" at each end, leaving the tongue at the TOP. Rabbet the wrong face and the panel finishes 3/8" proud of the sides instead of flush. The point is that the panel\'s underside and the sides\' bottom edges end up in ONE plane: on a wall box that stops 3/8" of each side hanging in the air, and on a base box it closes the 3/8" slot that would otherwise run the whole length of the toe kick, because the 4 1/2" kick skin tops out at the sides\' bottom edges and not at the panel',
        'WC2, WC5 and WC6 only: laminate the 1/4" doubler to the TOP of the bottom first, both layers cut proud, then trim the pair to length and rabbet them as one 1" board. Machining after the glue-up is what keeps both ends registered. On top, so the underside plane never moves and nothing shows from the room',
        'Dado the sides for the bottoms, stopped 1/2" short of the front edge. Base sides also get the inside rail\'s dado at the top rear. One setting, one stop block, all of them',
        'WALL sides: notch 3/4" x 3 1/2" off the TOP REAR and BOTTOM REAR corners for the two rails. Open on two sides, like the base stretcher notches — they drop in rather than slide in',
        'Notch the top edge of the sides, 3/4" down, same 1/4" depth: BASE, 4" at the front edge and 4 1/2" at the rear where it runs on into the back\'s rabbet. WALL and TALL, the full depth of the side in one through cut — this is the top panel, and it drops in from above rather than sliding down a dado. On a wall side the through cut crosses the back\'s groove and takes the top 3/4" off its walls, which is fine: the top panel and the top rail sandwich the back\'s top edge right there',
        'Notch 1/4" x 1/2" off both front corners of every bottom and partition to clear the stopped end of its dado. Stretchers and tops need no notch — they drop in from above',
        'Edge-band the front edges of sides, bottoms, shelves and the front stretchers before assembly',
        'Drill shelf-pin holes with a jig while the panels are still flat on the bench',
        'Shelves over 30" of span are cut 3/4" NARROWER in depth and get a solid maple nosing on the front edge instead of banding: 3/4" x 1-1/2", top flush with the shelf so 3/4" hangs below. 6 shelves, WC5 and WC6. The drop is the whole point — level with the panel it adds about 2%, hanging below it roughly doubles the shelf',
        'Glue and clamp each nosing to its ply edge, then flush-trim the top. Finished depth comes out the same 12 1/2" as every other shelf',
        'Cut every shelf with its grain running the LONG way, across the span — the diagrams place them that way and a rotated one is invisible until it is loaded. WC5 and WC6 span over 31"',
        'Dry-fit one whole box before any glue touches a dado — this is the step that finds a housing cut to 3/4" instead of to the sheet',
        'Cut the bottom dado 3/8" UP from the bottom edge of the side, not flush with it. That 3/8" shoulder is what the bottom bears on, and the side edge below it is what lands on the levelers and the ledger',
        'Assemble boxes with the back in from the start: it is captured on both edges and it is what pulls the box square. Check the diagonals before the glue sets',
        'There is no sliding and no strict order. Every housing on a side is open perpendicular to its inner face, so a box goes together as a sandwich: one side flat on the bench inner face up, every part dropped straight down into it, the second side lowered on. Glue and brad side one, then lower side two and brad it — the brads hold each housing while the glue cures and you never need a clamp across 33 5/8"',
        'BASE backs: brad all four edges at 4" centres with 1" 18-gauge. Strike the lines off the parts behind the back, not off its edges — 3/4" up from the bottom of the back for the bottom panel (it stands 3/8" proud of the sides), 3/8" down for the rear stretcher, and 1/8" in at the sides for the rabbet shoulder',
        'WALL backs: brad two runs only, into the top and bottom rails, from INSIDE the box. The side edges are buried in the groove and get glue alone — nothing can reach them and nothing needs to',
      ],
      notes: [`${cabinetCount} boxes, roughly ${hours.carcasses} hours of shop time${hours.trimming ? `, plus ${hours.trimming} hours trimming ${partCount} parts from their rough size to their finished size — the second pass is the single largest line in this phase` : ''}.`],
    },
    {
      id: 'drawerboxes',
      name: 'Build drawer boxes',
      days: Math.max(1, Math.ceil(hours.drawerBoxes / 7)),
      depends: ['carcasses'],
      owner: 'you',
      tasks: [
        'Cut drawer parts — depth must equal the nominal slide length exactly, and mark the show face of all four parts before anything goes on the saw',
        'Dial the locking rabbet in on offcuts first: the dado 1/4" wide with its far shoulder one CALIPERED sheet thickness back from the end, then the rabbet taken down until the tongue drops in. Two settings, then they do not move again',
        'Cut the corners — 4 dados in the sides, 4 rabbeted ends on the fronts and backs, the rabbet on the OUTER face every time',
        'Groove for the bottoms, notch the backs for the undermount locking devices',
        'Assemble and check each box for square; undermount slides are unforgiving of a racked box',
        'Dry-fit one box into its cabinet and confirm the slide engages before building the rest',
      ],
      notes: [
        `${drawerBoxes} drawer boxes, ${4 * drawerBoxes} locking-rabbet corners. Build one, test it, then batch the rest.`,
        'Undermount slides want ±1/32". Measure each finished box rather than trusting the cut list.',
      ],
    },
    {
      id: 'fronts',
      name: 'Build doors and drawer fronts',
      days: Math.max(3, Math.ceil(hours.fronts / 7)),
      depends: ['order'],
      owner: 'you',
      parallelWith: ['carcasses'],
      tasks: [
        'Mill all frame stock to final thickness in one session so it matches',
        'Cut a test door first and verify the reveal against a real cabinet opening',
        'Machine all rails and stiles, then dry-assemble every front before gluing any',
        'Glue up — check each front for square and flat; a twisted door cannot be fixed later',
      ],
      notes: [`${fronts} fronts (${doorCount} doors, ${drawerCount} drawer fronts), roughly ${hours.fronts} hours.`],
    },
    {
      id: 'finish-fronts',
      name: painting ? 'Prime and paint fronts and boxes' : 'Finish fronts and boxes',
      days: Math.max(4, Math.ceil(hours.finishing / 6)),
      depends: ['fronts', 'carcasses'],
      owner: 'you',
      tasks: [
        'Sand everything to 180, then dust off thoroughly',
        painting
          ? 'Prime, sand, prime again, then two topcoats — both faces, so the fronts do not cup'
          : 'Apply your clear finish to both faces of every front',
        'Finish the fronts flat on a rack, not hanging, and give each coat its full recoat time',
        'Keep the fronts on the rack until install — stacking them will print marks into soft finish',
      ],
      notes: ['Finishing takes longer than building. Budget the drying time honestly.'],
    },
    {
      id: 'install-boxes',
      name: 'Install cabinet boxes',
      days: 2,
      depends: ['ledger', 'carcasses'],
      owner: 'you',
      tasks: [
        'Set the wall cabinets first — easier without base cabinets in the way',
        `Set the base boxes on the ledger at the rear, ${std.levelersPerCabinetFront} levelers at the front`,
        'B6, B7 and B8 get ONE more leveler under the middle of the bottom, in its own 2x4 block. Fit it LAST, after the box is level and bearing on its corners, and wind it up only until it just touches. It sits in the same plane as the corner feet now that the bottom is rabbeted flush, so it needs no extra reach. Wound hard it crowns the bottom and lifts the box off its corner bearing, which is worse than leaving it out',
        'Level each box front to back and side to side, then clamp and screw boxes to each other',
        'Shim and scribe to the walls; add filler strips where runs meet',
        'Confirm the whole top plane is level before anything else happens',
      ],
      notes: ['Get the top plane dead flat here. The butcher block will telegraph every error in it.'],
    },
    {
      id: 'template',
      name: 'Template and cut countertops',
      days: 2,
      depends: ['install-boxes'],
      owner: 'you',
      tasks: [
        'Template from the installed boxes, not from the drawings',
        'Cut slabs to length; scribe the back edge to the wall',
        'Cut the sink and cooktop openings — support the offcut so it cannot tear out',
        'Round over or chamfer the front edge and sand to 180',
        'Dry-fit, mark the seam locations, then take the slabs back off',
      ],
      notes: ['Do not install the slabs yet. They get oiled off the cabinets.'],
    },
    {
      id: 'oil',
      name: 'Oil the butcher block',
      days: (tungOil?.activeDays || 15),
      depends: ['template'],
      owner: 'you',
      critical: true,
      tasks: (tungOil?.schedule || []).map(
        (c) => `Day ${c.day}: coat ${c.coat} — ${c.mix}, ${c.surfaces} (~${c.mixQuarts} qt)`
      ),
      notes: [
        `${tungOil?.coats || std.tungOilCoats} coats with ${std.tungOilCureDaysBetweenCoats} days between each: about ${tungOil?.activeDays || 15} days of elapsed time for roughly an hour of work per coat.`,
        'This is the longest unavoidable wait in the project. Start it as soon as the slabs are cut.',
        'Lay rags out flat outdoors to dry. They can self-ignite in a bin.',
      ],
    },
    {
      id: 'install-counters',
      name: 'Install countertops',
      days: 1,
      depends: ['oil'],
      owner: 'you',
      tasks: [
        'Set the slabs; fasten from underneath through oversized holes or figure-8 clips so the wood can move',
        'Join and clamp any seams; keep the joint tight and flush',
        'Set the sink and seal every cut edge inside the opening',
        'Reconnect the plumbing',
      ],
      notes: ['Never screw a solid wood top down rigidly. It has to be able to move across its width.'],
    },
    {
      id: 'hang-fronts',
      name: 'Hang doors, fit drawers, set pulls',
      days: 2,
      depends: ['install-boxes', 'finish-fronts', 'drawerboxes'],
      owner: 'you',
      tasks: [
        'Bore hinge cups and mount the doors; adjust until every reveal is even',
        'Mount the drawer fronts to the boxes — use double-sided tape to position before screwing',
        'Fit the slides, adjust the soft-close, check that every front sits flush when shut',
        'Drill for pulls with a jig, not by measuring each one',
        'Install the toe kick skins',
      ],
      notes: ['Reveals are what make a DIY kitchen read as built or bought. Spend the time here.'],
    },
    {
      id: 'backsplash',
      name: 'Backsplash installation (subcontracted)',
      days: 3,
      depends: ['install-counters', 'hang-fronts'],
      owner: 'installer',
      tasks: [
        'Confirm the installer has the tile on hand and has dry-laid the pattern',
        'Mask the butcher block completely — thinset and grout haze are hard on an oiled surface',
        'Confirm outlet box extensions are handled before tile goes up',
        'Walk the job before grout: pattern, layout at the outlets, and the edge trim detail',
      ],
      notes: [
        backsplash?.overBudget
          ? `Current estimate $${backsplash.total} is over the $${backsplash.cap} cap — resolve this before scheduling.`
          : `Estimated $${backsplash?.total ?? '—'} against the $${backsplash?.cap ?? std.backsplashBudget} cap.`,
        `The tung oil should be ${std.tungOilFullCureDays} days past its last coat, or masked very carefully.`,
      ],
    },
    {
      id: 'punchlist',
      name: 'Punch list',
      days: 2,
      depends: ['backsplash'],
      owner: 'you',
      tasks: [
        'Caulk and touch up where cabinets meet walls',
        'Re-adjust every hinge and slide after the house has settled around the new work',
        'Install any light rail, scribe moulding, or filler trim',
        'First maintenance oil coat on the counter once it is fully cured',
      ],
      notes: [`Put a reminder at ${std.tungOilFullCureDays} days to re-oil, then roughly monthly for the first six months.`],
    },
  ];

  // The prototype goes between the material order and the production cutting,
  // because that is where it actually sits: nothing else gets broken down until
  // the test box has been measured and the door construction is settled.
  if (prototype) {
    const buildDays = Math.ceil(prototype.hours.total / 7);
    const at = phases.findIndex((p) => p.id === 'order') + 1;
    phases.splice(at, 0, {
      id: 'prototype',
      name: 'Build the prototype',
      // Build time plus two days, because the sample doors have to be finished
      // and dry before they tell you anything about the decision.
      days: Math.max(3, buildDays + 2),
      depends: ['order'],
      owner: 'you',
      tasks: prototype.steps,
      notes: [
        `${prototype.hours.box} h for the box and its fronts, ${prototype.hours.samples} h for ${prototype.samples.length} sample door${prototype.samples.length === 1 ? '' : 's'}, ${prototype.hours.top} h for the top${prototype.hours.facade ? `, ${prototype.hours.facade} h for the wall facade` : ''}. About $${prototype.purchaseTotal} of material.`,
        ...(prototype.facade
          ? [`The facade goes first — ${prototype.hours.facade} h of 2x4 and a screw gun, done while the frame stock is stickered and acclimating, which is time the box cannot use anyway. It is also the only rehearsal the wall ledger gets before it is carrying ${prototype.kitchenCabinets} boxes.`]
          : []),
        `The top's oil schedule runs ${prototype.top.oil.activeDays} days in the background and does not hold the box up — but it is the practice run before ${prototype.top.oil.coats} coats go on the real counters.`,
        `Time this box honestly. It is the only calibration you will get on the hour estimates for the ${prototype.kitchenCabinets} kitchen cabinets.`,
      ],
    });
    for (const p of phases) {
      if (p.id === 'carcasses' || p.id === 'fronts') {
        p.depends = p.depends.map((d) => (d === 'order' ? 'prototype' : d));
      }
      if (p.id === 'design') {
        p.notes = [...(p.notes || []),
          'The door construction does not have to close here — the prototype phase is what closes it. What this phase has to settle is the material order.'];
      }
    }
  }

  // Earliest start / finish by dependency, assuming you only work one phase at
  // a time unless it is explicitly marked parallel.
  const byId = Object.fromEntries(phases.map((p) => [p.id, p]));
  const finish = {};
  const resolve = (id, seen = new Set()) => {
    if (finish[id] != null) return finish[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const p = byId[id];
    const start = p.depends.length ? Math.max(...p.depends.map((d) => resolve(d, seen))) : 0;
    p.earliestStart = start;
    finish[id] = start + p.days;
    p.earliestFinish = finish[id];
    return finish[id];
  };
  phases.forEach((p) => resolve(p.id));

  const totalDays = Math.max(...phases.map((p) => p.earliestFinish));
  const criticalPath = tracePath(byId, phases.reduce((a, b) => (b.earliestFinish > a.earliestFinish ? b : a)));

  return {
    phases,
    totalDays,
    totalWeeks: Math.round((totalDays / 7) * 10) / 10,
    criticalPath,
    shopHours: hours.total,
    note: 'Elapsed days assume dependencies only; phases marked parallel can overlap with shop work.',
  };
}

function tracePath(byId, phase, acc = []) {
  acc.unshift(phase.id);
  if (!phase.depends.length) return acc;
  const prev = phase.depends
    .map((d) => byId[d])
    .reduce((a, b) => (b.earliestFinish > a.earliestFinish ? b : a));
  return tracePath(byId, prev, acc);
}
