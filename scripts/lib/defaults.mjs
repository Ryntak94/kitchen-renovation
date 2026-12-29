// Construction standards for THIS kitchen, locked to the decisions made up front:
//   - frameless carcass, full-overlay doors/fronts
//   - shaker doors + 5-piece shaker drawer fronts
//   - full-width drawers; deeper drawers toward the bottom
//   - cabinets rest on a rear wall ledger; front carried by adjustable leg levelers
//   - undermount soft-close slides
//   - maple butcher block tops, pure tung oil finish
//   - backsplash subcontracted, hard cap on spend
// Every number here is an editable default; the wizard writes overrides into kitchen.json.

export const STANDARDS = {
  // ---- vertical stackup -------------------------------------------------
  counterHeight: 36,        // finished floor to top of butcher block
  counterThickness: 1.5,    // 1-1/2" butcher block
  toeKickHeight: 4.5,       // floor to underside of cabinet box
  toeKickSetback: 3,        // face of kick back from face of door
  baseBoxHeight: 30,        // = counterHeight - counterThickness - toeKickHeight
  wallBoxHeight: 30,
  tallBoxHeight: 84,
  backsplashGap: 18,        // counter to underside of wall cabinets
  ceilingHeight: 96,

  // ---- depths -----------------------------------------------------------
  baseBoxDepth: 23.25,      // box only; + 3/4" door = 24" finished
  wallBoxDepth: 15,
  tallBoxDepth: 23.25,
  counterDepth: 25,         // 1" overhang past the 24" finished base.
                            // Keep this <= your slab width: 25.5" forces
                            // 30"-wide stock and a rip on every run.
  counterOverhang: 1,

  // ---- sheet goods ------------------------------------------------------
  caseThickness: 0.75,      // 3/4" ply: sides, bottoms, tops, stretchers, shelves
  backThickness: 0.5,       // 1/2" ply back, housed in a rabbet in each side's
                            // rear edge; captured on both edges, squares the box
  drawerBoxThickness: 0.5,  // 1/2" ply drawer box sides
  // 1/2" bottoms, rabbeted down to a 1/4" tongue on their TOP face so the
  // tongue still fits the same 1/4" groove and the underside of the bottom
  // stays in one plane — the undermount hardware references the underside.
  // A full-thickness 1/2" groove would cut a 1/2" side in half.
  drawerBottomThickness: 0.5,
  drawerBottomTongue: 0.25,
  doorPanelThickness: 0.25, // 1/4" ply shaker panel (hardwood-frame options)
  sheetLength: 96,
  sheetWidth: 48,
  kerf: 0.125,
  boardEndTrim: 1,          // off one end of every strip before any part is cut
  boardWidthReserve: 0.125, // width held back on every board: nominal stock runs
                            // narrow, and a rip pattern with no slack is one
                            // that only works on a perfect board
  nestMargin: 0.25,         // factory-edge trim, taken off ALL FOUR edges of
                            // every sheet before any part is cut. A factory
                            // edge is neither straight nor reliably square,
                            // and on a guillotine layout every cut references
                            // off one of them eventually: the near two set the
                            // origin every coordinate is measured from, and
                            // the far two end up as the outside edge of the
                            // last part out of each band. So all four come
                            // off, and the usable sheet is
                            // 95-1/2" x 47-1/2" rather than 96" x 48".

  // ---- cut allowance -----------------------------------------------------
  // Every part is cut PROUD by this much on all four sides and then trimmed
  // back to the finished size in the cut list. So a part grows by twice this
  // on each axis: a 29" x 22-3/4" bottom is broken out of the sheet at
  // 30" x 23-3/4" and comes back to 29" x 22-3/4" on the second pass.
  //
  // This is a two-stage cut, and the cut lists now carry both numbers: ROUGH
  // is what you mark on the sheet, FINISHED is what the box is built to.
  // Nothing in the geometry moves — every interior, every housing, every
  // drawer box and every appliance slot is still computed from the finished
  // size, because that is the size the part ends up.
  //
  // What it buys: the first cut never has to be accurate. You break the sheet
  // down with a circular saw and a straightedge, carry parts that are already
  // close to the table saw, and every finished edge is cut on a flat part
  // against a fence — not on a 4x8 sheet you are wrestling alone. It also
  // means a blown cut, a chipped edge or a sheet that turns out to be out of
  // square costs you an eighth off a rough part instead of the part.
  //
  // What it costs is material, and it is not small: the allowance adds 1" to
  // each axis of all 481 parts, which is 4 more sheets across the kitchen.
  // See the Issues tab for the one place it cannot simply be trimmed back —
  // a coped rail end.
  //
  // Set to 0 to cut every part to finished size in one pass.
  cutAllowance: 0.5,

  // ---- carcass joinery --------------------------------------------------
  // Where the dado's LOWER CHEEK sits, measured up from the bottom edge of the
  // sides. It is not where the panel's underside sits — see flushBottom.
  //
  // The cheek exists so the bottom BEARS. At zero the housing is a notch open
  // at the bottom edge and only glue holds the bottom's front half up; with
  // 3/8" of side left under it, the panel lands on a shoulder.
  //
  // But the panel's underside must NOT sit up here, which is what this used to
  // mean and what was wrong with it. On a wall box it left 3/8" of each side
  // and of the back hanging below the panel with nothing under them — feet in
  // the air. On a BASE box it is worse and less obvious: toeKickHeight is
  // floor-to-underside-of-box and the box's lowest plane is the sides' edges,
  // so the 4 1/2" kick skin tops out 3/8" BELOW the bottom panel and leaves a
  // continuous 3/8" slot along the top of every toe kick, bounded only by the
  // 3/4" leg at each end. An H in section, and a crumb trap into the kick void.
  //
  // So every bottom is RABBETED on its underside at each end: only a tongue
  // (thickness - bottomRise) enters the dado, the panel's own rabbet shoulder
  // bears on this cheek, and the underside finishes level with the sides.
  // Keeps the bearing, loses the feet and the slot.
  //
  // It also means the bottom dado is cut to the TONGUE and not to the sheet,
  // which makes it the one housing on the job you do not caliper: cut the dado
  // to a nominal 3/8" (or 5/8" where a doubler takes the panel to 1") and take
  // the rabbet down until the tongue drops in.
  //
  // It costs nothing in interior height, and that is new. While the panel's
  // underside sat up here it took 3/8" off the box interior and 3/8" out of
  // the slack above the lowest drawer box. Rabbeted, the panel's TOP face
  // drops back to (sides' bottom edge + thickness), so the cabinet floor
  // returns to where it was and the lowest drawer gets its full 2" of slack
  // back. The old warning to check that 3/8" against the slide's real drop is
  // retired. (It was only ever a prose claim — no arithmetic in this plan
  // derived interior height from bottomRise.)
  bottomRise: 0.375,
  stretcherWidth: 4,        // top front/back stretchers on base cabinets
  nailerWidth: 3.5,         // hanging rail inside top rear of wall/tall cabinets,
                            // housed in the sides IN FRONT of the back: it carries
                            // the box's whole weight and must land in wood
  shelfSetback: 1.25,       // shelf depth = interior depth - this
  shelfSideClearance: 0.0625,

  // ---- housed carcass joinery -------------------------------------------
  // Every box is held together by a housing cut into the sides, and every one
  // of those housings is dadoDepth deep. One cutter height for the whole
  // kitchen. Three cuts, in order of how fussy they are:
  //
  //   RABBET, rear edge of each side, backThickness wide, full height.
  //     Takes the 1/2" back. A through cut, one fence setting, no stops, no
  //     corner notches — the cheapest cut on the job. The sides are cut to the
  //     FULL box depth and the back finishes flush with them, so the sides and
  //     the back land on the wall together. Captured on both edges, the back
  //     cannot rack, and that is what squares the box. (The two diagonal
  //     corner boxes are butted throughout and keep an applied back.)
  //
  //   NOTCH, top edge of each side, caseThickness down.
  //     Takes the two 4" top stretchers on a base box, and the TOP PANEL of a
  //     wall or tall box — the same cut, run the full depth of the side
  //     instead of 4" of it. Open at the top, so the part drops in and
  //     nothing has to be notched off it. On a base side the rear stretcher's
  //     notch runs on into the back's rabbet, so that corner is one longer
  //     cut; on a wall side the top's notch is a through cut that crosses the
  //     back's groove and takes the top 3/4" off its walls, which costs
  //     nothing — over that 3/4" the back's top edge is sandwiched between
  //     the top panel in front of it and the top rail behind it.
  //
  //     The top is NOT a stopped dado, and that was a real decision: a dado
  //     needs material above it, so the sides would have run dadoDepth past
  //     the top and left an upstand doing no work at 84", and the panel would
  //     have had to slide its full depth down a glued dado — and now that the
  //     ply is raw, that dado's glue grabs. A 1/4" x 3/4" notch ties the two sides together in shear just
  //     as well, and the only load a dado adds resistance to — uplift — does
  //     not exist on this part.
  //
  //   STOPPED DADO, across the inner face.
  //     Takes the bottom everywhere, and the hanging rail on a base or tall
  //     box. (A WALL box's two rails are corner notches, not dados.)
  //     Stopped, not through: a through dado leaves a notch
  //     on the front edge of the side, which is the edge that gets iron-on
  //     banding, and banding does not lie flat over a notch. So the dado dies
  //     dadoSetback short of the front and the housed part is notched at both
  //     front corners to match.
  //
  // What a housing is FOR: it locates the part and it bears the load. That
  // alone is the case for cutting them, and it is why they were chosen.
  //
  // The glue is a bonus on top, and it was not always. This plan spent a long
  // time writing glue off, because the box sheet was PREFINISHED and a housed
  // part presented two UV-cured faces to the dado's cheeks. There is no
  // prefinished ply on this job, so every housing is raw ply against raw ply
  // over its full gluing area and the joint is far stronger than the plan
  // used to claim. Nothing about the geometry changes — do not start
  // designing load paths that need the glue, because a starved or slipped
  // glue line is invisible and the housing is what you can actually inspect.
  //
  // Every one of these is open PERPENDICULAR to the side's inner face. None
  // of them needs a part slid in along its length, which is what makes the
  // carcass a sandwich: one side flat on the bench inner face up, every part
  // dropped straight down into it, the second side lowered on. There is no
  // assembly order to get wrong and no clamp reaching across the box — the
  // brad through each side face into the part's edge holds the housing while
  // the glue cures.
  //
  // dadoDepth comes out of the side's thickness, never out of the opening, so
  // the clear interior between the sides is unchanged and every drawer box,
  // slide length and appliance slot comes out exactly as before. What moves is
  // the LENGTH of the housed parts: interior width plus a dado depth each end.
  // Likewise the back's rabbet comes out of the side's depth, not the box's:
  // the sides grew by backThickness and every part between them is cut to the
  // front face of the back, exactly where it was before.
  dadoDepth: 0.25,
  dadoSetback: 0.5,
  // Width is deliberately absent. A dado is cut to the sheet in your hands,
  // not to a nominal number — "3/4" ply is usually 23/32", and a
  // part that rattles in its dado is a worse joint than the butt joint it
  // replaced. Caliper first, then set the cut.

  // ---- carcass fasteners -------------------------------------------------
  // No pocket holes anywhere on the job, and nothing holding a back but glue
  // and brads. The housings above carry the boxes;
  // what is left here is the backs, the two diagonal corners, and everything
  // that attaches a box to something outside itself.
  //
  // Every screw that holds a box together is driven from OUTSIDE, through the
  // face of a side and into the edge of the panel it carries. That direction is
  // what makes the screws disappear: every cabinet side the room can see is
  // covered by an applied finished end panel, a filler, the next cabinet in the
  // run, or the wall itself — so a head driven through a side face never ends
  // up looking at the room. See finishedEndPlan(), which is what guarantees it.
  //
  // The consequence for the build order is that the carcass screws go in BEFORE
  // the end panel, and they have to finish flush or below: a proud head holds
  // the panel off its glue line.
  fastener: {
    jointSpacing: 8,          // one screw per 8" of joint length, minimum 2
    jointEndInset: 2,         // first and last screw this far in from each end
    backSpacing: 4,           // back, brads around the perimeter. Closer than a
                              // screw line because a brad is a clamp, not a
                              // fastener — the rabbet and the glue are the
                              // joint, and these just hold it tight to cure
    panelScrews: 6,           // per finished end panel, driven from inside out
    gangScrews: 4,            // per pair of neighbouring boxes in a run
    baseWallScrews: 2,        // per base box, through the back into a stud. The
                              // ledger is a shelf: the box RESTS on it and
                              // nothing is fastened to it at all
    wallScrewsPerStud: 2,     // per stud, high, through a wall cabinet's rail.
                              // This is the fixing that carries the box.
    wallBottomScrews: 2,      // per wall box, low, through the back alone.
                              // Not carrying weight — a loaded 30" box pulls
                              // at its bottom edge with about 18 lb. They are
                              // only there so the box cannot lean out, and
                              // they work without a second rail solely because
                              // the rabbet brought the back out flush: there
                              // is no void behind it to crush it into.
    studSpacing: 16,
    // Clearance drilled through the part the head passes through, pilot bored
    // into the ply edge that takes the thread. 3/4" plywood edge splits on a
    // thread driven dry — the core is what holds, and it is the weakest place
    // on the panel.
    clearanceBit: 0.140625,   // 9/64"
    pilotBit: 0.09375,        // 3/32"
  },

  // ---- reveals (frameless full overlay) ---------------------------------
  revealOuter: 0.125,       // total side-to-side loss across a cabinet face
  revealCenter: 0.125,      // gap between a pair of doors
  revealTop: 0.0625,
  revealBottom: 0.0625,
  revealBetweenFronts: 0.125, // gap between stacked drawer fronts

  // ---- shaker door parts ------------------------------------------------
  doorThickness: 0.75,
  doorStileWidth: 2.25,
  doorTopRailWidth: 2.25,
  doorBottomRailWidth: 2.25,
  grooveDepth: 0.375,       // cope-and-stick groove / tongue length
  panelGap: 0.0625,         // total clearance for a ply panel in its groove
  panelGapSolid: 0.1875,    // wider for a solid glued-up panel (seasonal movement)
  minPanelDimension: 1.5,   // below this a 5-piece front looks cramped -> warn

  // ---- flat-back shaker doors -------------------------------------------
  // The stick cutter leaves a 1/4" slot centred in 3/4" stock, so the groove
  // sits 1/4" back from the front face with a 1/4" wall behind it. A 1/4"
  // panel drops straight in and is recessed 1/4" from BOTH faces — the back of
  // the door is hollow, a 1/4"-deep tray inside the frame.
  //
  // A flat back needs no change to the frame at all. Use a 1/2" panel and
  // rabbet its BACK face all round down to a 1/4" tongue: the tongue is flush
  // with the panel's FRONT, so it seats in the same groove while the extra
  // 1/4" of panel projects backwards and lands exactly on the back face.
  // Same trick the drawer bottoms use, in the other direction.
  //
  //     panel = doorThickness - grooveFrontWall = (3/4 + 1/4) / 2 = 1/2"
  //
  // That is an identity, not a round number: 1/2" is the ONLY panel thickness
  // that finishes flush in a centred 1/4" groove in 3/4" stock. It also means
  // panel thickness does not touch the front — the groove fixes the front
  // recess at 1/4" whatever goes in it. Thickness buys the back, nothing else.
  panelGrooveWidth: 0.25,    // slot the stick cutter leaves = tongue thickness
  minGrooveWall: 0.125,      // thinnest frame wall either side of the slot

  // 5-piece drawer fronts use narrower rails/stiles so short fronts still work
  drawerFrontStileWidth: 1.75,
  drawerFrontRailWidth: 1.75,

  // ---- drawers (undermount soft-close) ----------------------------------
  slideClearanceMm: 42,     // box width = interior width - 42mm, exactly
  slideLength: 21,          // nominal; box depth must equal this exactly
  drawerBoxHeightDeduction: 2,   // front height - this = box height
  drawerBoxMinHeight: 3,
  // ---- flat-panel top drawers -------------------------------------------
  // Decided 2026-12-28. The TOP drawer of every stack gets a FLAT PANEL front
  // — one rectangle of 3/4" ply, four banded edges, no stiles, no rails, no
  // groove — and every deeper drawer keeps the five-piece shaker front. On
  // this kitchen the rule splits 5 flat against 8 shaker, and position and
  // height agree on every one of them: the tops are 6" to 6 9/16", the deeper
  // ones 10 9/16" and 12 1/2".
  //
  // The rule is POSITION, not height, because that is how it was decided: the
  // top drawer of a stack, and a lone drawer over a pair of doors counts as
  // one. If a design ever puts a tall drawer at the top of a stack it will
  // come out flat, and that is the rule working, not failing.
  //
  // Two consequences worth holding onto. A slab is solid 3/4" ply everywhere,
  // so the drawer-front fixing rule — screws into the 3/4" band at the top and
  // bottom rails, never the panel field — applies to the EIGHT shaker fronts
  // only; on a flat front a screw can land anywhere. And a slab has no frame
  // members, so it takes no hard maple at all: the whole drawer-front share of
  // the 2 3/4" strip disappears from the lumber order.
  flatPanelTopDrawer: true,
  // What a flat front is MADE of, which is a separate decision from whether
  // to have one.
  //   'hardwood' — one board of hard maple, no glue-up. These fronts are only
  //                6" to 6 9/16" tall, so each one comes off a single wide
  //                board: rip to height, crosscut to length, done. Solid
  //                edges on the front you pull every day, and no banding.
  //   'ply'      — 3/4" maple ply, all four edges banded. Dead stable, comes
  //                off a sheet already on the order, and puts iron-on banding
  //                on four show edges of a handled front.
  // The shelf nosing settled the same argument the other way round on
  // 2026-12-23: banding was dropped from the one shelf edge you reach past
  // daily because it is the edge most likely to chip. A drawer front is
  // handled harder than a shelf edge.
  flatPanelStock: 'hardwood',
  // Widest board on the list, actual: a 1x10 dresses to 9 1/4". A solid flat
  // front wider than this across the grain stops being one board and becomes
  // a glue-up, which is a different job and a different tool list.
  widestBoard: 9.25,

  // ---- drawer box corners: locking rabbet --------------------------------
  // Specified 2026-12-28. The four corners of every drawer box are a LOCKING
  // RABBET in its rabbet-and-dado form, which is the one this shop already has
  // the setups for: a dado across the inner face of each side near its end,
  // and the front or back rabbeted at that end down to a tongue that drops
  // into it. Nothing about it is new work — it is the carcass's 1/4" cutter
  // height and the bottom panel's "rabbet until the tongue drops in" idiom,
  // pointed at a 1/2" part.
  //
  // The junction, front corner, looking down on it:
  //
  //        |<-- lip -->|
  //    ____ ______________________________  side, 1/2" ply
  //        |          |##|
  //        |  rabbet  |##|  <- tongue, drawerJointTongue thick,
  //    ____|__________|##|     drawerJointDepth into the side
  //        :             |
  //        :  drawer front, 1/2" ply, edge on
  //
  //   - The side runs the FULL box depth and its end is the box's front face.
  //   - The dado is drawerJointTongue wide and drawerJointDepth deep, its far
  //     shoulder one sheet thickness back from the side's end. The near
  //     shoulder is the LIP: caliper the sheet and set the fence off that, not
  //     off 1/2", or the front finishes proud or shy of the side's end.
  //   - The front is rabbeted at each end on its OUTER (show) face, leaving a
  //     tongue at the inner face. Wrong face and the box assembles inside out
  //     with the lip pointing into the drawer.
  //   - Pull the front and the tongue bears on the lip. That bearing is the
  //     whole point of the joint and it is why the drawer front's screws and
  //     the pull's bolts are no longer hanging off a glue line in end grain.
  //
  // Both ends of both parts get it: four identical ends, one dado setting and
  // one rabbet setting for all 13 boxes.
  //
  // What it costs in parts: the front and back each grow by one tongue at each
  // end, so their length is (box width - two sides) + 2 x drawerJointDepth.
  // Side length, box height, and the bottom are all unchanged, and box depth
  // still equals the nominal slide length exactly.
  //
  // The bottom groove crosses both tongues, which is expected: the groove is
  // 1/4" deep and the tongue is 1/4" thick, so at each end the tongue is
  // interrupted over the groove's width and leaves a short ear below it.
  // Normal for a grooved drawer, and glued in the dado the ear does not care.
  // Do not lever on it dry-fitting.
  drawerJointTongue: 0.25,  // tongue thickness = dado width, set by the cutter
  drawerJointDepth: 0.25,   // how far the tongue reaches into the side
  drawerMountMethod: 'cleats',   // 'cleats' = ply mounting cleats per side for stacked drawers
  drawerMountCleatWidth: 2.5,
  drawerFrontMinHeight: 4.5,
  // Side by side, a front this narrow stops being a drawer you want: one pull
  // in the middle of a front taller than it is wide, in a bay too narrow to
  // lay anything flat in.
  drawerFrontMinWidth: 9,
  drawerFrontTopMin: 5.5,   // top drawer in a stack: keep at least this
  drawerWeights: {          // relative front heights, top -> bottom ("lower drawers are deeper")
    1: [1],
    2: [1, 1.35],
    3: [1, 1.6, 1.9],
    4: [1, 1.35, 1.6, 1.8],
    5: [1, 1.2, 1.4, 1.6, 1.8],
  },

  // ---- blind corner cabinets --------------------------------------------
  // At an inside corner one run passes behind the other. The hidden width is
  // "blind"; the usable opening is the cabinet width less the blind width and
  // a filler that lets the door clear the adjoining run's cabinets.
  blindCornerWidth: 24,     // = the depth of the adjoining base run
  blindCornerFiller: 3,     // door swing clearance against the adjoining run
  blindCornerMinOpening: 12,

  // ---- filler strips -----------------------------------------------------
  // The slivers left between a run and an appliance slot, cut from the same
  // stock as the fronts. Anything wider than this is a missing cabinet, not a
  // filler, and is reported as one.
  maxFillerWidth: 4,

  // ---- diagonal corner (lazy susan) cabinets -----------------------------
  // A diagonal corner base occupies the same run length on both walls and
  // presents one door across the diagonal. Below about 33" a susan stops
  // being worth the loss of the two cabinets it replaces.
  cornerMinWidth: 33,
  cornerSusanClearance: 7,   // leg length - this ~= the largest susan tray that fits
  cornerStretcherWidth: 4,

  // ---- support / install ------------------------------------------------
  ledgerStock: '2x4',
  ledgerHeightAboveFloor: 4.5,  // top of ledger = underside of cabinet box
  levelersPerCabinetFront: 2,   // rear is carried by the ledger
  // propFromBelow decides HOW a wide bottom gets help. A box standing on the
  // floor can have a foot put under the middle of it; a box hanging on a wall
  // cannot, so it gets a doubler laminated on instead. Same problem, two
  // answers, and a box should never get both.
  //
  // A base bottom wider than this gets ONE more leveler under the middle of
  // it. One, not two: at 33" a single mid-span foot cuts the free span to
  // 16 1/2" and the deflection by a factor of 16, and a second foot at the
  // third points adds nothing you could measure. Catches B6, B7 and B8; the
  // next bottom down is B4 at 24 3/4" and does not need it.
  //
  // The bottom's underside is now LEVEL with the sides' bottom edges (see
  // flushBottom), so a centre foot sits in the same plane as the corner ones
  // and needs no extra reach — that 3/8" complication is gone with the rabbet.
  // Still set it LAST, after the box is level and bearing on its corners, and
  // wind up only until it just touches. Wound hard it crowns the bottom and
  // lifts the box off its corner bearing and the ledger, which is worse than
  // leaving it out.
  centreLevelerMinSpan: 30,

  // ---- wall cabinet bottoms ----------------------------------------------
  // bottomRise exists for BASE boxes: it leaves a shoulder of side under the
  // dado's lower cheek so the bottom bears on the sides, and it makes the
  // side's bottom edge the surface that lands on the levelers and the ledger.
  // A wall box has neither, and applying the rise to one leaves 3/8" of each
  // side and of the back hanging below the bottom panel with nothing under
  // them — two little feet in the air, open to the room.
  //
  // The fix keeps the shoulder AND loses the feet: rabbet the bottom panel's
  // underside at each end so only a tongue enters the dado. The tongue is
  // thickness - bottomRise; everything below it stops at the side's inner face
  // and finishes flush with the side's bottom edge. The panel's own rabbet
  // shoulder is what bears on the cheek, so nothing is given up.
  //
  // The dado width is therefore the TONGUE, not the sheet: 3/8" on a plain
  // 3/4" bottom, 5/8" where a doubler takes the panel to 1". That is the one
  // housing on the job you do not caliper — cut the dado to the nominal number
  // and take the rabbet down until the tongue drops in.
  //
  // Consequence that drove the doubler: a 3/8" tongue is far too limber to
  // carry an end moment, so the panel hinges at the dado and behaves as PINNED
  // rather than partly fixed. Design wall bottoms to the pinned number.
  wallBottomRabbet: true,

  // A wall bottom spanning more than this gets a second 1/4" layer laminated
  // to its TOP face, full size, machined as one board afterwards. On WC2
  // (37 3/4") it takes a pinned bottom from 0.161" to 0.068" after creep —
  // better than the old best case while assuming the worst end condition.
  // On top, so the underside plane never moves and nothing shows from the
  // room; the thicker front edge is behind the door in full overlay.
  bottomDoublerMinSpan: 30,
  bottomDoublerThickness: 0.25,

  // ---- shelf stiffener --------------------------------------------------
  // A solid maple nosing on the FRONT edge of a long shelf, top flush with the
  // shelf and dropping below it. All of the gain is in the drop: a stiffener
  // level with the panel adds nothing, because stiffness depends on how far
  // material sits from the middle of the panel's thickness. Measured on the
  // 32 1/16" shelves:
  //
  //   3/4 x 3/4 flush, no drop                 +2%    pointless
  //   3/4 x 1     drops 1/4"                  +17%
  //   3/4 x 1-1/4 drops 1/2"                  +49%
  //   3/4 x 1-1/2 drops 3/4"                 +103%   <- this
  //
  // It beats every embedded metal bar considered (a 1/4 x 1 steel bar let into
  // the underside came to +55%) for about $17 of rough maple, with no routing,
  // no epoxy and no rust. It also replaces iron-on banding on the edge you
  // reach past every day, which is the edge most likely to get chipped.
  //
  // The drop costs clear opening at the front: WC5/WC6 run 9.47" per
  // compartment, so 3/4" takes them to 8.72". That only works because the wall
  // boxes are 42" — at the old 30" default it would have been 5.72" and a pint
  // glass would not have fitted. Re-check this if a box height ever changes.
  //
  // The shelf ply is cut narrower by the nosing thickness so the finished
  // depth is unchanged.
  shelfStiffenerMinSpan: 30,
  shelfNosing: {
    thickness: 0.75,
    height: 1.5,          // 3/4" of it hangs below the shelf
    lumber: 'maple-4-4',
  },
  hingesPerDoorUnder40: 2,
  hingesPerDoorOver40: 3,

  // ---- finish -----------------------------------------------------------
  tungOilCoats: 5,
  tungOilCoverageFirstCoat: 40,     // sq ft per quart of MIXED product — the
                                    // flood coat soaks in and uses the most
  tungOilCoverageSubsequent: 100,   // sq ft per quart, thin wipe-on coats
  tungOilBothFacesCoats: 1,         // only the flood coat reaches the underside
  tungOilCureDaysBetweenCoats: 3,
  tungOilFullCureDays: 30,
  tungOilThinnerRatio: 1,           // 1:1 pure tung oil : citrus solvent for early coats

  // ---- estimating ------------------------------------------------------
  hardwoodWasteFactor: 0.35,   // rough lumber -> finished S4S parts.
                               // A surfaced material overrides this with its
                               // own wasteFactor — see MATERIALS.lumber.
  sheetWasteFactor: 0.12,      // on top of computed nesting
  contingency: 0.1,
  backsplashWasteFactor: 0.1,
  salesTaxRate: 0.0,
};

// Unit prices. Edit data/materials.json after the first wizard run rather than
// editing this file, so your prices survive a git pull.
export const MATERIALS = {
  // Maple throughout. Birch is gone on purpose: the only places it was used
  // were the backs, the drawer bottoms, and — the problem — the shaker panel
  // in the middle of every visible door, inside a hard maple frame. That is
  // fine under paint and wrong under anything else.
  sheet: {
    // `ask` is what to settle on the phone. Nominal plywood thicknesses are
    // marketing, not dimensions, and the numbers in this plan depend on the
    // real ones.
    'ply-0.75-maple': {
      label: '3/4" maple plywood, B-2 (boxes, end panels, all-plywood doors)', price: 113.95, unit: 'sheet',
      supplier: 'sheet goods', quoted: '2026-12-23', grade: 'B-2',
      // One sheet product for every 3/4" job on the carcass side. It used to be
      // two: a PREFINISHED sheet for the boxes and an unfinished one for the
      // end panels, which had to be a different material only because the
      // prefinished faces take neither paint nor stain. There is no
      // prefinished ply on this job, so the distinction is gone and both pools
      // nest together.
      //
      // The consequence worth keeping: every housing on this carcass is now
      // raw ply against raw ply, so the GLUE IS LIVE. The plan used to write
      // glue off everywhere and lean on the housings being mechanical. They
      // still are. The glue is now doing real work on top of that.
      ask: [
        ['Actual thickness', 'Most "3/4" ply is 23/32" (0.719"). Every box interior is box width less two sheets, and the drawer box widths come off that interior — a 1/32" surprise moves 13 drawer boxes. It also sets every dado width on the job: a dado cut to 3/4" when the sheet is 23/32" gives you 1/32" of slop in the one joint that is supposed to be carrying the box. Get the figure and say so; it is a one-line change here.'],
        ['Core', 'Veneer or combi core, not MDF core. MDF is heavy, and the end panels are glued and bradded to it.'],
        ['B-2, and which way each face points', 'B face, 2 back. Two parts come off this sheet and they want OPPOSITE orientations, which is the easiest mistake on the job to make and the hardest to undo. On a BOX SIDE the B face goes INWARD: the interior is left unfinished, so that face is the finished surface and it is the one you look at every time a door opens. On an END PANEL the B face goes OUTWARD: that is the show face. Mark every sheet before it is broken down.'],
        ['B face is fine here — settled 2026-12-23', 'B allows small repaired knots and patches and promises no grain or colour match, which would have been the first thing you saw on a stained end panel. The project is confirmed PAINTED, so none of it shows and there is no case for paying up to A-1 on this sheet. Fill and sand the patches with everything else.'],
        ['Confirm this is the unfinished sheet', 'Quoted 2026-12-23 at $113.95. The $95 it replaced was a prefinished price, and prefinished normally costs MORE than raw — so if $113.95 came off a prefinished shelf, the raw sheet is cheaper and this is high.'],
        ['Sheet size', '4x8. The cutting diagrams nest to 96 x 48 with a 1/4" trim allowance.'],
      ],
    },
    'ply-0.5-maple': {
      label: '1/2" maple plywood, A-1 (backs, drawer boxes, drawer bottoms, flat-back door panels)', price: 119.95, unit: 'sheet',
      supplier: 'sheet goods', critical: true, quoted: '2026-12-23', grade: 'A-1',
      ask: [
        ['Dearer than the 3/4", and the reason is grade — answered 2026-12-23', 'This supplier only stocks 1/2" in A-1, where the 3/4" can be had in B-2. That is the whole of the $119.95 vs $113.95 inversion, and it is not a mis-quote. It does mean you are buying a premium face for parts that mostly face a wall: the backs are the bulk of the 1/2" and nobody will ever see one. The drawer box sides and the flat-back door panels are the parts that earn it, and they earn it well — a drawer interior is the most-looked-at plywood in a kitchen. If another supplier sells 1/2" in B-2, the backs alone are worth the second phone call.'],
        ['Actual thickness — the one that matters', 'The flat-back door works because 1/4" of groove wall plus a 1/2" panel is 3/4" exactly, the frame thickness. At 15/32" the panel finishes 1/32" shy of the back and it is not a flat back any more. Ask for a caliper reading; if it is under, the rabbet gets cut to the sheet you actually have.'],
        ['Core and voids', 'Voids show at the rabbet shoulder on a door panel and in the groove on a drawer bottom.'],
      ],
    },
    'ply-0.25-maple': {
      label: '1/4" maple plywood (door and drawer-front panels)', price: 48.95, unit: 'sheet',
      supplier: 'sheet goods', critical: true, quoted: '2026-12-23',
      ask: [
        ['Price', 'Quoted 2026-12-23 at $48.95, replacing an invented $32. This was the last made-up sheet price in the plan.'],
        ['Actual thickness', 'Imported 1/4" ply is often 5.2mm (0.205"). This is the tongue in a 1/4" groove — 5.2mm rattles and telegraphs through paint. Ask for domestic 1/4" nominal, or know you are shimming.'],
        ['Face species matches the frames', 'Hard maple face, not maple-look. It sits inside a hard maple frame under a clear or stained finish.'],
      ],
    },
  },
  lumber: {
    'maple-4-4': {
      label: 'Hard maple, 4/4 rough (door frames)', price: 7.5, unit: 'bf',
      surfacedAlternative: 'maple-s4s-4-4', supplier: 'hardwood',
      ask: [
        ['Price per bf, and grade', 'FAS or Select. Rough stock is where grade actually costs you, and this plan already carries 35% waste.'],
        ['Will you surface it, and what is the minimum', 'S2S to 3/4" plus a straight-line rip, typically +$0.40-0.75/bf. Most yards set a 20-50 bf milling minimum — the kitchen order clears it, so this is genuinely on offer here even though it was not for the prototype.'],
        ['Say 3/4" out loud', '4/4 S2S comes off at 13/16" by default. 13/16" frames cost 1/16" of counter overhang and there is no wider slab to buy it back from.'],
      ],
    },
    // Surfaced four sides, arriving flat, straight and already at 3/4". Still
    // billed as 4/4 — a board foot is measured at the nominal thickness, so
    // you pay for the inch you did not get and the milling is the difference.
    // What it buys: no jointer, no planer, and a waste factor of 15% instead
    // of 35%, because there is nothing left to lose but the saw kerf and the
    // trim.
    //
    // QUOTED 2026-12-14: 1x4 S4S at $3.40 per linear foot. A linear foot of
    // 1x4 is (1 x 4 x 12) / 144 = 1/3 board foot at the nominal size, so that
    // is $10.20/bf — 36% over rough, inside the usual 30-60% S4S spread.
    //
    // boardStock is how it is actually SOLD, and the two are not the same
    // question.
    //
    // Price per linear foot does NOT scale with width. Quoted 2026-12-14:
    // 1x4 at $3.40/lf is $0.85 per nominal inch, 1x10 at $12.25/lf is $1.225
    // — a 44% premium, because wide clear stock is scarcer. The 1x6 and 1x8
    // below are still interpolated between those two quotes and are the
    // numbers to confirm before ordering; the 1x8 in particular is what the
    // current plan rests on.
    'maple-s4s-4-4': {
      label: 'Hard maple, 4/4 S4S, surfaced to 3/4" (door frames)',
      price: 10.2, unit: 'bf', surfaced: true, wasteFactor: 0.15, quoted: '2026-12-14',
      supplier: 'hardwood',
      ask: [
        ['Price per linear foot for 1x6 and 1x8', 'You have 1x4 at $3.40 and 1x10 at $12.25. Price per foot does not scale with width, and the plan rests on an interpolated $6.80/lf for the 1x8.'],
        ['Actual thickness', 'S4S should arrive at a dead 3/4". The cope-and-stick pair is shimmed for one stock thickness; a board at 11/16" ruins every shoulder on the piece.'],
        ['Will you cut to length', 'The order is one 8-ft board plus a 3-ft offcut. Some yards sell by the foot off the rack, some only full boards.'],
      ],
      boardStock: [
        { nominal: '1x4', nominalWidth: 4, actualWidth: 3.5, lengthsIn: [96], pricePerLf: 3.4, quoted: '2026-12-14' },
        { nominal: '1x6', nominalWidth: 6, actualWidth: 5.5, lengthsIn: [96], pricePerLf: 5.1 },
        // The working choice, so it is costed at every length the rack holds.
        { nominal: '1x8', nominalWidth: 8, actualWidth: 7.25, lengthsIn: [72, 84, 96, 120, 144], pricePerLf: 6.8 },
        { nominal: '1x10', nominalWidth: 10, actualWidth: 9.25, lengthsIn: [96], pricePerLf: 12.25, quoted: '2026-12-14' },
      ],
    },
    'poplar-4-4': {
      label: 'Poplar, 4/4 rough (paint-grade frames)', price: 3.75, unit: 'bf',
      supplier: 'hardwood', contingent: 'only if the fronts end up painted',
      ask: [['Price per bf', 'Half the price of maple and invisible under paint. Worth a number before the paint-or-stain decision, not after.']],
    },
    'maple-5-4': {
      label: 'Hard maple, 5/4 rough (solid glued-up door panels)', price: 9, unit: 'bf',
      supplier: 'hardwood', contingent: 'only if the all-solid door option wins',
      ask: [['Price per bf, and the widest boards you carry', 'Wide stock means fewer glue joints per panel. Only needed if the solid-panel door wins, which is what the prototype is for.']],
    },
    '2x4': {
      label: '2x4 SPF (wall ledger, leveler blocking, prototype facade)', price: 1.15, unit: 'lf',
      supplier: 'softwood',
      // Actual 1 1/2" x 3 1/2", and sold in these lengths off the rack. The
      // facade is cut out of whichever one packs its parts cheapest, which is
      // not the one you would guess.
      stockLengthsIn: [96, 120, 144, 192],
      ask: [['Straight stock', 'This is the ledger the whole run of base cabinets hangs on. Sight down every stick — a crowned 2x4 puts a hump in the countertop.']],
    },
  },
  // Butcher block is bought as slabs, not by the foot, and the longest one a
  // yard carries decides how many seams the counter has. Worth asking before
  // the layout is treated as settled.
  counterAsk: [
    ['Longest slab you carry', 'The sink wall is 167" and the plan assumes 144" is the maximum, which forces one seam. A longer slab removes it.'],
    ['Edge grain or end grain', 'Edge grain. End grain is a butcher block for chopping on, moves far more, and is wrong under a drop-in sink.'],
    ['Finished or raw', 'Raw. The whole counter gets five coats of tung oil and a factory finish has to come off first.'],
    ['Actual thickness and flatness', 'The 36" counter height is 4 1/2" kick + 30" box + 1 1/2" block. A slab at 1 3/8" is a different kitchen height.'],
    ['Will they hold a slab', 'The prototype top can come out of a counter offcut, but only once the counter slabs are cut — which is months after the prototype gets built.'],
  ],
  counter: {
    'maple-bb-1.5-25x72': { label: 'Maple butcher block 1-1/2" x 25" x 72"', price: 320, unit: 'each', length: 72, width: 25 },
    'maple-bb-1.5-25x98': { label: 'Maple butcher block 1-1/2" x 25" x 98"', price: 440, unit: 'each', length: 98, width: 25 },
    'maple-bb-1.5-25x144': { label: 'Maple butcher block 1-1/2" x 25" x 144"', price: 640, unit: 'each', length: 144, width: 25 },
    'maple-bb-1.5-30x98': { label: 'Maple butcher block 1-1/2" x 30" x 98"', price: 520, unit: 'each', length: 98, width: 30 },
    'maple-bb-1.5-30x144': { label: 'Maple butcher block 1-1/2" x 30" x 144"', price: 760, unit: 'each', length: 144, width: 30 },
    'maple-bb-1.5-39x98': { label: 'Maple butcher block 1-1/2" x 39" x 98" (island / wide runs)', price: 690, unit: 'each', length: 98, width: 39 },
  },
  finish: {
    'tung-oil-pure-qt': { label: 'Pure tung oil, quart', price: 34, unit: 'qt' },
    'citrus-solvent-qt': { label: 'Citrus solvent (thinner), quart', price: 22, unit: 'qt' },
    'primer-gal': { label: 'Cabinet primer, gallon', price: 48, unit: 'gal' },
    'paint-gal': { label: 'Cabinet enamel, gallon', price: 72, unit: 'gal' },
  },
  hardware: {
    'slide-undermount-21': { label: 'Undermount soft-close slide, 21", pair', price: 26, unit: 'pair' },
    'hinge-euro-softclose': { label: 'Euro concealed soft-close hinge', price: 4.25, unit: 'each' },
    'pull-4in': { label: 'Cabinet pull', price: 6.5, unit: 'each' },
    'knob': { label: 'Cabinet knob', price: 5, unit: 'each' },
    'leveler': { label: 'Adjustable cabinet leg leveler', price: 2.8, unit: 'each' },
    'shelf-pin': { label: 'Shelf pin', price: 0.25, unit: 'each' },
    'drawer-lock-device': { label: 'Undermount locking device, pair', price: 3.5, unit: 'pair' },
    'lazy-susan-28': { label: 'Lazy susan, 28" two-tray kit', price: 135, unit: 'set' },
    'lazy-susan-32': { label: 'Lazy susan, 32" two-tray kit', price: 165, unit: 'set' },
  },
  consumables: {
    'edgeband-lf': { label: 'Iron-on edge banding', price: 0.35, unit: 'lf' },
    'glue-gal': { label: 'Wood glue, gallon', price: 28, unit: 'gal' },
    // Four screws for the whole carcass, each one sized so it cannot break
    // through the far face of what it lands in. Every price here is invented —
    // `placeholder` is what says so.
    'screws-carcass': {
      label: '#8 x 1-5/8" flat-head coarse, box of 100 (carcass butt joints)',
      price: 11, unit: 'box', placeholder: true,
      ask: [['Coarse thread, and a flat head that will sit flush or below',
        'Every one of these goes into the EDGE of 3/4" plywood, which is core, not face. Coarse thread holds in core; fine thread polishes a hole in it. And the head has to finish flush or proud-free, because an applied end panel is glued over the top of it.']],
    },
    'screws-panel': {
      label: '#8 x 1-1/4" flat-head coarse, box of 100 (end panels, ganging, cleats)',
      price: 10, unit: 'box', placeholder: true,
      ask: [['1-1/4" exactly, not 1-1/2"',
        'This one is driven from inside the box through a 3/4" side into a 3/4" panel behind it. 1-1/4" leaves 1/2" of bite and 1/4" of panel; 1-1/2" comes out the show face of a finished end.']],
    },
    'brads-18ga': {
      label: '18-gauge brads, 1", box of 1000 (backs)',
      price: 12, unit: 'box', placeholder: true,
      ask: [['A brad here is a clamp, not a fastener',
        'The rabbet locates the back and stops it racking, and the glue is what holds it. These only have to keep the perimeter tight while that glue cures, which is why they go at 4" rather than a screw line\'s 6" and why 18-gauge is enough. They are also the only thing that WORKS on the two side edges: there is a 1/4" rabbet shoulder behind the back there and nothing else, which no screw can pilot into but a 0.047" brad finds without trying. 1" long — through 1/2" of back leaves 1/2" of bite, and the shortest thing it ever enters is 1/4" of shoulder.']],
    },
    'screws-mount': {
      label: '#10 x 2-1/2" washer-head, box of 50 (BASE box to studs)',
      price: 13, unit: 'box', placeholder: true,
      ask: [['Washer head, not countersunk',
        'A countersunk head pulls itself into 1/2" plywood and keeps going. A washer head stops on the surface, and the surface here is a 1/2" back with a stud behind it and nothing in between — which is only true because the rabbet brought the back out flush with the sides.'],
        ['2-1/2" is right HERE and nowhere else',
          'A base box screw goes through the back alone: 1/2" of ply plus 1/2" of rock, so 2-1/2" leaves 1-1/2" of bite. Drive it below the rear rail, not through it — there is no void anywhere behind a flush back, so you are free to put the screw wherever the stud is, and going through the rail would cost you 3/4" of bite for nothing. A base box rests on the ledger; this screw only stops it tipping forward.']],
    },
    'screws-mount-long': {
      label: '#10 x 3" washer-head, box of 50 (WALL box to studs)',
      price: 15, unit: 'box', placeholder: true,
      ask: [['3", not 2-1/2", and this is the one screw not to economise on',
        'A wall box screw is driven from inside and passes through 1/2" of back, then 3/4" of rail, then 1/2" of rock before it reaches framing — 1-3/4" gone. A 2-1/2" screw leaves 3/4" of bite; a 3" leaves 1-1/4". Every other screw in this kitchen is holding wood to wood on something that is already standing up. These eleven boxes are hanging off the wall with their whole contents, and 3/4" is under what is normally asked for.'],
        ['Why it cannot be shortened by moving the screw',
          'There is nowhere else to put it. The rails are the only parts behind the back, the back covers them from inside, and anywhere off a rail has a 3/4" void. That is the cost of the inset back, and the 3" screw is what pays it.']],
    },
    'sandpaper-lot': { label: 'Abrasives, assorted', price: 60, unit: 'lot' },
    'caulk-tube': { label: 'Paintable caulk', price: 6, unit: 'each' },
  },
  // Framing, rock and the screws that go with them — the prototype's wall
  // facade and nothing else. Not cabinet material: none of it is nested,
  // ripped to width or finished, and none of it ends up in the kitchen except
  // the 2x4 offcut, which the real ledger eats. Every price here is invented,
  // which is what `placeholder` says; they are flagged on the Sourcing tab
  // rather than the Issues tab because no cut list depends on them.
  construction: {
    'drywall-0.5-4x8': {
      label: '1/2" drywall, 4 x 8 sheet', price: 16, unit: 'sheet', placeholder: true,
      supplier: 'softwood',
      ask: [
        ['1/2", not 5/8" and not 1/4"', 'The facade is standing in for the kitchen wall and the kitchen wall is 1/2". Both the ledger screw length and where the back of the box lands come off this thickness.'],
      ],
    },
    'screws-framing-box': {
      label: '3" construction screws, 1 lb box', price: 12, unit: 'box', placeholder: true,
      supplier: 'softwood',
    },
    'screws-ledger-4in': {
      label: '4" structural screws, box of 50', price: 18, unit: 'box', placeholder: true,
      supplier: 'softwood',
      ask: [['Length, not gauge', "1/2\" of rock plus 1 1/2\" of ledger is 2\" gone before the screw reaches the stud. A 3\" screw leaves 1\" of bite in the stud; a 4\" leaves 2\". This is the kitchen's ledger too, and it carries nineteen boxes."]],
    },
    'screws-drywall-box': {
      label: '1-1/4" coarse drywall screws, 1 lb box', price: 9, unit: 'box', placeholder: true,
      supplier: 'softwood',
    },
  },
  backsplash: {
    tilePricePerSqFt: 12,
    laborPricePerSqFt: 18,
    setMaterialsPerSqFt: 3,
    trimPricePerLf: 9,
    minimumJobCharge: 400,
    budgetCap: 1500,
  },
};

// The three door constructions still being compared. Cost and cut lists are
// computed for all three so the decision tracker can show real deltas.
export const DOOR_OPTIONS = {
  'hw-frame-ply-panel': {
    label: 'Hardwood frame + 1/4" plywood panel',
    frameMaterial: 'maple-4-4',
    panelKind: 'sheet',
    panelSheet: 'ply-0.25-maple',
    panelThickness: 0.25,
    panelGapKey: 'panelGap',
    pros: [
      'Panel is dimensionally stable — no unpainted shrink line at the groove',
      'Cheapest panel material of the three',
      'Takes paint or stain equally well',
      'Standard cope-and-stick router bit set, well-documented process',
    ],
    cons: [
      'Needs a cope-and-stick bit set and a router table',
      'Plywood panel face must match frame species if you clear-coat',
      'Panel edges are hidden but ply voids can telegraph on cheap sheets',
    ],
  },
  'all-solid-hardwood': {
    label: 'All solid hardwood frame + glued-up panel',
    frameMaterial: 'maple-4-4',
    panelKind: 'lumber',
    panelLumber: 'maple-5-4',
    panelThickness: 0.625,
    panelGapKey: 'panelGapSolid',
    pros: [
      'Best choice for a stained or clear finish — grain runs through',
      'Most traditional and most repairable',
      'No sheet-good edges to hide anywhere on the door',
    ],
    cons: [
      'Panel must float; seasonal movement can crack paint at the frame joint',
      'Requires panel glue-ups: jointing, clamping, flattening, lots of time',
      'Most expensive and the most machining work',
      'Needs space balls or equivalent to keep the panel centred',
    ],
  },
  'all-plywood': {
    label: 'All 3/4" plywood, edge-banded',
    frameMaterial: null,
    panelKind: 'integral',
    panelThickness: 0.75,
    panelGapKey: 'panelGap',
    pros: [
      'No cope-and-stick bit set, no router table needed',
      'Dimensionally dead stable — nothing moves seasonally',
      'Cheapest and fastest of the three',
      'Same material as the boxes, one purchase',
    ],
    cons: [
      'Exposed plywood edges on every rail and stile must be banded or capped',
      'Plywood voids show at edges on anything but good sheets',
      'Applied-frame seams need caulk and fill; shows under stain',
      'Least repairable if a door gets damaged',
    ],
  },
};

// Panel stock a single front can be built in, so two doors on the same cabinet
// can be built differently and compared side by side. Only meaningful on a
// hardwood-frame option with a sheet panel — an all-plywood door has no
// separate panel, and a solid glued-up panel is the option, not a variant.
export const PANEL_VARIANTS = {
  'ply-0.5': {
    label: '1/2" plywood panel, back-rabbeted',
    short: '1/2" panel',
    thickness: 0.5,
    sheet: 'ply-0.5-maple',
    note: 'Rabbet the BACK face all round to a 1/4" tongue and the panel finishes dead '
      + 'flush with the back of the frame. Same cope-and-stick setup as everything else, '
      + 'one extra pass per edge on a flat panel. Already on the shopping list — this is '
      + 'the sheet the backs and drawer boxes come out of.',
  },
  'ply-0.25': {
    label: '1/4" plywood panel',
    short: '1/4" panel',
    thickness: 0.25,
    sheet: 'ply-0.25-maple',
    note: 'Drops straight into the groove, no rabbet. Recessed 1/4" from the back as well '
      + 'as the front, so the back of the door is a shallow tray. Nothing is wrong with it '
      + '— it is what most shaker doors are — it just is not a flat back.',
  },
};

// The prototype: a fixed, freestanding test piece, built before the kitchen is
// cut. Not one of the kitchen cabinets — a 30" base with a pair of doors under
// one full-width drawer, carrying its own 32" x 24" butcher block top. It
// covers the carcass, both five-piece recipes, the undermount drawer maths on
// a 26 13/16" box against the kitchen's widest at 31 1/4", and a practice run
// at the tung oil finish, in one object you can stand in the shop.
//
// It carries ONE comparison now, on the doors: panel thickness only, flat back
// against hollow back, judged edge to edge in the same opening — which is the
// only arrangement in which two things can honestly be compared by eye.
//
// There used to be a second comparison on the drawer fronts, 2 1/4" rails
// against 1 3/4", run as one fitted front plus one LOOSE front held up beside
// it. It is gone as of 2026-12-28, and not because it was answered: the top
// drawer of every stack is a FLAT PANEL now, and a slab has no rails to
// compare. Dropping it takes the loose front off the piece and the whole
// drawer-front share of the hard maple with it.
//
// What goes with it, stated plainly because the piece no longer covers it:
// the kitchen still builds EIGHT five-piece shaker fronts on its deeper
// drawers, and nothing on this prototype rehearses one. Their rail-band
// fixing — screws into the 3/4" band at the top and bottom rails, never the
// panel field — is the part that gets practised for the first time on a real
// cabinet. Accepted knowingly on 2026-12-28.
export const PROTOTYPE = {
  cabinet: {
    id: 'PROTO',
    label: 'Prototype cabinet',
    type: 'base',
    width: 30,
    shelves: 0,
    exposedEnds: true,        // freestanding, so both ends are finished ends
    // Vestigial. Housing the stretchers started as a trial on this box only,
    // to get its two show faces down to zero fasteners. It is now the scheme
    // on every base box in the kitchen — a notch in the top edge, which turned
    // out to be easier than the stopped dado it replaced — so the flag reads
    // nothing. Left here only so an old data/kitchen.json does not look wrong.
    stretchersHoused: true,
    front: {
      kind: 'drawer-over-doors',
      // ONE full-width drawer, 6" tall.
      //
      // It was a side-by-side pair until 2026-12-23, so that the two frame
      // recipes below could be judged edge to edge. That cost a centre
      // partition down the box to carry the inner slides, and it cut the
      // drawer boxes to 12 3/16" each — so the piece rehearsed the 42 mm
      // formula twice and the kitchen's WIDE box not at all.
      //
      // The comparison survives without any of that: the second recipe is
      // built as a loose front (spareDrawerFronts below) and held up beside
      // the fitted one. You only ever needed to look at two faces, not to
      // open two drawers. What it buys is a 26 13/16" drawer box against the
      // kitchen's widest at 31 1/4", a door pair that closes on its own
      // centre reveal the way every kitchen pair does, and a carcass with no
      // fastener in it at all — the partition's four screws were the last.
      drawers: [{ height: 6, across: 1 }],
      // No drawerFrames and no spareDrawerFronts any more. This is the TOP
      // drawer of its cabinet — the only drawer on it — so under
      // flatPanelTopDrawer its front is a slab: one 29 7/8" x 6" rectangle of
      // 3/4" ply, four banded edges, no frame to give a rail width to.
      doorCount: 2,
      // Deliberately NOT the same door: one 1/2"-panel door beside one
      // 1/4"-panel door in the same opening. Both coped and sticked off one
      // cutter setting, so the faces come out identical — the 1/2" panel is
      // back-rabbeted and finishes flush, the 1/4" one leaves the usual hollow.
      // Flat back against conventional back, side by side, nothing else moving.
      //
      // No doorBack:'flat' here on purpose. That flag means "every door on
      // this cabinet must finish flush", and it would be a lie about the
      // right-hand one — which is the whole reason it is in the pair.
      doorPanels: ['ply-0.5', 'ply-0.25'],
      // No drawerPanels either. The flat-back-versus-hollow question was only
      // ever a question about a FRAMED front — the box front bearing on
      // something solid, the pull bolting through something solid. A slab is
      // solid 3/4" ply across its whole back, so it answers both by existing,
      // and it answers them better than the 1/2" flat-backed panel did.
    },
    notes: 'Freestanding test piece. Both ends show, and nothing behind it carries the box. '
      + 'One full-width drawer over a pair of doors that close on their own centre reveal; no centre partition, and no fastener anywhere in the carcass. '
      + 'The two doors differ by panel thickness only, which means they differ at the back only. '
      + 'The drawer front is a flat panel, the same slab the kitchen\'s five top drawers get — no frame, no panel, no hardwood, and no comparison left to make on it.',
  },
  // Boards already in the shop, which the plan has to know about or it will
  // keep printing an order that ignores them. Declared 2026-12-28.
  //
  // These are real boards with real lengths, not a stock type: the planner
  // works out what they can carry between them and only prices what is left.
  // It also gets to model the cut the purchase planner cannot — crosscutting
  // a short wide part off one end and ripping the remainder narrow — which is
  // the difference between the 9-footer covering this piece and not.
  boardsOnHand: [
    { label: '9-ft 1x8 (on hand)', nominal: '1x8', lengthIn: 108, actualWidth: 7.25 },
    { label: '4-ft 1x4 (on hand)', nominal: '1x4', lengthIn: 48, actualWidth: 3.5 },
  ],
  // The prototype buys its frame stock surfaced, where the kitchen does not.
  // Not a different opinion about lumber — a different order size. At roughly
  // 3 bf it falls well under the 20-50 bf minimum most yards put on a milling
  // job, so "have them surface it" is not actually on offer for this piece,
  // and buying a planer to make one cabinet is not either. An 8-ft 1x8 S4S
  // board off the rack covers every frame part on it with no milling at all.
  frameMaterial: 'maple-s4s-4-4',
  // Two shots at every frame part, not one. This is the first cabinet and the
  // first time through the cope-and-stick setup; a plan with room for exactly
  // one mistake is a plan that sends you back to the yard mid-build. Buying
  // the margin as offcut ripped to the width that is actually thin, rather
  // than as a wider board, is what keeps it cheap.
  frameSpareParts: 2,
  // Butcher block top, in inches. 30" box + 1" either side = 32" long.
  top: { length: 32, width: 24 },
  // One prototype, one construction: a hardwood maple frame around a maple
  // plywood panel. No sample doors in the other two — that is what dropped the
  // whole sheet of door ply and the 5/4 board off the material list. The two
  // doors on the pair are the comparison now, and both come out of sheets the
  // plan already buys.
  sampleDoors: false,
  // A kitchen cabinet is carried at the rear by the wall ledger. Standing free,
  // the prototype needs levelers at the back as well as the front — and with
  // the facade below it does not, which is the point of the facade.
  extraRearLevelers: 2,
  // A freestanding stud wall to hang the prototype on.
  //
  // Without it the prototype stands on four levelers, which is the one thing
  // the kitchen never does: every base cabinet in the kitchen is carried at
  // the rear by a 2x4 ledger screwed through drywall into studs, and that
  // scheme otherwise gets tried for the first time on demo day with nineteen
  // boxes waiting on it.
  //
  // It carries almost nothing. The cabinet stands on its own front levelers
  // and only BEARS on the ledger, so what the facade has to be is a reference
  // surface — flat, plumb, studs where the screws go, 1/2" rock so the back of
  // the box lands where the depth budget says. See scripts/lib/facade.mjs.
  facade: {
    enabled: true,
    // One drywall width, so the face needs no rip and both edges land on a
    // stud. It also puts two studs behind a 30" cabinet, which is what makes
    // the ledger the kitchen's ledger rather than a shelf bracket.
    width: 48,
    // Floor to the underside of where the kitchen's wall cabinets start:
    // counterHeight + backsplashGap. Leaving it null derives that. Above the
    // block it is the whole backsplash field at full size.
    height: null,
    studSpacing: 16,            // o.c., the kitchen's own
    stock: '2x4',
    stockThickness: 1.5,        // actual, not nominal
    stockWidth: 3.5,
    stockLengthsIn: [96, 120, 144, 192],
    // One squaring cut at one end of each stick. Framing arrives cut to length
    // and roughly square — this is not the 1" of end check a hardwood strip
    // gets off boardEndTrim.
    endTrim: 0.25,
    rock: 'drywall-0.5-4x8',
    rockThickness: 0.5,
    rockSheet: { width: 48, length: 96 },
    rockScrewSpacing: 8,
    // Feet run BOTH ways from the bottom plate. Backward only does nothing
    // about tipping forward, and forward is only available because the box
    // starts 4 1/2" off the floor with its kick set back 3" — so a 2x4 on the
    // flat runs under the box inside the toe-kick void without ever touching
    // the plane the levelers set. Length is derived: as long as the kick line
    // allows, or whatever is left of a stick after a stud, whichever is less.
    footMin: 30,
    footClearance: 1,           // tip stops this far short of the kick face
    braceHeight: 36,            // where the brace lands on its stud
    screwsPerJoint: 3,
    ledgerScrewsPerStud: 2,     // same as the kitchen's ledger
    ledgerScrewLength: 4,
    // Published figures, for the one number that says whether it is safe to
    // stand next to: kiln-dried SPF 2x4 runs about 1.3 lb/lf, 1/2" gypsum
    // board about 1.6 lb/sq ft.
    stockWeightPerLf: 1.3,
    rockWeightPerSqFt: 1.6,
    // Cutting eleven sticks and screwing them together, hanging one piece of
    // rock, then the ledger and hanging the box on it.
    hours: { framing: 2, rock: 0.5, ledger: 1 },
  },
};

export const CABINET_TYPES = {
  // rearScheme decides how the back meets the sides, and it is the one place
  // base and wall boxes differ.
  //
  //   'rabbet' — back flush with the sides' rear edges, in a rabbet down each
  //     rear edge. The box lands on the wall across its whole rear plane, which
  //     is what lets a base box take a wall screw through the back alone, and
  //     what lets the single rail live INSIDE under the rear stretcher.
  //
  //   'inset' — back in a groove set caseThickness forward of the rear edge,
  //     leaving a pocket behind it that two rails live in, housed in the sides
  //     exactly as the inside rail was. Costs caseThickness of interior depth
  //     and buys: nothing protruding into the box at all, a back captured on
  //     BOTH faces instead of one, sides that can be scribed to the wall, and
  //     a wall screw that passes through 3/4" of rail into the stud instead of
  //     1/2" of back. Only worth the depth on a box deep enough to spare it.
  // flushBottom: the bottom's underside finishes LEVEL with the sides' bottom
  // edges, via a rabbet on the panel's ends. TRUE EVERYWHERE, and it started
  // out true only for wall boxes — see the bottomRise comment for why base
  // boxes turned out to need it just as badly.
  base: { label: 'Base', boxHeightKey: 'baseBoxHeight', depthKey: 'baseBoxDepth', hasStretchers: true, hasTop: false, rearScheme: 'rabbet', flushBottom: true, propFromBelow: true },
  wall: { label: 'Wall', boxHeightKey: 'wallBoxHeight', depthKey: 'wallBoxDepth', hasStretchers: false, hasTop: true, rearScheme: 'inset', flushBottom: true, propFromBelow: false },
  tall: { label: 'Tall / pantry', boxHeightKey: 'tallBoxHeight', depthKey: 'tallBoxDepth', hasStretchers: false, hasTop: true, rearScheme: 'rabbet', flushBottom: true, propFromBelow: true },
  corner: { label: 'Corner (diagonal)', boxHeightKey: 'baseBoxHeight', depthKey: 'baseBoxDepth', hasStretchers: true, hasTop: false, diagonal: true, rearScheme: 'applied', propFromBelow: true },
};

/** Largest standard susan tray that fits a diagonal corner of this leg length. */
export function susanForWidth(width, std = STANDARDS) {
  const usable = width - std.cornerSusanClearance;
  if (usable >= 32) return 'lazy-susan-32';
  if (usable >= 28) return 'lazy-susan-28';
  return null;
}
