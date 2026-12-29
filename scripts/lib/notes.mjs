/**
 * Build notes — the know-how that is not derivable from the cut lists.
 *
 * Everything here came out of working through the plan as a first-time
 * woodworker: what is actually hard, what order things have to happen in, and
 * which numbers in this planner are optimistic. The cut lists tell you what to
 * cut. These tell you what will bite you.
 *
 * BUILD_NOTES renders as the Build notes tab, one section per entry, each
 * deep-linkable as #notes/<id>.
 *
 * plannerGaps() returns Issues-tab entries for the places where this planner
 * is knowingly incomplete. They are notes, not applied fixes — the numbers in
 * the estimate are unchanged until you decide to change them.
 */

import { fmtIn } from './frac.mjs';

export const BUILD_NOTES = [
  {
    id: 'skill',
    title: 'First-time woodworker: what is actually hard',
    lede: 'The carcasses are not the problem. The fronts and the finish are.',
    rows: [
      ['Genuinely beginner-friendly',
        'The 19 carcasses are repetitive straight rips and crosscuts in 3/4" maple ply, with one cutter depth that carries every housing on the job, squared by a back captured in a rabbet. The nest diagrams mean nothing is decided at the saw. Learnable in a weekend.'],
      ['The real difficulty is the fronts',
        '41 five-piece assemblies — 28 doors + 13 drawer fronts — is 164 rails and stiles, each coped and sticked, each cut to length within about 1/32 or the front is not square. Frameless full overlay publishes every error: the reveals are 1/8 between fronts and 1/16 top and bottom. Expect the first five doors to be firewood.'],
      ['Second difficulty is the finish',
        'Homemade-looking kitchens are almost always a finish problem, not a joinery problem. See the spray notes.'],
      ['Hardest carcasses',
        'The two 39" diagonal corner susans. Build them last, after 17 rectangular boxes have taught you the scheme.'],
      ['Hour multiplier',
        'The shop-hours estimate is a competent-woodworker number. A realistic first-timer multiplier is 1.5-2.5x. Time the prototype honestly — it is the only calibration you get.'],
      ['Escape hatches on the fronts',
        'All-plywood edge-banded fronts need no router table and no cope-and-stick bits (see the Decisions tab for the real delta). Buying fronts from a door shop deletes the hardest skill in the project entirely.'],
      ['Not in the estimate: tools',
        'Track saw or table saw with a sheet-cutting setup, router table, cope-and-stick set, 35mm Forstner or hinge jig, 6+ long clamps, random orbit sander, sprayer. Budget $1,500-4,000 on top depending on what you own.'],
    ],
  },
  {
    id: 'tracks',
    title: 'Two parallel tracks, not one list',
    lede: 'Shop work and room work are independent until install. Treating the project as a single sequence is what makes it feel impossible.',
    rows: [
      ['Shop track',
        'Prototype, then 19 carcasses, 13 drawer boxes, 41 fronts built, 41 fronts sprayed. About 120 of the shop hours. Runs in the garage and the spray room.'],
      ['Room track',
        'Demo, drywall, flatten and check the walls, ledger. Runs in the kitchen.'],
      ['Finish the shop track before the room track starts',
        'All 19 boxes built, all 41 fronts built AND sprayed, all 13 drawer boxes done, before demo day. It costs storage space for 19 boxes and nothing else.'],
      ['Converge',
        'Hang wall cabinets, then base cabinets (never the reverse — you do not want to reach over installed bases), then template, then counters, then hang fronts, then backsplash.'],
      ['Kitchen downtime',
        'Demo to punchlist is 33-37 days if nothing slips, realistically 6-10 weeks at a weekends-plus-evenings pace. This is the number that makes or breaks the project at home.'],
      ['The fix: a temporary countertop',
        'Once the base cabinets are in, screw plywood or your own offcuts down and drop the sink in. The sink is a drop-in, which makes this nearly free — about $50 and an afternoon. The 15-day oil window stops blocking you and you cook while the block cures in the garage.'],
      ['Do not skip the ledger',
        'One day, after drywall, before any cabinet. It carries the back of every base cabinet and sets the height of the entire kitchen off the floor high point.'],
      ['Also easy to forget',
        'Plumbing and electrical moves while the walls are open; the 13 drawer boxes; spraying the fronts; hanging the fronts (bore cups, mount 28 doors, fit 13 drawers, set 47 pulls).'],
    ],
  },
  {
    id: 'walls',
    title: 'Flat and square are different problems',
    lede: 'Verify length and corner angle to protect the counter cuts. Flatten the walls to protect the cabinets.',
    rows: [
      ['Flatness protects the cabinets, not the counter',
        'Wall bow barely matters to butcher block. It matters enormously to 19 frameless boxes at 1/8" reveals — if the boxes do not land in one plane, adjacent doors do not line up, and that is what people notice in a finished kitchen.'],
      ['If you are replacing drywall, check the studs first',
        'New drywall over wavy studs is still wavy. Plane or shim the studs before the rock goes on. This is a better fix than skim-coating and it is your only chance at it.'],
      ['Budget the mud honestly',
        'Tape, fill, and finish coats each want a day to dry. 4-5 days for hang/tape/mud/sand/prime, not 1. Ask the tile sub what substrate they want in the wet zone before you prime.'],
      ['Square is independent of flat',
        'A wall can be dead flat and the corner still out of 90 degrees. The corner is what kills a pre-cut counter, and tile will not hide it because it falls at a joint between two slabs.'],
      ['Checking a corner: scaled 3-4-5',
        'Mark 36" along one wall and 48" along the other; the diagonal should read exactly 60". 60-1/4" is about 0.5 degrees out and costs ~7/32" of misfit at 25" deep. 60-1/2" is about 1 degree and costs ~7/16". If a corner is out, cut that joint face at the actual angle instead of square.'],
      ['Three numbers to take the day the room is bare',
        'As-built wall lengths (does the sink wall really measure 167"?) gate the counter cut lengths. Both corner angles gate the two corner joint faces. Flatness gates the cabinet install.'],
      ['Recourse for a bowed wall, in order',
        '1) Flatten the wall — already a planned task. 2) Shim the boxes out to a straight face line set off the wall high point, same logic as the ledger off the floor high point; the varying gap then lives behind the cabinets where nobody sees it. 3) The tile covers the rest — every backsplash area starts at counter height across every run, and hiding that joint is part of what a backsplash is for. Scribing the butcher block is the last resort, not the first.'],
      ['Meet a wall that is not the problem first',
        'The prototype facade is built dead flat and dead plumb on purpose, which makes it a control. An uneven reveal on the prototype is the box, because the wall is above suspicion. On a real wall it is the other way round and both suspects look the same — the only way to tell them apart is to have seen the box behave against a wall you know is true. That is also where you find out what flattening a stud face actually takes, on one sheet of rock instead of a room.'],
      ['The depth budget closes to zero',
        'baseBoxDepth 23.25 + doorThickness 0.75 + counterOverhang 1 = 25", exactly the slab width. Anything scribed off the back edge comes straight out of the overhang, and you cannot buy a wider slab.'],
    ],
  },
  {
    id: 'breaking-down',
    title: 'Breaking sheets down: all four factory edges off, and every part cut twice',
    lede: 'Decided 2026-12-24. Two changes to how a sheet becomes parts, and they are the same idea twice over: do not trust an edge you did not cut. The factory trim comes off all four sides of every sheet, and every part is broken out 1/2" proud on all four sides and brought back to the finished size in a second pass. It is the largest single line of shop time in the plan and about $397 of extra plywood, and it is the reason the first cut of the day never has to be accurate.',
    rows: [
      ['Why all four edges and not two',
        'The trim used to come off one long side and one short side — the two that set the origin every coordinate on a cutting diagram is measured from. That left the opposite two as the sheet arrived, which is fine right up until a part lands against one of them: on a guillotine layout the last part out of each band takes the far edge as its own outside edge. A factory edge is not straight and is not reliably square, and that one carries into the finished box. Four edges off, 95-1/2" x 47-1/2" of usable sheet, and the only edges in the kitchen are edges you cut.'],
      ['What the 1/2" allowance actually buys',
        'Not accuracy — accuracy comes from the second pass. What it buys is that the HARD cut does not have to be the accurate one. You break a full sheet down on the floor or on sawhorses with a circular saw and a straightedge, wrestling 70 lb of plywood, and nothing about that cut is critical. Then every finished edge is cut on a flat, manageable part against a fence, which is the one setup where 1/32" is achievable. It also means a blown cut, a chipped veneer or a sheet that turns out to be out of square costs you an eighth off a rough part instead of a part.'],
      ['Rough and finished are both on the cut list, and only one of them fits',
        'Every cut-list row carries both. ROUGH is what you mark on the sheet and what the nesting diagrams are drawn at. FINISHED is the size the box is built to — every interior, housing, drawer box, slide length and appliance slot in this plan was computed from it, and none of those numbers moved. A part still at its rough size is 1" too big in both directions and will not enter a dado. Tick each part off as it comes back to finished, because in a stack the two look identical.'],
      ['The one place the allowance cannot be spent afterwards',
        'A coped rail end and a sticked stile edge ARE the finished faces. Cut a rail 1/2" long at each end and trim it back and you cut the cope off with the waste. So on all 150 frame members the order is: crosscut rough, rip rough, mill to finished on BOTH axes, and only then cope and stick. Two things follow. The board\'s own surfaced edge is ripped away by the allowance and cannot be kept outboard on a stile, so the stile\'s show edge is one you made. And rail length is set once by the cope shoulder and is not recoverable. The 5 flat drawer fronts are the exception that proves it: nothing on them is coped, so their allowance really can be spent on all four edges, and should be — an unbroken painted face wants the extra pass.'],
      ['What it costs',
        '29 sheets become 33 — about $511 of plywood — and hard maple goes 89 to 116 bf for another $202. The bigger number is time: at a touch over 2 minutes a part, trimming 461 parts is about 18 hours, which is more than the dados and the edge banding put together and the fifth largest line in the estimate. That rate is an estimate nobody has measured, and the prototype is where it gets measured: 24 parts, 1 hour by the same figure. Time that pass separately from the rest of the box.'],
      ['Turning it off',
        'Set standards.cutAllowance to 0 in data/kitchen.json and every part is cut to finished size in one pass; the estimate goes back to $11,257.20 and 175 hours. The four-edge factory trim is independent of it and costs nothing — at zero allowance the nest absorbs it entirely and the sheet count does not move.'],
    ],
  },
  {
    id: 'carcass-fasteners',
    title: 'Fastening the carcass: one cutter height, and every screw out of sight',
    lede: 'No pocket holes anywhere. Every box is held together by a housing cut into its sides, and every one of those housings is 1/4" deep — one cutter height for the whole kitchen. Three cuts: a rabbet down each side\'s rear edge for the back, a notch in the top edge for the base stretchers, and a stopped dado across the inner face for everything else. What hides the few screws that remain is not plugs or putty — it is the direction each one is driven, and the fact that every end the room can see already carries an applied panel.',
    rows: [
      ['The joint',
        'Sides run full box height and FULL box depth. The bottom is housed in a stopped dado 1/4" deep in each side, and so are the top panel and hanging rail on a wall box, and the partition into the bottom. The two 4" stretchers on a base box drop into notches in the top edge of each side. The 1/2" back lands in a 1/2" x 1/4" rabbet down the rear edge of both sides and finishes flush with them, so the sides and the back meet the wall together. Nothing in a rectangular box is butted and nothing but the back takes a screw.'],
      ['The bottom stands 3/8" up, and that is what makes the ledger work',
        'The dado is cut 3/8" above the bottom edge of the side, not flush with it. That leaves a shoulder of side under the dado\'s lower cheek, so the bottom BEARS on the sides instead of hanging in a notch on glue — and it makes the side\'s bottom edge the bearing surface, landing on the levelers at the front and resting on the rear ledger. The ledger is now a pure shelf: nothing is fastened to it, gravity is the whole fixing, and the old instruction to screw through the back into it — which was never geometrically possible, the ledger top being the underside of the box — is gone. It used to cost 3/8" of interior height and 3/8" of the 2" slack above the lowest drawer box, and that is refunded: the panel is now rabbeted so its underside finishes level with the sides\' bottom edges, which puts its TOP face back where it would have been. The cabinet floor is unchanged and the lowest drawer has its full 2" again.'],
      ['What holds a base box to the wall',
        'Two screws per box through the back into a stud, the same as a wall box. That only works because the rabbet brought the back out flush with the sides, so it is lying on the drywall with no void behind it anywhere — washer head, stud, done. An applied back set 1/2" proud of nothing would have had the same problem the hanging rail would have had behind a dadoed back.'],
      ['The back is the part that changed, and it is the cheapest cut on the job',
        'It used to be applied over the rear edges — sides cut 1/2" short, back laid on, 90 sq in of glue to a raw ply edge and your layout lines holding it square. Now the sides are cut to the full 23 1/4" and a through rabbet takes the back. One fence setting, no stops, no corner notches, same cutter height as everything else: 34 rabbets, about 104 lf, and it is the easiest cutting on the whole carcass. What it buys is that the back is captured on both edges and cannot rack. That is what squares the box now, and it is mechanical rather than a glue line you have to trust. And it is why the back is bradded and not screwed. A screw could only ever have landed in two of the four edges: along the top and bottom the back meets the full 3/4" rear edge of the stretcher and of the bottom, but its two side edges sit in the rabbet with a 1/4" shoulder behind them and nothing else, which no screw can pilot into and a 0.047" brad finds without trying. 1" brads at 4" centres right round, and every back screw on the job is gone.'],
      ['Where the brad lines actually are, which is not where you would guess',
        'Strike them off the PARTS behind the back, never off the back\'s own edges. The bottom now stands 3/8" proud of the sides\' bottom edges, so its rear edge is a 3/4" band centred 3/4" up from the bottom of the back — and the bottom 3/8" of the back has nothing behind it at all. The top line is a 3/4" band centred 3/8" down, except on a wall box, where the hanging rail sits right behind the back and gives you a 3 1/2" band to aim at instead. The two side lines are 1/8" in from the edge, into the middle of the rabbet shoulder.'],
      ['Every box has a hanging rail now, base boxes included',
        'A base box gets the same 3 1/2" rail a wall box does, housed in the same dado, sitting directly UNDER the rear stretcher rather than instead of it — the stretcher stays, because it is the figure-8 clip landing and the rear bearing for the butcher block, and a 3/4" edge takes neither. What the rail buys is the back\'s top glue line: it stops being a 3/4" EDGE against a face and becomes a 3 1/2" face against a face, four or five times the area, with a brad target to match. The wall screws pass through it too, which brings a base box\'s stack-up to 3/4" rail + 1/2" back + 1/2" rock and leaves 3/4" of bite on a 2-1/2" screw — the same arithmetic the wall boxes already run. Where a box has a centre partition, notch 3/4" x 3 1/2" off its top rear corner; the partition runs full interior depth and the rail is in the way.'],
      ['A notch, not a dado, for the stretchers — and it is easier than what it replaced',
        'A stretcher sliding into a stopped dado has to have both front corners cut off it to clear the stopped end. A notch in the TOP edge is the same cut at the same depth, open at the top, so the stretcher drops straight in and no corner comes off anything: 24 notches, about 8 lf. The front one runs out at the front edge and the stretcher\'s own banded edge fills it. The rear one runs on into the back\'s rabbet, so that corner is a single 4 1/2" cut. Both stretchers housed means no base box carries a fastener in either side face at all.'],
      ['Why housed and not butted, which is the real reason',
        'It used to be: not glue. The box ply was going to be prefinished BOTH faces, so a butt joint would have glued the raw edge of the bottom to a UV-cured face it could not bond to, and even a dado would have been half dead — raw cheeks, finished faces. There is no prefinished ply on this job. Every housing is raw ply on raw ply over its whole area, so the glue is real and the joint is stronger than this plan spent weeks claiming. That does not change why the housings are there: a housing locates the part and bears the load, and it is the half of the joint you can actually inspect. Design to the housing, take the glue as a bonus.'],
      ['Painted is confirmed, and both species questions it reopened are closed',
        'Settled 2026-12-23. Paint had been the condition two cost questions were parked on, and both came back the same way: no change. Written down so neither gets raised again. '
        + 'The DOOR FRAMES stay hard maple. The January rationale — match the butcher block under a possible clear finish — died with the paint decision, so it was re-decided on its own merits: these are door and drawer faces handled every day, and poplar, the paint-only option at roughly half the price over 84 bf, dents where maple does not. The $630 is buying hardness, not colour. '
        + 'The SHEET GOODS stay maple throughout. Birch was dropped on 2026-12-11 as "invisible under paint and wrong under stain", and paint removed the objection — then it was declined anyway, with about $910 of A-1 1/2" maple sitting in backs that face a wall forever. One species is a standing preference here, not a cost default. '
        + 'The only lever left on that $910 is grade rather than species: 154.5 of the 225 sq ft of 1/2" ply on this job is backs, and this supplier forces A-1 in 1/2" where another may sell B-2. Same maple, same look, and on a part nobody sees there is no trade-off at all. Worth one question if you are already on the phone; worth nothing if you are not. '
        + 'What the paint decision does settle outright: the B-2 face grade on the 3/4" sheet is a non-issue, so there is no case for paying up to A-1 for the end panels.'],
      ['The ply is raw and the interiors stay that way',
        'Settled 2026-12-23: there is no prefinished ply on this job, and the cabinet interiors are not getting finished either. Two separate facts with two separate consequences. '
        + 'The ply being raw is good news — every housing is raw face against raw cheek, so the glue is doing real work and the carcass is stronger than this plan spent weeks claiming. It also collapses two sheet products into one: the end panels used to be a different material from the box sheet purely because prefinished faces take neither paint nor stain, and now they come off the same pile. '
        + 'Leaving the interiors unfinished is the part that is hard to undo. You cannot sensibly finish the inside of a glued-up box, so this is decided at assembly, not later. Raw maple marks and takes a spill, and the inside face is the one you look at every time a door is open. It is a normal choice and plenty of plywood kitchens are built this way — just know it is being made now and not at finishing time. '
        + 'What it does buy back is the week of interior finishing the prefinished sheet was supposed to save, which was the whole argument for prefinished in the first place. One thing to hold together, though: the 3/4" is a B-2 sheet, so the unfinished interior you are looking at every day is a B face — solid, but it allows small patches. Point the B face INWARD on every box side. The end panels come off the same sheet and want it pointing the other way, because theirs is the outside.'],
      ['The shelf stiffener is a maple nosing, and all of it is in the drop',
        'Settled 2026-12-23 after working through aluminium bar, steel bar and veneer. A stiffener only works in proportion to how far its material sits from the MIDDLE of the panel\'s thickness, so anything level with or inside a 3/4" shelf is a rounding error. On the 32 1/16" shelves: a 3/4" x 3/4" nosing flush with the panel, +2%; a 1/4" x 1" steel bar let into the underside, +55%; a 3/4" x 1-1/2" maple nosing with 3/4" hanging below, +103%. '
        + 'The nosing wins on every axis. No routing, no metal, no epoxy, no degreasing, no rust, no veneer glue-up, no balancing backer — rip, glue, flush-trim. About $17 of rough maple, stock already being bought for the door frames. And it replaces iron-on banding on the edge you reach past every day, which is the edge most likely to chip. The ply is cut 3/4" narrower so finished depth is unchanged at 12 1/2". '
        + 'The 3/4" drop takes WC5/WC6 compartments from 9.47" to 8.72" of clear front opening. That only works because the wall boxes are 42" — at the 30" default it would have been 5.72" and a pint glass would not fit. Re-check it if a box height ever moves.'],
      ['What the shelves actually deflect, which is less than I had been saying',
        'Worth writing down because I flagged WC5 and WC6 as "at the conventional limit" twice before running the numbers. A 32 1/16" x 12 1/2" shelf in 3/4" maple ply, grain along the span, carries about 50 lb of dishes with 1/32" of sag. Plywood creeps under sustained load, roughly doubling that over years, so call it 1/16". Load one to 100 lb of tinned goods and it is 1/8" after creep. '
        + 'That is a bow you can find with a straightedge and would struggle to see. The shelves are not marginal and they are not going to fail — what the stiffener buys is halving a number that was already small. Fit it if you intend to load them heavily and leave them loaded; skip it otherwise. Either answer is defensible, which was not what I implied the first two times.'],
      ['One more leveler under a wide base bottom, and the 3/8" that decides how you set it',
        'Specced 2026-12-23. Any base bottom spanning more than 30" gets ONE more leveler under the middle of it: B6 at 33", B7 and B8 at 33 7/16". Three boxes, three feet. One and not two — a single mid-span foot cuts the free span to 16 1/2" and the deflection by a factor of 16, and a second at the third points adds nothing you could measure. B4 at 24 3/4" is the next one down and does not need it. '
        + 'It mounts the same way the corner ones do, in a 2x4 block in the toe-kick void. The catch is the 3/8": the bottom\'s underside stands that far ABOVE the plane the sides\' bottom edges set, so the centre foot has to reach 3/8" further than the corner feet just to touch the floor. Wind it out, do not pack it — a cabinet leveler has an inch of adjustment and 3/8" of it is free. '
        + 'Set it LAST, after the box is level and bearing on its corners, and wind up only until it just kisses the floor. Winding it hard is worse than not fitting it at all: it crowns the bottom and lifts the box off the corner bearing and the ledger, which is the support scheme the whole base run depends on.'],
      ['Every bottom is rabbeted, and the toe kick is why it is not just the wall boxes',
        'bottomRise puts the bottom 3/8" above the sides\' bottom edges, which is right for a BASE box — those edges are the bearing surface, landing on the levelers at the front and the ledger at the rear, and the shoulder under the dado\'s lower cheek is what the bottom bears on. A wall box has neither, so the rise left 3/8" of each side and of the back hanging below the panel with nothing under them. Two little feet in the air, open to the room. '
        + 'The fix keeps the shoulder and loses the feet: rabbet the bottom panel\'s UNDERSIDE at each end, 1/4" x 3/8", so only a tongue enters the dado and everything below it stops at the side\'s inner face. The panel\'s own rabbet shoulder bears on the 3/8" of side below it, so nothing is given up, and the underside finishes level with the sides. Rabbet the wrong face and the panel lands 3/8" PROUD instead of flush — eleven parts before you would notice. '
        + 'The dado is therefore cut to the TONGUE and not to the sheet: 3/8" on a plain bottom, 5/8" where a doubler takes the panel to 1". Both nominal numbers, which makes this the one housing on the job you do not caliper — cut the dado, then take the rabbet down until the tongue drops in and let the sheet\'s real thickness land in the rabbet where it does not matter. '
        + 'It is not only a wall-box problem, which is what I first said and was wrong about. toeKickHeight is floor-to-underside-of-box and a base box\'s lowest plane is the sides\' edges, so the 4 1/2" kick skin tops out 3/8" BELOW the bottom panel: a continuous 3/8" slot along the top of every toe kick, bounded only by the 3/4" leg at each end. An H in section and a crumb trap into the kick void. The same rabbet closes it, so every bottom in the kitchen gets it. '
            + 'One consequence worth having: FOUR things now land in one plane on the ledger and the levelers — both side edges, the back\'s bottom edge, and the bottom panel\'s underside. Cut them straight or the box rocks. Another: the centre leveler no longer has to reach 3/8" further than the corner feet, because the plane it bears against is the same one.'],
      ['The doubler, and why the rabbet made it necessary',
        'A 3/8" tongue is far too limber to carry an end moment, so a wall bottom hinges at the dado and behaves as PINNED rather than partly fixed. For WC2 at 37 3/4" and 119 lb that is the difference between 0.032" and 0.161" of sag after creep, and the rabbet puts you at the wrong end of it. Locally the tongue is nowhere near its limits — 7 psi of shear against about 75, and bearing on the cheek is identical to what the full-thickness dado gave — so nothing got weaker where the parts touch. What got lost was an end restraint the plan should never have been counting on. '
        + 'So WC2, WC5 and WC6 get a 1/4" ply doubler laminated to the TOP of the bottom, full size, running right out to the ends. WC2 goes to 0.068" pinned, better than the old best case while assuming the worst end condition — which is the point, because how much a 1/4" dado really restrains rotation is not something the arithmetic settles. '
        + 'It costs no sheet goods: sheet 4 of the 1/4" ply was 13% full. Cut both layers proud, glue, then trim and rabbet the pair as ONE board — machining after the glue-up is what keeps the two ends registered, and it is why the doubler can run full width instead of stopping short. Running it full width does cost a second dado width on the wall bottoms, 5/8" against 3/8", which is one more fence setting and nothing else.'],
      ['Shelf grain is pinned, and it is the only part in the kitchen that is',
        'A shelf is the worst-supported panel on the job: four pins, free at the FRONT as well as the back, no glue and no housing anywhere — nothing like the bottom, which is buried in a dado at each end and glued to the back along its rear edge. WC5\'s three shelves span 32 1/16" and WC6\'s span 31 5/16", which is right at the conventional limit for loaded 3/4" ply. Plywood is much stiffer along its face grain than across it, so at that span the grain direction decides whether the shelf is stiff or springy — and with the part left as grain:\'any\' the nester was free to rotate it and make that call for you. It is now pinned to run the long way. Label them at the saw; a rotated shelf is invisible until it is loaded.'],
      ['Cut the dado to the sheet, not to the number',
        'Set the width off a calipered sheet, never off 3/4". Prefinished "3/4"" ply is usually 23/32", and a 3/4" dado leaves 1/32" of slop in the one joint that is supposed to be carrying the box — worse than the butt joint it replaced. Undersized dado set, a two-pass method, or a router referencing the real sheet. Test the fit in an offcut before you touch a side.'],
      ['Stopped, and not through — which is the question worth asking',
        'A through dado would run out at the front edge of the side and leave a 1/4" notch there. That edge is the one that gets iron-on banding, banding will not lie flat over a notch, and you look straight at it every time a door is open. So the dado dies 1/2" short and the housed part is notched 1/4" x 1/2" off both front corners to clear the stopped end. Bottoms and partitions reach the front and get notched; hanging rails sit at the back and never reach it; the top of a wall or tall box is not in a dado at all, it drops into a notch in the top edge of the side. The cut list lists the front and rear stretchers as two different parts at the same cut size, because their notches differ and a line of qty 2 would hide that.'],
      ['Base and wall boxes differ at the rear, and that is the only place they do',
        'A BASE box has the back flush in a rabbet with one rail inside, under the rear stretcher. A WALL box has the back in a GROOVE set 3/4" forward of the rear edge, with two rails in the pocket behind it. Both schemes house the rails in the sides — that part is not negotiable, because the sides are what the shelves and the bottom load, and they have to hang off the thing that is bolted to the wall. A rail merely glued to the back would put the whole cabinet on two glue lines.'],
      ['Why the wall boxes earn the inset back and the base boxes do not',
        'The inset costs 3/4" of interior depth and buys four things: nothing protruding into the box at all, a back captured on BOTH faces by a groove rather than one by a rabbet, and sides that run past the back and can be scribed to the wall. What it does NOT change is the wall screw: the rails are behind the back, every screw is driven from inside, so it passes through 1/2" of back and then 3/4" of rail either way — exactly the same 1 3/4" it passed through when the rail was in front. At 12" deep that was a bad trade — the rail obstructs the top 3 1/2" of a box while the inset takes depth off every shelf. At 15" it is a good one: shelves go 13 1/4" to 12 1/2", still well past the 10 1/4" they started at. A base box is 23 1/4" deep and could spare the 3/4" easily, but it gains nothing by it: its rail is there for the back\'s top glue line, not for mounting, and it sits under the counter where a ledge costs nothing.'],
      ['Two rails on a wall box, and the bottom one is not carrying weight',
        'With the back held a rail-thickness off the wall, a screw low down would have a void behind it and could only crush the back into it. The bottom rail is what gives that fixing something solid, and it closes the bottom of the pocket so you are not looking up into a 3/4" cavity. Be clear about what that is: it is compensation for a problem the inset back creates, not an improvement on the flush back, where a low screw went through 1/2" of ply straight onto the rock and had 1 1/2" of bite. Here it has 3/4". It carries nothing either way: a loaded box pulls at its bottom edge with about 18 lb. Both rails are a 3/4" x 3 1/2" CORNER notch off the side — open at the rear edge and at the top or bottom edge, the same two-sided cut the base stretchers get, not a dado.'],
      ['The inset back takes no fastener on its side edges, and needs none',
        'A groove grips both faces, so unlike a rabbeted back this one cannot be pulled out rearward at all. Its side edges are buried and unreachable once the box is together, and they are glue only. Brad it where the two rails back it up — two runs, into 3/4" of rail rather than a 1/4" shoulder, which is a far better target than the rabbeted boxes get. It used to carry an assembly-order cost — slide the back down its grooves before the top goes on — and that is gone now the top is a top-edge notch rather than a dado. Every housing in the box is open perpendicular to the side\'s inner face, so there is no sliding anywhere and no order to get wrong: one side flat, all five parts dropped in, second side lowered on.'],
      ['The two diagonal corners stay butted, and that is now an accepted exception',
        'SUS-1 and SUS-2 have a template-cut pentagon for a bottom, landing in two panels that meet at 45 degrees. Housing that is a different job from running a dado across a rectangular side, and it is two cabinets. They keep glue and 44 screws and an applied back, hidden the same way everything else is — and they are the only boxes in the kitchen with a screw in a side face. '
        + 'That makes them the single place the carcass breaks the no-fasteners-but-brads rule, and as of 2026-12-23 it is accepted rather than outstanding: both corners are PLACEHOLDERS until the corner design is finalised. Cutting joinery now for a cabinet that may still change is work you would throw away. Revisit when the corners are settled, and not before.'],
      ['Driven from outside, which is the whole trick',
        'Every structural screw goes through the FACE of a side and into the EDGE of the panel it carries. That sounds like the one direction you would avoid on a show surface, and it is exactly why it works here: every cabinet end this kitchen opens to the room gets an applied 3/4" finished end panel, every end against an appliance gets one too, and the rest are covered by the next box in the run, a filler, or the wall. A head driven through a side face has nothing to look at but the back of a panel.'],
      ['Flush or below, never proud',
        'Countersink every carcass screw so the head finishes flush with the side or slightly under. A proud head holds an applied end panel off its glue line, and you will not find out until the panel is clamped and the reveal at the front is wrong. This also fixes the build order: the box is screwed together BEFORE the panel goes on, not after.'],
      ['Pilot the edge, every time',
        '9/64" clearance through the side so the screw pulls the joint shut instead of jacking it apart, and a 3/32" pilot into the plywood edge that takes the thread. A coarse thread driven dry into 3/4" ply edge splits the core, and the core is all there is holding — that edge is the weakest surface on the panel. It is also why the ply spec says veneer or combi core and not MDF.'],
      ['The screws that stay visible, and where',
        'Four jobs land a head inside the cabinet rather than outside it: ganging neighbouring boxes together, mounting a base box to its rear ledger, mounting a wall box through its hanging rail to the studs, and the slide cleats. These cannot be hidden — a fastener that has to reach a wall has to start on the only face left, the one you see with the door open. In a kitchen cabinet that is normal and it is as far as the scheme goes.'],
      ['What the housings bought',
        'Across the kitchen, carcass screws in a side face went from 264 all-butted to 44, and the job total from 930 to 497, with another 670 of what is left turning into brads. The 44 are all in SUS-1 and SUS-2. In exchange: 90 stopped dados, 24 top-edge notches and 34 rear rabbets — 148 housings in all. Every one of them is 1/4" deep, so it is one cutter setting and three fence settings for the entire kitchen. Two thirds of the screws on the job are gone. The count is only the receipt, though. The gain is that every box now locates itself — the bottom cannot wander, the stretchers cannot wander, and the back cannot rack — before any glue is asked to do anything.'],
      ['Panels get glue, not face screws',
        'A finished end panel is glued and clamped. Where it wants mechanical help it is screwed from INSIDE the box outward, 1-1/4" into the back of the panel, which leaves 1/4" of panel the screw cannot reach. Nothing is ever driven through the face of a finished end.'],
      ['Clamp the fronts flush before you gang',
        'The box-to-box screws are what make a run read as one line. Pull the two face frames flush and clamp them there before driving anything, and put the screws behind where the hinge plates land so they disappear when the door is on.'],
    ],
  },
  {
    id: 'drawer-boxes',
    title: 'The drawer boxes: a locking rabbet at all four corners',
    lede: 'Specified 2026-12-28, and until then the corners of the 13 drawer boxes were the one joint in this plan nobody had named. They are a locking rabbet in its rabbet-and-dado form: a dado across the inner face of each side near its end, and the front or back rabbeted at that end down to a tongue that drops into it. Pull the drawer and the tongue bears on the lip of side left outboard of the dado. Nothing in it is new work — it is the carcass\'s 1/4" cutter height and the bottom panel\'s rabbet-until-the-tongue-drops-in, pointed at a 1/2" part.',
    rows: [
      ['The joint',
        'The side runs the FULL box depth, front to back, and its front end is the front face of the box. A 1/4" x 1/4" dado crosses its inner face at each end, with the far shoulder one sheet thickness back from the end — which leaves about 1/4" of side outboard of it, and that is the lip. The front and the back are rabbeted at each end on their OUTER face, 1/4" x 1/4", leaving a 1/4" tongue standing at the inner face. The tongue fills the dado top to bottom and the lip fills the rabbet, so the front\'s show face finishes flush with the side\'s end and what you see across the front of the box is a band of side end-grain, the front, and a band of side. Same joint at the back, both ends of both parts: four identical ends per box, 52 across the kitchen.'],
      ['Why the dado is in the side and not in the end of the front',
        'The textbook lock rabbet goes the other way — plow a slot into the END of the drawer front, leaving two tongues, and let the long outer one wrap over the end of the side. It is the stronger-looking joint on paper and it is the wrong one here. The slot is a 1/4" cut into the end grain of a 1/2" plywood part, which is the one surface on the sheet made mostly of voids; it needs three settings rather than two; and the outer tongue it leaves is about 1/8" of ply across the grain. The rabbet-and-dado form puts every cut on a face instead of an end, reuses two setups this job already owns, and resists a pull on the front in exactly the same way — the tongue is captured on both cheeks. If you want the other version, nothing above it changes: the part sizes are identical, because the tongue reaches the same 1/4" into the mating part either way.'],
      ['Two settings, and only one of them comes off the sheet',
        'The dado\'s WIDTH is set by the cutter at 1/4" and the tongue is rabbeted DOWN until it drops in. That makes this the second housing on the job you do not caliper, after the cabinet bottoms — and it is why the setup is cheaper than the carcass one, where the dado has to match a sheet you measured. The dado\'s POSITION is the opposite: the lip is whatever is left over the rabbet, so the far shoulder has to be one CALIPERED sheet thickness back from the side\'s end. Set that fence off the nominal 1/2" on a 15/32" sheet and the drawer front stands 1/32" proud of the side across its whole width — on the face the five-piece front then has to bear on.'],
      ['Mark the show face before the rabbet setup goes on the saw',
        'The rabbet is on the OUTER face of the front and the back. Cut it on the inner face instead and the tongue ends up outboard: the box assembles with the lip pointing into the drawer, the joint no longer stands between a pull on the front and the glue, and there is no recovery — the part is 1/4" short of the material it needs on the other side. Four parts per box, all four of them rectangles of the same 1/2" maple with two usable faces, and the only thing distinguishing them is a pencil mark you have not made yet.'],
      ['The bottom groove crosses both tongues, and that is expected',
        'The bottom sits in a 1/4" groove 1/2" up from the bottom edge, cut in all four parts and running through. In the front and the back it crosses the tongue — and the tongue is 1/4" thick while the groove is 1/4" deep, so at each end the tongue is interrupted over the groove\'s width and what is left below it is a 1/2" ear. That is normal for any grooved drawer with this joint and it is strong enough once it is glued in its dado; it is not strong enough to lever on while you are dry-fitting corners. The side\'s groove crosses its dado at the same depth, so nothing there goes double-deep.'],
      ['What it changed and what it did not',
        'Only one part moved: the front and the back each grew 1/2", a tongue at each end, so a 14 1/16" box front/back is cut at 13 9/16" rather than 13 1/16". 26 parts in the kitchen. The sides, the bottoms, the box width, the box height and the box depth are all untouched — depth still equals the nominal 21" slide length exactly, and the 42 mm clearance still comes off the bay. Plywood: 33 sheets before, 33 sheets after, nothing on the estimate. Time: the drawer-box line goes from 13 hours to 18 — 0.75 for the setup, then about 0.3 a box for 4 dados, 4 rabbeted ends and a dry corner — and the job from 190 hours to 194.'],
      ['What it is actually for',
        'A drawer box corner takes its load from the front, every time the drawer is opened — and on these boxes the drawer FRONT screws into the box front and the pull bolts through it, so the whole of that force arrives on the one part. Butted, the path out of it is a glue line onto the 1/2" plywood edge of the side, in a box that is 31 1/4" wide at the worst of them. Housed, the path is tongue into dado, bearing on a lip with the whole side behind it, and the glue area roughly doubles into the bargain. It is the same argument the carcass housings won on: design to the mechanical half, take the glue as a bonus.'],
    ],
  },
  {
    id: 'flat-fronts',
    title: 'Flat fronts on the top drawers, and why they are solid maple',
    lede: 'Decided 2026-12-28. The top drawer of every stack gets a flat panel — one rectangle, no stiles, no rails, no groove — and every deeper drawer keeps the five-piece shaker front. Five flat against eight shaker, and on this kitchen position and height agree on all thirteen: the tops are 6" to 6 9/16", the deeper ones 10 9/16" and 12 1/2".',
    rows: [
      ['Why they are not plywood, which was the first answer',
        'A flat front in 3/4" ply means iron-on banding on four show edges of a front you pull every day. That argument was already had and already lost, on the shelves: the maple nosing went on in December precisely because banding was wrong for "the edge you reach past every day, the edge most likely to chip". A drawer front is handled harder than a shelf edge. So the flat fronts are solid hard maple.'],
      ['And they cost almost nothing extra, because there is no glue-up',
        'This is the whole reason solid is affordable here. These fronts are 6" to 6 9/16" TALL. Grain runs the long way, so the across-grain dimension is that 6-odd inches — which means every one of them is a SINGLE BOARD. Rip to height, crosscut to length, mill the face. No jointing a panel, no clamping, no flattening a glue-up, and no planer, which matters because the tool list still has not got one. The usual objection to a solid slab is the glue-up, and at this height there is no glue-up to object to.'],
      ['What it costs against ply, and against the shaker front it replaces',
        'Hardwood flat fronts: 116 bf of maple, $870, and the estimate lands at $12,041.78. In ply instead: 107 bf, $802.50, and $11,979.46 — so the solid version is $62.32 dearer, all of it in 9 bf of maple. The number worth holding, though, is the one against what these fronts USED to be: five five-piece shaker fronts. That plan was $12,033.53. Solid flat fronts are $8.25 more than the fronts they replace and one hour less work, and they take 26 lf of edge banding off the job. Ply would have saved $54 and put that banding back.'],
      ['The width that catches you out',
        'A 6 9/16" front plus the 1/2" allowance on each edge is 7 9/16" of board, and a 1x8 is 7 1/4" actual. Four of the five kitchen fronts will not come out of a 1x8. That is a non-issue for the kitchen, which buys rough stock in random widths, and a real one for any S4S order — there it is 1x10 or nothing. The prototype escapes it: its front is 6", so 7" of board, and a 1x8 gives that with 1/4" to clean up two edges.'],
      ['What a slab does to the fixing, and what it does not',
        'The drawer-front fixing settled on 2026-12-25 — screws into the 3/4" band at the top and bottom rails, never the panel field, because the field is only 1/2" deep and the stiles are out of reach. A slab is solid 3/4" ply-free maple across its whole back, so none of that applies to it: a screw can land anywhere, and the pull bolts through solid wood rather than through a 1/4" panel. The rail-band rule is now a rule about the EIGHT shaker fronts only. Keep it written down, because the prototype no longer rehearses it.'],
      ['What was given up with it',
        'Two things, both on the prototype. The loose second drawer front is gone — it existed to compare 2 1/4" rails against 1 3/4" edge to edge, and a slab has no rails to compare, so the comparison answered itself by disappearing. And with no five-piece drawer front left on the piece, nothing rehearses the eight the kitchen still builds, or their rail-band fixing. That is the first thing on this job that will be done for the first time on a real cabinet, and it was accepted knowingly. One loose five-piece front, built on the door setups at the drawer-front rip width, buys it back for one trip to the rip fence.'],
      ['An unbroken face is less forgiving than a frame',
        'The one thing a slab is genuinely harder at. A five-piece front breaks its face into four narrow members and a recessed panel, and a mill mark or a sanding scratch dies at the next shoulder. A flat front is one 34"-long surface under gloss paint with nothing to interrupt a ripple, and raking light across a drawer bank finds every one. Sand these to a finer grit than the frames and check them under a light held low before they go to the spray room.'],
    ],
  },
  {
    id: 'counter-cuts',
    title: 'What cutting the butcher block actually means',
    lede: 'Seven crosscuts, one hole, and some router work. No joinery at all.',
    rows: [
      ['The operations',
        '7 crosscuts to length; 1 sink cutout (drill the corners, jigsaw between, support the falling offcut); roundover or chamfer on ~29 lf of front edges and 2 finished ends; 9 dog-bone recesses for draw bolts; ~30 figure-8 clip mortises; sand to 180.'],
      ['Tooling',
        '25" wide is too wide for a table saw. Circular saw or track saw on a clamped straightedge, sharp blade, score the top face first so it does not tear out.'],
      ['The hard part is weight, not skill',
        'The 144" slab is about 140 lb and the 72" slabs about 70 lb each. You cannot flip or walk a 140 lb slab onto sawhorses alone. Line up a second person for the cutting day.'],
      ['The drop-in sink is doing you a favour',
        'The rim covers the cut edge, so the jigsaw hole does not have to be pretty. An undermount sink in butcher block is a much harder and much leakier proposition.'],
      ['Cut long. 1" of allowance per end',
        'This is an asymmetry, not a safety margin. 1/4" too long is a ten-minute trim. 1/4" too short is a $640 slab with a permanent gap, and wood does not stretch. The allowance covers your own tape and six base boxes drifting during install, not just the wall — so keep it even after the walls check out.'],
      ['Safe to cut early, off bare walls',
        'Rough length +1" per end; front edge roundover and sanding; the sink cutout, because it is located off the window (a wall feature), not off a cabinet. The back scribe too, if you mark the datum hard — do it before oiling, because a long wavy cut is miserable to touch up.'],
      ['Must wait for installed boxes',
        'Final end lengths and the corner joint angles. Pre-cutting those off bare-wall measurements trades roughly 12 days of schedule for real fit risk; the temporary countertop buys the same relief without the bet.'],
    ],
  },
  {
    id: 'counter-joints',
    title: 'The counter joints: butt joints, bolted not glued',
    lede: 'Three joints, not one. Draw bolts carry them; sealant fills them.',
    rows: [
      ['Three joints, not one',
        'totalSeams counts only within-run seams. The two inside corners are butt joints too. That is 3 joints and 9 draw bolts.'],
      ['It is a butt joint either way',
        'Two square-cut ends meeting face to face is a butt joint whether you glue it or bolt it. Draw bolts are not a different joint — they are how you clamp a butt joint you cannot get a clamp onto. On cabinets, scribed to a wall, in a 167" run, there is no clamp that reaches.'],
      ['Why not glue',
        'A crosscut across an edge-grain slab exposes end grain on every strip. End-grain-to-end-grain glue is weak no matter how clean the faces are. The bolts carry the joint.'],
      ['Draw bolts + silicone or polyurethane sealant',
        'Sealant bonds fine to cured oil, so you can oil every face with no masking. A seam two feet from a sink wants to be water-blocking and serviceable, not permanently welded.'],
      ['If you do want a glued line instead',
        'Titebond III, and then the mating faces must be masked BEFORE coat 1 — you cannot un-oil wood. Tape alone leaks because oil wicks under the edge and end grain wicks hard; the reliable version is to cut the face 1/16" long, oil, then trim the 1/16" off to expose virgin wood.'],
      ['Oil the joint faces before you bolt',
        'Once the bolts pull the seam closed those six faces are unreachable forever. Install day runs: trim ends, flood the fresh end grain, wipe, then bolt with sealant.'],
      ['How much the top actually moves',
        'Using the USDA Wood Handbook coefficients for hard maple (0.00353 tangential, 0.00165 radial per percent MC) and a 4-point seasonal swing in a heated home, a 25"-wide top moves about 5/32" across its width if the strips are edge grain and about 11/32" if they are flatsawn. That is the gap the oversized holes and the flexible seam have to absorb.'],
      ['What the manufacturers say about gluing',
        'John Boos: "Butcher block surfaces should never be glued down with silicone caulk or construction adhesive. Countertop joints should not be glued." Grothouse lists glue as a CAUSE of cracking and says to "immediately remove any glue or improper fasteners to reduce damage." Counter-Form is the dissenting voice and offers three options for a mitre: silicone for a flexible joint, white glue for a rigid one, or nothing at all so the joint "can be corrected if wood shifts." Bolts plus silicone is the only option all three support.'],
      ['Corner joints move differentially — this is why flexible wins',
        'Longitudinal movement in wood is negligible, so a within-run seam barely opens or closes. At an inside corner it is different: each slab moves across its own 25" depth, and those two directions are perpendicular, so one slab\'s seasonal movement runs along the other\'s length. The corner joint will work slightly with the seasons no matter what you do. A rigid glue line there has nowhere to go.'],
      ['Mitre and joint faces get the same finish as the top',
        'Counter-Form: "All mitres will be treated with the same oil as applied to the top surface." Another reason to oil those six faces before the bolts close them.'],
      ['Seam placement',
        'Land a seam over a cabinet partition, not mid-span of a drawer bank whose top is only two 4" stretchers. On the sink wall the B7/B8 partition at 132-9/16" works and the slab plan still closes at the same 5 slabs and the same cost: slab #1 gives 132-9/16, slab #2 gives 34-7/16 (= 167), and the fridge-wall run moves to slab #5 offcut (25-3/4 + 40-1/4 + kerf is under 72).'],
    ],
  },
  {
    id: 'counter-finish',
    title: 'Which butcher block faces get finished',
    lede: 'All of them, including two the planner does not count. Oil spot-repairs invisibly, which is what makes all of this forgiving.',
    rows: [
      ['Oil is infinitely touch-up-able',
        'Pure tung oil leaves no film edge, so a freshly cut end just gets its own coats and blends. This is why pre-coating and trim-after both work. With a sprayed film finish neither would.'],
      ['15 days blocks you, not 30',
        'tungOilCureDaysBetweenCoats 3 x 5 coats = 15 active days, and that is the schedule gate before install. tungOilFullCureDays 30 is a USE restriction: install and cook at day 15, just no standing water and no cutting directly on the surface until day 30.'],
      ['Faces the planner counts',
        'Front edges of every run, the 2 finished ends, and the sink cutout walls. The cutout walls are the ones people forget and they are where water gets in around a sink.'],
      ['Faces the planner misses',
        'The back edges (347 lf, ~3.6 sq ft) and the 6 joint mating faces (~1.0 sq ft). Both are now-or-never: once the slab is set and tiled, neither is reachable again.'],
      ['Why the back edge matters',
        'Not cupping — 3.6 sq ft against ~120 sq ft of face barely moves the moisture balance, and oil is not a vapour barrier. It is water from behind. The counter-to-wall joint is caulked and tiled, but grout is not waterproof and that joint is the standard failure point. On this layout 30" of back edge sits directly behind the sink.'],
      ['Cost of covering both: about 2 fl oz',
        'Two coats over 3.6 sq ft at 100 sq ft/qt is roughly 4 tablespoons — done with the rag already in your hand during coats 1 and 2.'],
      ['Two coats on hidden surfaces, not five',
        'Back edges, underside field, and joint faces see no wear and no UV. Seal the pores and stop. Do not spend coat 5 neat oil on surfaces nobody touches.'],
      ['End grain drinks 10-15x face grain',
        'The 2 finished ends, the 6 joint faces, and the two 19" sides of the sink cutout are all end grain. Do not ration by area: flood, let it absorb, re-wet until it stops taking it, then wipe off what stands.'],
      ['The underside over the dishwasher',
        'tungOilBothFacesCoats is 1, which is fine everywhere except here. Sustained one-sided heat and steam on a 25"-wide slab is a classic way butcher block cups. Give that patch 2-3 coats and install the foil-faced heat shield that shipped with the dishwasher — most people skip it. About $5 of oil, and the likeliest place this counter fails in year three.'],
      ['Sink cutout sealing is not optional, drop-in or not',
        'Counter-Form: "A sink cutout is usually associated with increased moisture; therefore, regardless of whether the sink is drop-in or undermounted, the edge grain of the sink cutout must be carefully sealed. The sink\'s edges must be caulked properly, in order to prevent water infiltration between the sink and the wood surface." The drop-in rim forgives a ragged cut. It does not forgive an unsealed one.'],
      ['Any cut you make later must be sealed too',
        'Grothouse: "If you make cuts in the top, the new exposed edges must be sealed with a permanent sealer such as polyurethane, epoxy or clear acrylic caulk." Trimming the 1" allowance at install counts as a cut.'],
      ['Acclimate with both faces open — and never seal one face only',
        'Grothouse lists warping against the cause "imbalance of moisture content between top and bottom", and the remedy for a top too warped to fasten is to "allow both sides of the top to be exposed to the same atmosphere. Warping will be corrected as the moisture content of the block is equalized on both surfaces." Boos: stand the block on 2x4s on edge 12-18" apart for at least 72 hours so air reaches both faces, and never lay it flat on the floor.'],
      ['Buy one extra quart of oil',
        'Not because the arithmetic is short, but because coats are 3 days apart: running out mid-schedule means a supply run that day or a blown window. A quart is the cheapest line item in the project.'],
    ],
  },
  {
    id: 'counter-install',
    title: 'Fastening the top down',
    lede: 'Every manufacturer instruction sheet says the same thing in different words: fasten it so it can still move, and never with adhesive.',
    rows: [
      ['Oversized holes, not snug ones',
        'Boos: drill a 3/8" expansion hole in the sub-top or screw block at the pilot-hole location, then drive a #10 pan-head screw up through it into the underside with a broad flat washer between the screw head and the frame. Grothouse puts it as a hole 3/8" larger in diameter than the screw. The washer spans the oversized hole; the screw slides in it as the top moves.'],
      ['Snug, not tight',
        'Drive it only until the washer is snug against the wood. Overtightening restricts the movement the oversized hole exists to allow, which is the same as not drilling it.'],
      ['Do not drill through',
        'Penetrate roughly half the thickness of the block, and be careful not to drill into the underside when you bore the expansion hole.'],
      ['Use as few fasteners as will do the job',
        'Boos: "Using too many fasteners can impinge on the wood\'s normal expansion and contraction." More is not safer here — it is the opposite.'],
      ['Never adhesive, caulk, or construction glue',
        'Boos: "Butcher block surfaces should never be glued down with silicone caulk or construction adhesive." Grothouse lists glue under causes of cracking, with the remedy "immediately remove any glue or improper fasteners to reduce damage."'],
      ['Figure-8 clips are the other accepted method',
        'Small pivoting metal disks recessed into the top edge of the cabinet frame with a Forstner bit, one screw into the frame and one into the underside of the top, free to swing so the top can slide along the grain. Either method works; what matters is that both allow movement.'],
      ['Keep household humidity consistent',
        'Grothouse: "A home with a consistent humidity level is an ideal environment for your wood top... Keep the surface dry and away from heat." Warping and edge cracking are attributed to uneven changes in temperature or humidity, not to a single event.'],
      ['Leave an air gap over appliances and non-breathing surfaces',
        'Grothouse warns that installations over laminate-topped cabinets need airspace between the laminate and the counter or warping may occur. The same logic is why the dishwasher wants a ventilation gap as well as a barrier.'],
    ],
  },
  {
    id: 'spray',
    title: 'Spraying the 41 fronts',
    lede: 'The budgeted finishing hours assume a sprayer and a batch rack. Brushed, the same work is four times longer.',
    rows: [
      ['Count in batch-coats, not face-coats',
        '4 coats both faces on 41 fronts is 328 individual faces, but rack 10 flat and one pass coats 10 faces in ~10 minutes. 4 batches x 4 coats x 2 faces = 32 spray sessions at ~25 min with tack-off and racking. That is what fits the budget. Brushed it is 60+ hours.'],
      ['Make the room the booth; skip the pop-up shelter',
        'The largest front is 34-5/16" x 41-7/8" and 10 doors are 41-7/8" tall. A 5x5 shelter is filled by one tall door plus gun standoff, dropping batch size to ~3 and pushing 32 sessions to ~112 (about 47 hours). A poly-sheeted spare room gives you a 4x8 rack with room to walk, for less than the shelter costs.'],
      ['Only the last coat has to be clean',
        'Nibs in primer and coat 1 sand out. You do not need a clean shop for months — you need one clean session per batch. Four batches, four clean sessions.'],
      ['Dust control, highest value first',
        'Never cut and spray the same room on the same day (a second room makes this moot). Vacuum, never sweep — sweeping re-suspends everything. Mist the floor before spraying. Filter the air 30-60 min beforehand with a box fan and MERV-13 filters, then shut it off and let it settle.'],
      ['Airflow: unidirectional good, turbulent bad',
        'A gentle cross-draft out a window with a filtered makeup-air opening is exactly what a real booth does. A box fan pointed at a wet door flashes the surface and gives you dry spray and orange peel.'],
      ['Spraying inside a house',
        'Seal the HVAC supply AND return registers in that room — overspray into the return is overspray in every duct in the house. Respirator with P100 plus organic vapour; waterborne alkyd is low-VOC, not no-VOC. Poly the floor, especially over carpet. Keep the door shut and the exhaust running while coats off-gas.'],
      ['Temperature and humidity',
        'Waterborne wants 65-75F and under ~70% RH. An unheated garage below ~55F will not let it level or cure; it stays soft and prints when you stack fronts. A conditioned interior room solves this outright.'],
      ['The inverted risk indoors',
        'Winter indoor RH often drops below 25-30%, and waterborne flashes too fast at that humidity: dry spray, poor levelling, lap marks where the wet edge died. Run a humidifier to 40-45% or add a flow extender.'],
      ['Spray flat, not hanging',
        'Vertical sags across 41 doors cost more than nibs do. Flat does mean falling dust lands on the wet face, which is why the dust rules above matter. Painter pyramids or screws in the back face.'],
      ['Tack off with damp microfiber',
        'Not a wax-based tack cloth — those contaminate waterborne and give you fisheyes.'],
      ['Accept some nibs',
        'Cured, a nib file or 1500-grit and a buff fixes one in 30 seconds. Chasing zero costs more than the defects.'],
    ],
  },
  {
    id: 'hardware-timing',
    title: 'Hardware: bench or after install',
    lede: 'Anything at a fixed position on a single part goes on the bench. Anything adjusted relative to a neighbour waits for install.',
    rows: [
      ['On the bench, before install',
        'All shelf-pin holes (while panels are flat, before assembly). All levelers. All cabinet-side slide members. All drawer lock devices. All hinge cups bored and arms on the doors. All hinge mounting plates on the cabinet sides. All pull holes drilled. Susan hardware, minus the shelves.'],
      ['After install, deliberately: the doors',
        'Euro hinges have 3-way adjustment precisely because the final reveals depend on where the boxes actually landed relative to each other. You cannot set 1/8" between fronts and 1/16" top and bottom until the neighbours are fixed. Hang early and you will re-adjust all 28 anyway — and 28 freshly sprayed fronts riding on the boxes through an install is a lot of exposure for the finish.'],
      ['After install: drawers and pulls',
        'Boxes rack a hair when shimmed and screwed to a ledger, and undermount slides care. Test-fit on the bench, pull the drawers for the install, re-adjust after. Pulls are 30 minutes with a screwdriver at the very end; mounted earlier they just get knocked.'],
      ['All boring and drilling happens BEFORE spraying',
        'Drilling a 35mm cup or a pull hole through cured finish chips the edge of the hole and you will see it. Order: build front, drill cups and pull holes, sand, spray, hang. Nothing inside a cup or a pull hole needs finish.'],
      ['Get a hinge jig',
        'A 35mm Forstner freehand in 3/4" stock, 76 times, will blow out the face on some of them — and a blown-out cup on a finished door is a new door. A self-centering jig is about $40.'],
      ['Two pulls on the wide drawer fronts',
        '47 pulls for 41 fronts: the 6 wide drawer fronts at 34-5/16" take two each. Worth knowing before you set up the drilling jig, since they are the only ones with a different layout.'],
    ],
  },
  {
    id: 'pace',
    title: 'Pacing: what weekday evenings are worth',
    lede: 'Short blocks pay a setup tax. Match the work to the block and the tax mostly disappears.',
    rows: [
      ['The setup tax',
        'Roughly 20 minutes each end. A 2-hour block yields ~80 productive minutes (33% tax); a 7-hour weekend day pays it once (~10%). 14 weekend hours plus 10 weekday hours is 24 nominal but about 19.3 effective.'],
      ['What it buys',
        'Weekends only is 18-30 weeks. Adding 2 hours a weekday brings it to about 12-20 weeks — roughly a third off.'],
      ['Weekday evenings are nearly ideal for finishing',
        'One coat per evening is exactly the rhythm a 4-6 hour recoat window wants. Same for the five one-hour oil coats, shelf-pin drilling, edge banding, hardware mounting, and dry-fitting. A permanent spray room drops the tax on this work to almost nothing.'],
      ['Weekday evenings are nearly worthless for cutting',
        'Sheet breakdown, multi-part glue-ups with an open-time clock, and spraying a whole batch for consistency all want long sessions. Forcing them into evenings turns the 33% tax into 50%.'],
      ['What extra hours cannot fix',
        'The 15-day oil cure is calendar time on the critical path. Roughly the last 20 of the 46 planned days are waiting and subcontractor time, and no amount of labour compresses them.'],
      ['Where the finishing float is',
        'finish-fronts is not on the critical path — it finishes around day 26 and the backsplash does not need fronts hung until about day 41, so it carries roughly 13 days of float. A dedicated spray room buys quality and removes the cut-versus-spray conflict; it does not pull in the finish date.'],
    ],
  },
];

export const NOTE_SOURCES = [
  { label: 'John Boos — Butcher Block Countertop Installation Instructions (manufacturer)',
    url: 'https://cdn.restaurantsupply.com/pdf/J/B/C/JBC-KCT-INSTALLATION.PDF',
    covers: 'Acclimation on 2x4s with air to both faces. #10 pan-head screws up through a 3/8" expansion hole with a broad flat washer, snug not tight. Use as few fasteners as will do the job. No adhesive or silicone to hold the top down. Joints not glued.' },
  { label: 'Grothouse Lumber — Installation & Care Guide for Wood Surfaces (manufacturer)',
    url: 'https://www.glumber.com/Files/Care-Installation-Brochure-Durata2010word97.pdf',
    covers: 'Holes 3/8" larger than the screw, with large washers, so the top can move. Cracks attributed to improper installation and to glue. Warping attributed to moisture imbalance between top and bottom. New cuts must be sealed. Tile grout against wood must be flexible.' },
  { label: 'Counter-Form — Slab / Installation Addendum (fabricator)',
    url: 'https://counter-form.com/wp-content/uploads/2022/03/CF-SLAB-2023-IA.pdf',
    covers: 'Sink cutout edge grain must be sealed whether the sink is drop-in or undermount. Mitres treated with the same oil as the top. Three options for a mitre joint: silicone (flexible), white glue (rigid), or nothing.' },
  { label: 'Grothouse — Wood Countertop and Butcher Block Specification Guide (manufacturer)',
    url: 'https://www.glumber.com/Files/Grothouse-Specification-Guide.pdf',
    covers: 'Tops fabricated at 6-8% moisture content. Draw bolts (mitre bolts) seated in routed dog-bone pockets under the seam for inside corners and long runs. Expansion allowance scales with the size of the surface.' },
  { label: 'Armani Fine Woodworking — Installation & Care (fabricator)',
    url: 'https://www.armanifinewoodworking.com/installation-care/',
    covers: 'Rule-of-thumb seasonal movement of up to 1/4" across a 24" top, and the warning that rigid fastening contributes to cracking, splitting, warping and joint stress.' },
  { label: 'USDA Forest Service, Forest Products Laboratory — Wood Handbook, FPL-GTR-282 (2021)',
    url: 'https://research.fs.usda.gov/treesearch/62200',
    covers: 'Hard maple dimensional change coefficients: 0.00353 tangential, 0.00165 radial, per percent change in moisture content. These are the numbers behind the movement estimate.' },
];

/**
 * Places this planner is knowingly incomplete, as Issues-tab entries.
 *
 * These are notes, not applied fixes. Every number in the estimate and the
 * cut lists is unchanged — each entry says what to change if you want it
 * reflected in the totals.
 *
 * opts.lumber     the plan's lumber tally, for what the estimate actually buys
 * opts.prototype  the prototype plan, for its own share of that lumber
 * opts.materials  the material catalog, for labels and prices
 * opts.endPanels  the finished end panels, which add thickness outside a run
 */
export function plannerGaps(kitchen, countertop, std, opts = {}) {
  const gaps = [];
  const runs = countertop?.runs || [];
  const g = countertop?.geometry || {};
  const thickness = std?.counterThickness ?? 1.5;
  const r2 = (n) => Math.round(n * 100) / 100;

  // --- Oil area: back edges and joint faces are not in edgeSqFt.
  // surfaces.mjs counts the front edge of each run, its finished ends, and the
  // sink cutout walls. It does not count the back edge or the faces either
  // side of a joint, and both get oiled.
  const backEdgeSqFt = r2(runs.reduce((a, r) => a + (r.length || 0) * thickness, 0) / 144);

  // A run end that lands on an inside corner meets another run's end there.
  // Two such ends make one corner joint.
  const walls = new Map((kitchen?.walls || []).map((w) => [w.id, w]));
  let endsOnCorners = 0;
  for (const run of runs) {
    const w = walls.get(run.wall);
    if (!w) continue;
    const start = run.start ?? 0;
    const end = start + (run.length || 0);
    if (w.insideCornerAtStart && Math.abs(start) < 0.5) endsOnCorners += 1;
    if (w.insideCornerAtEnd && Math.abs(end - (w.length || 0)) < 0.5) endsOnCorners += 1;
  }
  const cornerJoints = Math.floor(endsOnCorners / 2);
  const totalJoints = cornerJoints + (g.totalSeams || 0);
  const depth = runs[0]?.depth ?? std?.counterDepth ?? 25;
  const jointFaceSqFt = r2((totalJoints * 2 * depth * thickness) / 144);

  if (backEdgeSqFt || jointFaceSqFt) {
    gaps.push({
      severity: 'warning', scope: 'countertop', blocking: false,
      message: `Oil area is low by about ${r2(backEdgeSqFt + jointFaceSqFt)} sq ft: edgeSqFt counts front edges, finished ends and cutout walls, but not the back edges (${backEdgeSqFt} sq ft) or the ${totalJoints * 2} joint mating faces (${jointFaceSqFt} sq ft). All of them get oiled, and none is reachable after install.`,
      fix: 'Buy one extra quart of tung oil regardless — coats are 3 days apart and running short mid-schedule costs a window. To put it in the estimate, add both to the edge area in surfaces.mjs. See Build notes → Which butcher block faces get finished.',
    });
  }

  // --- Joint count: totalSeams is within-run only.
  if (cornerJoints) {
    gaps.push({
      severity: 'info', scope: 'countertop',
      message: `${totalJoints} butt joints need draw bolts, not ${g.totalSeams || 0}: ${g.totalSeams || 0} within-run seam${(g.totalSeams || 0) === 1 ? '' : 's'} plus ${cornerJoints} inside corner${cornerJoints === 1 ? '' : 's'}. totalSeams counts only within-run seams.`,
      fix: `Buy ${totalJoints * 3} countertop draw bolts (3 per joint). End-grain butt joints are bolted and sealed, never glued. See Build notes → The counter joints.`,
    });
  }

  // --- Countertop fastening and seam hardware is absent from the catalog.
  const clips = Math.ceil((g.linearFt || 0) * 12 / 24) * 2;
  gaps.push({
    severity: 'warning', scope: 'countertop', blocking: false,
    message: `Countertop install hardware is not in the hardware tally or the estimate: ${totalJoints * 3} draw bolts, about ${clips} figure-8 clips or oversized-hole washers for ${g.linearFt || 0} linear ft of top, and sink sealant. The install step calls for figure-8 clips by name.`,
    fix: 'About $60-80 total. Trivial money, but all three are install-day items and a missing draw bolt means the seam does not close.',
  });

  // --- Seam placement is driven by slab yield, not by what is under it.
  for (const a of (countertop?.assignments || [])) {
    if (!a.seams) continue;
    const run = runs.find((r) => r.id === a.run);
    const cabs = (kitchen?.cabinets || [])
      .filter((c) => c.wall === run?.wall && c.type !== 'wall')
      .map((c) => (c.position ?? 0) + (c.width ?? 0))
      .sort((x, y) => x - y);
    gaps.push({
      severity: 'info', scope: 'countertop',
      message: `${a.run}: the seam position comes from slab yield, not from what is under it. A seam mid-span of a drawer bank has nothing beneath it — a base box top is only two 4" stretchers, front and back.`,
      fix: cabs.length
        ? `Land it on a cabinet partition instead. Partitions on this wall: ${cabs.map((p) => `${p}"`).join(', ')}. See Build notes → The counter joints for a same-cost slab plan that does it.`
        : 'Land it on a cabinet partition instead.',
    });
  }

  // --- The tile-to-wood joint moves. Rigid grout there cracks.
  if ((kitchen?.backsplashAreas || []).length) {
    gaps.push({
      severity: 'warning', scope: 'backsplash', blocking: false,
      message: 'The backsplash sits on a solid wood top that moves seasonally. Grothouse: "Grout adhered to wood countertops will fail and crack unless a flexible grout is used." Nothing in the backsplash takeoff or the quote scope says so.',
      fix: 'Specify a flexible grout or a colour-matched caulk joint where tile meets the butcher block, and put it in writing before the tile sub quotes. It is their line item, not yours, but it is your counter that moves.',
    });
  }

  // --- Dishwasher: one-sided heat and steam on a 25" slab.
  const dw = (kitchen?.appliances || []).find((a) => a.kind === 'dishwasher');
  if (dw && (std?.tungOilBothFacesCoats ?? 1) < 2) {
    gaps.push({
      severity: 'info', scope: 'countertop',
      message: `tungOilBothFacesCoats is ${std.tungOilBothFacesCoats}, so the underside gets only the flood coat. That is fine everywhere except over ${dw.id} (${dw.wall} ${dw.position}"-${(dw.position ?? 0) + (dw.width ?? 0)}"), where sustained one-sided heat and steam on a ${depth}"-wide slab is a classic cause of cupping.`,
      fix: 'Give that patch 2-3 coats and fit a moisture barrier — foil-faced flashing or the shield most dishwashers ship with — to the underside above the appliance. Fabricators treat this as a requirement, not a nicety: a dishwasher under a wood top needs a barrier against rising heat and steam. About $5 of oil, and the likeliest place this counter fails in year three.',
    });
  }

  // --- Hardwood is priced as rough lumber, but nothing in the plan surfaces it.
  // The $/bf in the catalog is a rough-lumber price and the waste factor is a
  // rough-to-S4S allowance, yet the tool list has no jointer and no planer.
  const tallies = opts.lumber || {};
  const catalog = opts.materials?.lumber || {};
  const protoLumber = opts.prototype?.lumber || {};
  const roughKeys = Object.keys(tallies).filter((k) => /rough/i.test(catalog[k]?.label || ''));
  const thick = std?.doorThickness ?? 0.75;

  // The prototype may already buy surfaced stock; the kitchen is the part
  // still exposed, and it is the part big enough to have options.
  const protoSurfacedBf = Object.values(protoLumber)
    .filter((v) => v.surfaced).reduce((a, v) => a + (v.purchaseBf || 0), 0);
  const protoRoughBf = roughKeys.reduce((a, k) => a + (protoLumber[k]?.purchaseBf || 0), 0);

  if (roughKeys.length) {
    const planBf = roughKeys.reduce((a, k) => a + (tallies[k].purchaseBf || 0), 0);
    const planCost = r2(roughKeys.reduce((a, k) => a + (tallies[k].purchaseBf || 0) * (catalog[k].price || 0), 0));
    const wastePct = Math.round((std?.hardwoodWasteFactor ?? 0.35) * 100);

    // Price the same kitchen out of the surfaced stock the catalog already
    // carries, so the alternative is a number rather than a percentage.
    let s4sLine = '';
    const s4sTotal = roughKeys.reduce((a, k) => {
      const alt = catalog[catalog[k]?.surfacedAlternative];
      if (!alt) return a;
      const bf = Math.ceil((tallies[k].netBf || 0) * (1 + (alt.wasteFactor ?? 0.15)));
      return a + bf * (alt.price || 0);
    }, 0);
    if (s4sTotal) {
      const delta = r2(s4sTotal - planCost);
      s4sLine = ` Buying it all S4S instead, at the catalog's own surfaced price, comes to $${r2(s4sTotal)} — $${Math.abs(delta)} ${delta >= 0 ? 'more' : 'less'} than rough, and no machines. That is the comparison the prototype has already made on a small scale.`;
    }

    const protoLine = protoRoughBf
      ? ` The prototype adds ${protoRoughBf} bf of the same rough stock.`
      : protoSurfacedBf
        ? ` The prototype is already out of this — it buys its ${protoSurfacedBf} bf surfaced, because at that size no yard's milling minimum would take the job anyway.`
        : '';

    gaps.push({
      severity: 'warning', scope: 'prices', blocking: false,
      message: `Hardwood for the kitchen is priced as rough stock — ${planBf} bf at $${planCost} — and carries a ${wastePct}% rough-to-S4S waste factor. Nothing in the plan surfaces it: the tool list has no jointer and no planer, so the estimate quietly assumes somebody else mills the lumber.${protoLine}`,
      fix: `Three ways to close it. Order it S2S to ${fmtIn(thick)}" and straight-line ripped one edge, typically +$0.40-0.75/bf, about $${Math.round(planBf * 0.4)}-${Math.round(planBf * 0.75)} on this order — say the thickness out loud, 4/4 S2S comes off at 13/16" by default. Put a 6" jointer and a 13" planer, $750-1,100, in the tool budget. Or buy surfaced and skip milling entirely.${s4sLine} At ${planBf} bf the kitchen clears every yard's 20-50 bf milling minimum, so unlike the prototype it genuinely has all three.`,
    });
  }

  // --- The build order never mills the lumber to thickness and width.
  // Frame members only. A flat drawer front is solid stock too and needs the
  // same surfacing, but it is never coped — listing its width among the rip
  // widths "before the first cope is cut" would be a sentence that is wrong
  // about the one part it names.
  const isFrameWidth = (p) => !/flat panel/i.test(p.part || '');
  const stripWidths = [...new Set(Object.values(tallies)
    .flatMap((v) => (v.parts || []).filter(isFrameWidth).map((p) => p.width)))].sort((a, b) => a - b);
  const slabWidths = [...new Set(Object.values(tallies)
    .flatMap((v) => (v.parts || []).filter((p) => !isFrameWidth(p)).map((p) => p.width)))].sort((a, b) => a - b);
  if (stripWidths.length) {
    const planPieces = Object.values(tallies).reduce((a, v) => a + (v.pieces || 0), 0);
    // Only unsurfaced stock needs the step. Surfaced boards arrive flat,
    // straight and at thickness, so they go from the rack to the rip fence.
    const roughProto = Object.values(protoLumber).filter((v) => !v.surfaced);
    const surfacedProto = Object.values(protoLumber).filter((v) => v.surfaced);
    const protoPieces = roughProto.reduce((a, v) => a + (v.pieces || 0), 0);
    const protoStrips = new Map();
    for (const v of surfacedProto) {
      for (const pt of v.parts || []) protoStrips.set(pt.width, (protoStrips.get(pt.width) || 0) + pt.qty * pt.length);
    }
    const stripList = [...protoStrips].sort((a, b) => a[0] - b[0]).map(([w, l]) => `${fmtIn(l)}" of ${fmtIn(w)}"`).join(' and ');
    const finishedDepth = (std?.baseBoxDepth ?? 23.25) + thick;
    const protoClause = protoPieces
      ? ` and the prototype's ${protoPieces}`
      : surfacedProto.length
        ? ''
        : '';
    // Name the boards the plan actually buys, not a remembered figure: the
    // order is chosen by planBoards and it moves when the parts move.
    const protoPlan = Object.values(opts.prototype?.boardPlans || {})[0];
    const protoBest = protoPlan?.best;
    const protoOrder = protoPlan?.onHand?.ok
      ? `the ${protoPlan.onHand.boards.map((b) => b.label.replace(/ \(on hand\)$/, '')).join(' and the ')} already in the shop`
      : protoBest
        ? `the ${protoBest.boards} × ${protoBest.lengthFt}-ft ${protoBest.nominal}${protoBest.boards === 1 ? '' : 's'} the order buys`
        : 'surfaced boards';
    const protoNote = !protoPieces && stripList
      ? ` The prototype is already exempt: its frames are surfaced stock, ${stripList} of strip ripped off ${protoOrder} with no milling at all — which also means it will NOT prove this step for you.`
      : '';
    gaps.push({
      severity: 'warning', scope: 'cut list', blocking: false,
      message: `No step mills the lumber. The build order goes from the carcass straight to building the fronts, but the ${planPieces} kitchen frame parts${protoClause} have to be surfaced to a dead-consistent ${fmtIn(thick)}" and ripped to ${stripWidths.map((w) => `${fmtIn(w)}"`).join(' and ')} before the first cope is cut. A cope-and-stick set is shimmed for one stock thickness; parts that vary do not line up at the shoulder.${slabWidths.length ? ` The flat drawer fronts want the same surfacing at ${slabWidths.map((w) => `${fmtIn(w)}"`).join(' and ')} wide, and they are the one solid part that never goes near the cope — but an unbroken painted face shows a milling mark the way no rail does.` : ''}${protoNote}`,
      fix: `Add it ahead of the fronts: face-joint, plane to ${fmtIn(thick)}", rip to width, crosscut about 1" long, then trim to final length. Hold ${fmtIn(thick)}" exactly — ${fmtIn(std?.baseBoxDepth ?? 23.25)}" box + ${fmtIn(thick)}" door + ${fmtIn(std?.counterOverhang ?? 1)}" overhang = ${fmtIn(finishedDepth + (std?.counterOverhang ?? 1))}", the full slab width, so 13/16" frames cost you 1/16" of front overhang and there is no wider slab to buy it back from.`,
    });
  }

  // --- Every screw is hidden on the kitchen boxes, and not on the prototype.
  // The scheme drives carcass screws through the face of a side, which is
  // invisible on a box whose ends are panelled, covered by a neighbour or
  // buried against a wall — and plainly visible on the one piece in the whole
  // project that stands free with both ends showing.
  const fast = opts.fasteners;
  if (fast?.visible?.length) {
    gaps.push({
      severity: 'error', scope: 'cut list', blocking: true,
      message: `${fast.visible.length} cabinet end(s) open to the room with no panel over them, so the carcass screws in those sides would show: ${fast.visible.join('; ')}.`,
      fix: 'Every end the room can see has to carry an applied finished end panel — that panel is what hides the fastening. See Build notes → Fastening the carcass.',
    });
  }
  // Only a problem while something is still driven through those two sides.
  // Housing the stretchers took it to zero, so this stays quiet unless the
  // joinery changes back.
  const protoCab = opts.prototype?.cabinet;
  const protoSideScrews = opts.prototype?.fasteners?.sideFaceScrews ?? 0;
  if (protoSideScrews > 0 && protoCab?.exposedEnds
      && !(opts.prototype?.parts || []).some((p) => /Finished end panel/.test(p.part))) {
    const n = protoSideScrews;
    gaps.push({
      severity: 'warning', scope: 'prototype', blocking: false,
      message: `The prototype stands free with both ends showing and no applied end panel on either one, so it is the single piece in the project where the carcass fastening does NOT hide. The stopped dados already took this from 14 heads to ${n}: the bottom is housed and glued, and what is left is the stretcher screws, high on the outside of both sides. Nineteen kitchen boxes cover them with a panel, a neighbour or a wall. This one covers nothing.`,
      fix: `Three ways out, and they decide different things. Give the prototype two applied end panels and it becomes a true stand-in for a run-end box, at the cost of 2 panels of door ply. Dado the stretchers into the sides as well and the count goes to zero — ${n} more stopped dados on this one box, and it tells you whether you want that on all nineteen. Or accept ${n} heads on a test piece and keep the kitchen scheme intact. See Build notes → Fastening the carcass.`,
    });
  }

  // --- Finished end panels are paid for out of the boxes they sit on.
  const panels = opts.endPanels || [];
  if (panels.length) {
    const cabById = Object.fromEntries((kitchen?.cabinets || []).map((c) => [c.id, c]));
    const panelT = std?.caseThickness ?? 0.75;
    const byCab = new Map();
    for (const panel of panels) byCab.set(panel.cabinet, (byCab.get(panel.cabinet) || 0) + 1);
    const cuts = [...byCab].map(([id, n]) => {
      const w = cabById[id]?.width ?? 0;
      return { id, n, from: w, to: r2(w - n * panelT) };
    }).filter((c) => c.from);
    if (cuts.length) {
      gaps.push({
        severity: 'info', scope: 'cut list',
        message: `${cuts.length} boxes are cut narrower than their declared width to pay for ${panels.length} finished end panels: ${cuts.map((c) => `${c.id} ${fmtIn(c.from)}" → ${fmtIn(c.to)}"${c.n > 1 ? ` (${c.n} panels)` : ''}`).join(', ')}. Their doors and drawer fronts are redrawn to the cut width, and every appliance slot and wall-to-wall run length comes out unchanged.`,
        fix: `Nothing to do — this is how the panels are paid for, and it is the right way round: an appliance bay is sized by the appliance, so 3/4" can never come out of the slot. If you want one of these boxes at its declared width instead, that end loses its panel.`,
      });
    }
  }

  // --- Tools are not a line item anywhere.
  gaps.push({
    severity: 'info', scope: 'prices',
    message: 'The estimate contains no tools. Sprayer, track saw or sheet-cutting setup, router table, cope-and-stick set, 18-gauge brad nailer, hinge jig and 35mm Forstner, long clamps, random orbit sander, and a digital caliper — the build list says to caliper stock in four places and a tape will not read 15/32" against 1/2".',
    fix: 'Budget $1,500-4,000 on top of the estimate depending on what you already own; the caliper is $20-30 of that and is the one you cannot substitute, and the brad nailer is $150-200 and is what every cabinet back on the job now depends on. See Build notes → First-time woodworker.',
  });

  return gaps;
}
