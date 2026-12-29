// Turning a cut list into boards you can actually ask for at the counter.
//
// Board feet are how lumber is PRICED. They are not how it is SOLD: a yard
// hands you boards of a fixed nominal width, and whether an order is cheap or
// wasteful depends on how the strips you need rip out of that width. A part
// list wanting 2 1/4" strips gets one strip out of a 1x4 and three out of a
// 1x8, and the board-foot figure cannot see the difference.
//
// So: group the parts by the strip width they need, enumerate every rip
// pattern that fits across each board on offer, and find the fewest boards
// that cover the lengths. Then compare board widths on total cost, because
// that comparison is the whole point and it is invisible in board feet.
//
// Choosing the board is only half of it. The other half is margin: how much
// room a given board leaves for a knot, a blown cope, or a rip that wanders.
// Linear inches left over is a misleading way to count that, so stripMargin
// packs the real parts into the real strips and reports what is left in whole
// spare PARTS — which is the unit a mistake is actually paid for in.

import { STANDARDS } from './defaults.mjs';
import { fmtIn } from './frac.mjs';

export const CROSSCUT_PAD = 1;      // inches added per part, cut long then trimmed
const r2 = (v) => Math.round(v * 100) / 100;

/** Linear inches of each strip width a parts list needs. */
export function stripRequirement(parts, pad = CROSSCUT_PAD) {
  const need = new Map();
  for (const p of parts) {
    need.set(p.width, r2((need.get(p.width) || 0) + (p.length + pad) * p.qty));
  }
  return [...need.entries()].sort((a, b) => b[0] - a[0]);
}

/** Width a rip pattern consumes: the strips, plus a kerf between each pair. */
export function patternWidth(counts, widths, kerf) {
  const strips = counts.reduce((a, c) => a + c, 0);
  if (!strips) return 0;
  return counts.reduce((a, c, i) => a + c * widths[i], 0) + (strips - 1) * kerf;
}

/**
 * Every way to rip a board of `usable` width into the given strip widths.
 * Returns arrays of counts parallel to `widths`, dominated patterns included —
 * a board ripped entirely to one width is often the right answer.
 *
 * `usable` should already have the width reserve taken off it: a pattern that
 * fits only on a board at its exact nominal width is not a pattern, it is a
 * wish.
 */
export function ripPatterns(usable, widths, kerf) {
  const out = [];
  const counts = widths.map(() => 0);
  (function rec(i) {
    if (i === widths.length) {
      if (counts.some((c) => c > 0) && patternWidth(counts, widths, kerf) <= usable + 1e-9) {
        out.push([...counts]);
      }
      return;
    }
    for (let n = 0; ; n++) {
      counts[i] = n;
      if (patternWidth(counts, widths, kerf) > usable + 1e-9) break;
      rec(i + 1);
    }
    counts[i] = 0;
  })(0);
  return out;
}

/**
 * Fewest boards of one size that cover the requirement — and, among the ways
 * to do it in that many boards, the one that leaves the most room for error.
 *
 * Minimum board count is the easy half. The half that matters in the shop is
 * which rip pattern you use once you have bought it: a 1x10 can be cut three
 * wide strips and one narrow, or two and two, for the same money, and those
 * are very different amounts of insurance.
 *
 * Margin is scored in whole spare PARTS, not in spare inches, and on the
 * WORST-off width rather than the total. Inches lie here: three wide strips
 * and one narrow looks better on linear footage than two and two, and is
 * worse in the shop, because the spare inches pile onto the width that
 * already had enough while the narrow strip still has room for exactly one
 * mistake. A spare is only a spare if a whole part fits in it.
 */
function fewestBoards(need, patterns, boardLength, parts, std, maxBoards = 12) {
  const widths = need.map(([w]) => w);
  const want = need.map(([, lin]) => lin);
  const EVAL_CAP = 50000;

  const score = (pick) => {
    const strips = widths.map((_, i) => pick.reduce((a, p) => a + p[i], 0));
    const got = strips.map((n) => n * boardLength);
    if (!want.every((v, i) => got[i] >= v - 1e-9)) return null;
    const margins = widths.map((w, i) => stripMargin(parts, w, strips[i], boardLength, std));
    if (margins.some((m) => m && m.unplaced > 0)) return null;   // does not really fit
    const spares = margins.filter(Boolean).map((m) => m.spareLongest);
    return {
      worst: spares.length ? Math.min(...spares) : 0,
      total: spares.reduce((a, v) => a + v, 0),
    };
  };

  for (let n = 1; n <= maxBoards; n++) {
    let best = null;
    let evals = 0;
    const pick = [];
    (function rec(start) {
      if (evals > EVAL_CAP) return;
      if (pick.length === n) {
        evals++;
        const sc = score(pick);
        if (sc && (!best || sc.worst > best.sc.worst
          || (sc.worst === best.sc.worst && sc.total > best.sc.total))) {
          best = { pick: [...pick], sc };
        }
        return;
      }
      for (let i = start; i < patterns.length; i++) {
        pick.push(patterns[i]);
        rec(i);
        pick.pop();
      }
    })(0);
    if (best) return best.pick;
  }
  return null;
}

/**
 * How much room for error a strip supply really leaves, counted in parts.
 *
 * Linear inches left over is the wrong unit: 30" of spare strip is a whole
 * spare rail or most of a wasted one depending on the part. So pack the real
 * parts into the real strips, longest first, and then ask how many more
 * copies of the longest part of that width would still fit. That number is
 * what decides whether a knot or a blown cope costs you a trip back.
 */
export function stripMargin(parts, width, strips, stripLength, std) {
  const mine = parts.filter((p) => p.width === width)
    .flatMap((p) => Array.from({ length: p.qty }, () => ({ part: p.part, len: p.length })))
    .sort((a, b) => b.len - a.len);
  if (!mine.length || !strips) return null;
  const trim = std.boardEndTrim ?? 1;
  const kerf = std.kerf;
  const cap = stripLength - trim;
  const bins = Array.from({ length: strips }, () => cap);
  const unplaced = [];
  for (const piece of mine) {                       // first-fit-decreasing
    const i = bins.findIndex((free) => free >= piece.len + kerf - 1e-9);
    if (i < 0) { unplaced.push(piece); continue; }
    bins[i] -= piece.len + kerf;
  }
  const longest = mine[0];
  let spare = 0;
  const free = [...bins];
  for (;;) {
    const i = free.findIndex((f) => f >= longest.len + kerf - 1e-9);
    if (i < 0) break;
    free[i] -= longest.len + kerf;
    spare++;
  }
  return {
    width,
    strips,
    parts: mine.length,
    unplaced: unplaced.length,
    freeInches: r2(bins.reduce((a, b) => a + b, 0)),
    longestPart: longest.part,
    longestLen: longest.len,
    spareLongest: spare,
  };
}

/**
 * Plan a lumber purchase as boards.
 *
 * `stock` is a list of { nominal, actualWidth, pricePerLf } plus either
 * lengthIn or lengthsIn — each length is costed as its own option, because
 * length changes what fits as much as width does and the answer is rarely
 * "the longest". One size and length is chosen for the whole order — nobody
 * walks out of a lumberyard with a mixed bundle to save a dollar on one
 * cabinet — but individual boards in that bundle may be ripped differently.
 *
 * Returns the cheapest option plus every option costed, so the drawing can
 * show why the obvious board is the wrong one.
 */
export function planBoards(parts, stock, std = STANDARDS, opts = {}) {
  const need = stripRequirement(parts);
  if (!need.length || !stock?.length) return null;
  const widths = need.map(([w]) => w);
  const kerf = std.kerf;

  // Expand each stock entry into one option per length on the rack.
  const sizes = stock.flatMap((b) => (b.lengthsIn || [b.lengthIn])
    .map((lengthIn) => ({ ...b, lengthIn, lengthFt: Math.round(lengthIn / 12) })));

  const options = [];
  for (const b of sizes) {
    const reserve = std.boardWidthReserve ?? 0;
    const patterns = ripPatterns(b.actualWidth - reserve, widths, kerf);
    const usable = patterns.filter((p) => p.some((c) => c > 0));
    if (!usable.length) {
      options.push({ ...b, feasible: false,
        why: `nothing fits: the narrowest strip wanted is ${Math.min(...widths)}" and the board is only ${b.actualWidth}" wide` });
      continue;
    }
    const chosen = fewestBoards(need, usable, b.lengthIn, parts, std);
    if (!chosen) {
      options.push({ ...b, feasible: false, why: 'would take more boards than makes sense' });
      continue;
    }
    // Collapse identical patterns so the rip plan reads as instructions.
    const rips = [];
    for (const p of chosen) {
      const label = widths.map((w, i) => (p[i] ? `${p[i]} × ${fmtIn(w)}"` : null)).filter(Boolean).join(' + ');
      const hit = rips.find((r) => r.label === label);
      if (hit) hit.boards += 1; else rips.push({ label, boards: 1, counts: p });
    }
    const supplied = widths.map((_, i) => chosen.reduce((a, p) => a + p[i], 0) * b.lengthIn);
    const leftover = widths.map((w, i) => ({ width: w, inches: r2(supplied[i] - need[i][1]) }))
      .filter((l) => l.inches > 0.5);
    // Widest rip pattern used, so spare width is the worst case across boards.
    const widestUse = Math.max(...chosen.map((p) => patternWidth(p, widths, kerf)));
    // Margin, per strip width, in whole spare parts.
    const margin = widths.map((w, i) => stripMargin(
      parts, w, chosen.reduce((a, p) => a + p[i], 0), b.lengthIn, std)).filter(Boolean);
    const tightest = margin.length
      ? margin.reduce((a, m) => (m.spareLongest < a.spareLongest ? m : a))
      : null;
    options.push({
      ...b,
      feasible: true,
      boards: chosen.length,
      lf: r2((chosen.length * b.lengthIn) / 12),
      cost: r2(((chosen.length * b.lengthIn) / 12) * b.pricePerLf),
      rips,
      leftover,
      margin,
      tightest,
      // Spare width left across the board after the rips — room for a board
      // that comes in narrow, or one rip that wanders.
      spareWidth: r2(b.actualWidth - widestUse),
      widthYield: Math.round((widestUse / b.actualWidth) * 100),
    });
  }

  const feasible = options.filter((o) => o.feasible).sort((a, b) => a.cost - b.cost || a.boards - b.boards);
  if (!feasible.length) return { need, options, best: null };

  // Cheapest is not the recommendation if it leaves no room for error. An
  // order that only works when every cut is perfect is not an order, it is a
  // bet — so nothing below the floor is ever recommended. Zero-margin options
  // stay in the table, costed, so the saving is visible and declined on
  // purpose rather than by accident.
  const floor = std.boardMinSpareParts ?? 1;
  const want = Math.max(floor, opts.minSpare ?? floor);
  const atLeast = (n) => feasible.filter((o) => (o.tightest?.spareLongest ?? 0) >= n);

  // Route A: one board size that meets the margin on its own.
  const single = atLeast(want)[0] || null;
  // Route B: the cheapest board that clears the floor, plus offcuts to top up
  // whichever strip widths are still short. Usually cheaper, because extra
  // margin on one width does not have to be bought as extra width on all.
  const base = atLeast(floor)[0] || feasible[0];
  const topUps = [];
  for (const m of base.margin) {
    const short = want - m.spareLongest;
    if (short <= 0) continue;
    const add = cheapestOffcut(m, short, sizes, std, kerf);
    if (add) topUps.push(add);
  }
  const comboCost = r2(base.cost + topUps.reduce((a, t) => a + t.cost, 0));
  const useCombo = topUps.length > 0 && (!single || comboCost < single.cost);

  const best = useCombo ? base : (single || base);
  const topUp = useCombo ? topUps : [];
  const total = r2(best.cost + topUp.reduce((a, t) => a + t.cost, 0));

  return {
    need,
    options,
    best,
    topUp,
    minSpare: want,
    total,
    // What the order actually leaves you, top-ups counted.
    margin: best.margin.map((m) => {
      const add = topUp.filter((t) => t.width === m.width).reduce((a, t) => a + t.adds, 0);
      return { ...m, spareLongest: m.spareLongest + add, toppedUp: add };
    }),
    // Where each part lands on each board, for the cutting diagram.
    cutPlan: boardCutPlan(parts, best, need, std),
    // Widths this model is pessimistic about. Everything here is planned
    // RIP-FIRST: a strip runs the whole length of the board, so a wide strip
    // reserves a whole board's length even when the only part that needs it
    // is short. A flat drawer front is exactly that part — 7" wide and 31"
    // long on a 72" board. In the shop you crosscut first and rip the
    // remainder narrow, which this planner cannot express, so the order it
    // gives for a wide short part is an upper bound and not a quantity.
    wideShort: need.filter(([w]) => best && w + (std.boardWidthReserve ?? 0) > best.actualWidth / 2)
      .map(([w]) => ({
        width: w,
        longest: Math.max(0, ...parts.filter((p) => p.width === w).map((p) => p.length)),
        inches: need.find(([x]) => x === w)[1],
      })),
    alternatives: feasible.filter((o) => o !== best),
    cheaper: feasible.filter((o) => o.cost < best.cost),
    rejectedSingle: useCombo ? single : null,
  };
}

/**
 * The cheapest short length of any stock, ripped entirely to one width, that
 * yields `count` more copies of a part.
 *
 * Buying margin as a whole wider or longer board buys it on every width at
 * once, which is the expensive way when only one width is short. An offcut
 * ripped to the width that is actually thin is almost always cheaper.
 */
function cheapestOffcut(margin, count, sizes, std, kerf) {
  const { width: w, longestLen: len, longestPart: part } = margin;
  const trim = std.boardEndTrim ?? 1;
  const reserve = std.boardWidthReserve ?? 0;
  let best = null;
  for (const b of sizes) {
    const perBoard = Math.floor((b.actualWidth - reserve + kerf) / (w + kerf));
    if (perBoard < 1) continue;
    for (let ft = 1; ft <= 10; ft++) {
      const fits = Math.floor(((ft * 12) - trim + kerf) / (len + kerf)) * perBoard;
      if (fits < count) continue;
      const cost = r2(ft * b.pricePerLf);
      if (!best || cost < best.cost) {
        best = { nominal: b.nominal, lengthFt: ft, lf: ft, cost, adds: fits, pricePerLf: b.pricePerLf,
                 strips: perBoard, width: w, part, quoted: b.quoted || null };
      }
      break;
    }
  }
  return best;
}

/**
 * Where every part actually lands on every board — the cutting diagram.
 *
 * planBoards answers which boards to buy and how to rip them; this answers the
 * next question, which is what to do at the saw. It repacks the parts with the
 * SAME first-fit-decreasing rule stripMargin scores with, so the drawing and
 * the "room for error" figure can never disagree: if the margin says two spare
 * rails, the diagram shows the hole they fit in.
 *
 * Two things the drawing has to carry that the tables cannot. The boardEndTrim
 * comes off ONE end of every strip before any part is crosscut, so every part
 * position on a board is measured from that trimmed end and not from the end
 * the board arrives with. And the leftover width below the last rip is waste —
 * drawn, because it is the board's margin for a rip that wanders and it is
 * invisible in board feet.
 */
export function boardCutPlan(parts, option, need, std = STANDARDS) {
  if (!option?.feasible || !option.rips?.length) return null;
  const widths = need.map(([w]) => w);
  const kerf = std.kerf;
  const trim = std.boardEndTrim ?? 1;
  const len = option.lengthIn;

  // The collapsed rip plan back out to one entry per physical board.
  const boards = option.rips.flatMap((r) => Array.from({ length: r.boards }, () => r.counts));

  // Pack each strip width once, across all the strips of that width the order
  // supplies, then hand the packed strips out to the boards in order.
  const queue = widths.map((w, i) => {
    const strips = boards.reduce((a, c) => a + (c[i] || 0), 0);
    const pieces = parts.filter((p) => p.width === w)
      .flatMap((p) => Array.from({ length: p.qty }, () => ({
        part: p.part, cabinet: p.cabinet, len: p.length,
        finLength: p.finLength, finWidth: p.finWidth,
      })))
      .sort((a, b) => b.len - a.len);
    const bins = Array.from({ length: strips }, () => ({ width: w, used: 0, pieces: [] }));
    const unplaced = [];
    for (const piece of pieces) {
      const bin = bins.find((b) => len - trim - b.used >= piece.len + kerf - 1e-9);
      if (!bin) { unplaced.push(piece); continue; }
      bin.pieces.push({ ...piece, start: r2(trim + bin.used) });
      bin.used = r2(bin.used + piece.len + kerf);
    }
    for (const b of bins) b.free = r2(len - trim - b.used);
    return { bins, unplaced };
  });

  const cursor = widths.map(() => 0);
  const laid = boards.map((counts, bi) => {
    const strips = [];
    let y = 0;
    widths.forEach((w, i) => {
      for (let n = 0; n < (counts[i] || 0); n++) {
        const bin = queue[i].bins[cursor[i]++];
        strips.push({ ...(bin || { width: w, pieces: [], free: r2(len - trim) }), y: r2(y) });
        y = r2(y + w + kerf);
      }
    });
    const used = strips.length ? r2(y - kerf) : 0;
    return { index: bi + 1, strips, usedWidth: used, spareWidth: r2(option.actualWidth - used) };
  });

  return {
    nominal: option.nominal,
    actualWidth: option.actualWidth,
    boardLength: len,
    lengthFt: option.lengthFt,
    trim,
    kerf,
    boards: laid,
    unplaced: queue.reduce((a, q) => a + q.unplaced.length, 0),
  };
}

/**
 * What the boards you ALREADY HAVE can do, and what is still missing.
 *
 * planBoards answers "what should I buy", which assumes you are starting from
 * an empty rack. That is the wrong question when there are boards in the shop
 * already, and the answer it gives is actively misleading: it will tell you to
 * buy two 8-ft 1x8s when a 9-footer and a 1x4 you own already cover the job.
 *
 * It also models the one cut planBoards cannot. planBoards is RIP-FIRST — a
 * strip runs the whole length of the board — which is right for rails and
 * stiles and badly wrong for a short wide part like a flat drawer front: a 7"
 * strip would reserve a whole board's length for a 31" part. Here a part whose
 * width is more than half the board is a BLOCK: crosscut off one end, and the
 * remainder of that same board still rips into narrow strips. That is what you
 * would actually do at the saw, and it is the difference between needing
 * another board and not.
 */
export function planFromStock(parts, boards, std = STANDARDS) {
  if (!boards?.length) return null;
  const kerf = std.kerf;
  const trim = std.boardEndTrim ?? 1;
  const reserve = std.boardWidthReserve ?? 0;
  const widest = Math.max(...boards.map((b) => b.actualWidth));

  const byWidth = new Map();
  for (const p of parts) {
    const list = byWidth.get(p.width) || byWidth.set(p.width, []).get(p.width);
    for (let i = 0; i < p.qty; i++) list.push({ part: p.part, cabinet: p.cabinet, len: p.length, width: p.width, finLength: p.finLength, finWidth: p.finWidth });
  }
  for (const list of byWidth.values()) list.sort((a, b) => b.len - a.len);

  // A part wider than half the widest board cannot share that board's width
  // with anything, so it is crosscut as a block rather than ripped as a strip.
  const isBlock = (w) => w + reserve > widest / 2;
  const blockWidths = [...byWidth.keys()].filter(isBlock).sort((a, b) => b - a);
  const stripWidths = [...byWidth.keys()].filter((w) => !isBlock(w)).sort((a, b) => b - a);

  // Blocks first, longest first, onto the narrowest board that can take one —
  // a block on the 1x4 is impossible and a block on the only wide board costs
  // you the strips you could have ripped from that length.
  const state = boards.map((b, i) => ({ ...b, index: i + 1, used: 0, blocks: [] }));
  const missing = [];
  for (const w of blockWidths) {
    for (const piece of byWidth.get(w)) {
      const fits = state
        .filter((b) => b.actualWidth >= w + reserve && b.lengthIn - b.used >= piece.len + trim + kerf)
        .sort((a, b) => (a.actualWidth - b.actualWidth) || (a.lengthIn - a.used) - (b.lengthIn - b.used));
      if (!fits.length) { missing.push(piece); continue; }
      const b = fits[0];
      b.blocks.push({ ...piece, x0: r2(b.used + trim) });
      b.used = r2(b.used + piece.len + trim + kerf);
    }
  }

  // Whatever length is left on each board rips into strips, by the best
  // pattern that board's remaining length can carry.
  const supply = [];
  for (const b of state) {
    const left = r2(b.lengthIn - b.used);
    b.remainder = left;
    b.strips = [];
    if (left <= trim + 1) continue;
    const patterns = ripPatterns(b.actualWidth - reserve, stripWidths, kerf);
    if (!patterns.length) continue;
    // Most strip-inches out of this board, widest-first on ties: a board that
    // can give two 3 1/4" strips should, because the narrow widths are where
    // every remaining part lives.
    const best = patterns.reduce((a, p) => {
      const score = (q) => q.reduce((s, c, i) => s + c * (left - trim), 0);
      return score(p) > score(a) ? p : a;
    }, patterns[0]);
    stripWidths.forEach((w, i) => {
      for (let k = 0; k < best[i]; k++) {
        const strip = { width: w, x0: r2(b.used), len: left, cap: r2(left - trim), used: 0, pieces: [], board: b.index };
        b.strips.push(strip);
        supply.push(strip);
      }
    });
  }

  // Pack the strip parts longest-first into the longest strip that takes them,
  // which keeps the unused run in one piece instead of scattering it.
  for (const w of stripWidths) {
    for (const piece of byWidth.get(w)) {
      // BEST fit, not first or worst: pack into the tightest strip the part
      // still fits, so the slack ends up in one long run instead of spread
      // thin across three. A spare is only a spare if a whole part fits in
      // it, and three 13" gaps are not a spare stile.
      const bins = supply.filter((s) => s.width === w && s.cap - s.used >= piece.len + kerf)
        .sort((a, b) => (a.cap - a.used) - (b.cap - b.used));
      if (!bins.length) { missing.push(piece); continue; }
      const s = bins[0];
      s.pieces.push({ ...piece, start: r2(s.x0 + trim + s.used) });
      s.used = r2(s.used + piece.len + kerf);
    }
  }
  for (const s of supply) s.free = r2(s.cap - s.used);

  // Margin, in whole spare parts of the longest part of each width — the same
  // unit planBoards scores a purchase in.
  const margin = [...byWidth.keys()].sort((a, b) => b - a).map((w) => {
    const longest = byWidth.get(w)[0];
    const free = supply.filter((s) => s.width === w).map((s) => s.free);
    if (isBlock(w)) {
      // Only length that has NOT already been ripped narrow can still give a
      // block. Once the remainder of a board is in 3 1/4" strips, there is no
      // 7" part left in it, and counting that length as spare would be a lie
      // in the one direction that sends you back to the yard.
      const room = state.filter((b) => b.actualWidth >= w + reserve)
        .map((b) => r2(b.strips.length ? 0 : b.lengthIn - b.used));
      let spare = 0;
      for (const r of room) spare += Math.floor(Math.max(0, r) / (longest.len + trim + kerf));
      return { width: w, longestPart: longest.part, longestLen: longest.len, spareLongest: spare, freeInches: r2(room.reduce((a, v) => a + v, 0)) };
    }
    let spare = 0;
    for (;;) {
      const i = free.findIndex((f) => f >= longest.len + kerf - 1e-9);
      if (i < 0) break;
      free[i] -= longest.len + kerf;
      spare++;
    }
    return { width: w, longestPart: longest.part, longestLen: longest.len, spareLongest: spare, freeInches: r2(supply.filter((s) => s.width === w).reduce((a, s) => a + s.free, 0)) };
  });

  return {
    ok: missing.length === 0,
    boards: state.map((b) => ({
      index: b.index, label: b.label, nominal: b.nominal, lengthIn: b.lengthIn, actualWidth: b.actualWidth,
      blocks: b.blocks, strips: b.strips, remainder: b.remainder,
      spareWidth: b.strips.length
        ? r2(b.actualWidth - (b.strips.reduce((a, s) => a + s.width, 0) + (b.strips.length - 1) * kerf))
        : 0,
    })),
    missing: missing.map((m) => ({ part: m.part, len: m.len, width: m.width })),
    margin,
    trim,
    kerf,
  };
}
