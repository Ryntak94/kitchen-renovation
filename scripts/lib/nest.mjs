// Sheet-goods nesting: guillotine free-rectangle packing with grain
// constraints and saw-kerf accounting. Produces actual x/y placements so the
// website can draw cutting diagrams, not just a sheet count.
//
// Parts tagged grain:'length' must be placed with their length running along
// the sheet's 96" axis (face grain). grain:'any' parts may be rotated.
//
// Every sheet gives up std.nestMargin off ALL FOUR edges as factory-edge trim,
// and placements are returned inset from the trimmed corner, so a diagram's
// x/y are the real numbers to measure on the sheet.
//
// Parts are nested at their ROUGH size — finished plus std.cutAllowance on all
// four sides — because that is the material the sheet actually gives up. The
// finished size rides along on every piece so the diagrams can label a part
// with both.

import { STANDARDS, MATERIALS } from './defaults.mjs';

/** The oversize cut proud on EVERY side of every part, before trimming back. */
export function allowance(std = STANDARDS) {
  return std.cutAllowance ?? 0;
}

/**
 * A part's rough size: finished plus the allowance on all four sides, so twice
 * the allowance on each axis. This is the one place that arithmetic lives —
 * nesting, board feet and the board plan all come through here, which is why
 * they cannot disagree about how big a part is on the stock.
 */
export function roughSize(p, std = STANDARDS) {
  const grow = 2 * allowance(std);
  return { length: p.length + grow, width: p.width + grow };
}

/** Restate a parts list at its rough size, keeping the finished size beside it. */
export function roughParts(parts, std = STANDARDS) {
  return parts.map((p) => {
    const r = roughSize(p, std);
    return { ...p, length: r.length, width: r.width, finLength: p.length, finWidth: p.width };
  });
}

/** Expand qty into individual pieces, at their rough size. */
export function explodeParts(parts, std = STANDARDS) {
  const out = [];
  for (const p of parts) {
    const rough = roughSize(p, std);
    for (let i = 0; i < p.qty; i++) {
      out.push({
        cabinet: p.cabinet,
        part: p.part,
        group: p.group,
        len: rough.length,
        wid: rough.width,
        finLen: p.length,
        finWid: p.width,
        thickness: p.thickness,
        material: p.material,
        grain: p.grain || 'any',
        note: p.note,
      });
    }
  }
  return out;
}

/**
 * Nest all sheet-good pieces for one material/thickness onto stock sheets.
 *
 * Guillotine free-rectangle packing. Every sheet starts life as one free
 * rectangle; placing a part splits the rectangle it landed in with a single
 * straight cut, and the offcut of that cut with another. That split rule is
 * the point: it keeps every diagram cuttable the way a sheet actually gets
 * broken down — edge to edge, one pass at a time, with a circular saw and a
 * straightedge or on the table saw. A packer that only minimises waste will
 * happily hand you an interlocked layout no straight cut reaches.
 *
 * This replaced a shelf packer that laid parts in single-height rows and
 * tracked one x-cursor per row, which made the full-height space above a short
 * part invisible to it: a 28-1/2" x 4" stretcher beside a 22-3/4" tall bottom
 * opened a whole new sheet while 58" x 18" of the first one sat empty. Free
 * rectangles see that space; rows cannot.
 *
 * Returns { sheets, oversize, stats }.
 */
export function nestMaterial(pieces, std = STANDARDS) {
  // The factory edge comes off ALL FOUR sides before any part is cut. A factory
  // edge is neither straight enough nor reliably square enough to reference
  // from, and on a guillotine layout each one of them is referenced off
  // eventually: the near long and short edges set the origin every coordinate
  // below is measured from, and the far two finish as the outside edge of
  // whatever part lands last in each band. Trimming only the near pair left
  // those last parts carrying a factory edge into the finished box.
  //
  // So the packing area loses the trim twice per axis and still sits inset
  // from the near trimmed corner: 95-1/2" x 47-1/2" of a 96" x 48" sheet.
  const trim = std.nestMargin;
  const usableX = std.sheetLength - 2 * trim;
  const usableY = std.sheetWidth - 2 * trim;
  const k = std.kerf;
  const EPS = 1e-9;

  const oversize = [];
  const fits = [];
  for (const p of pieces) {
    const asIs = p.len <= usableX && p.wid <= usableY;
    const rotated = p.grain === 'any' && p.wid <= usableX && p.len <= usableY;
    if (!asIs && !rotated) oversize.push(p);
    else fits.push({ ...p, canRotate: p.grain === 'any' });
  }

  // Biggest-first, by the smaller extent a part can present and then its
  // longest edge. The big panels claim whole-sheet rectangles while whole-sheet
  // rectangles still exist, and the offcuts they leave are what everything
  // small gets measured against.
  fits.sort((a, b) => {
    const ay = a.canRotate ? Math.min(a.wid, a.len) : a.wid;
    const by = b.canRotate ? Math.min(b.wid, b.len) : b.wid;
    return by - ay || Math.max(b.len, b.wid) - Math.max(a.len, a.wid);
  });

  const sheets = [];
  const newSheet = () => {
    const s = {
      index: sheets.length + 1,
      placements: [],
      usableX,
      usableY,
      free: [{ x: 0, y: 0, w: usableX, h: usableY }],
    };
    sheets.push(s);
    return s;
  };

  // Lexicographic compare of score tuples: fewer is better, in order.
  const better = (a, b) => {
    for (let i = 0; i < a.length; i++) {
      if (a[i] < b[i] - EPS) return true;
      if (a[i] > b[i] + EPS) return false;
    }
    return false;
  };

  /**
   * One part placed in the top-left of rectangle r, consuming fw x fh of it
   * (the part plus a kerf on each cut face), and the rectangle split in two by
   * a single straight cut.
   *
   * That cut is always the rip — the one running along the sheet's 96" axis —
   * so what survives whole is the full-width band below the part. It is the
   * order a sheet actually comes apart: rip it into bands, then crosscut the
   * parts out of each band. Splitting the other way first leaves the space
   * below broken into fragments each only as wide as the part above it, and
   * that is what costs sheets: three 24"-tall end panels share one band at
   * 94-3/4" of the 95-3/4" available, but not once the band is chopped up.
   */
  const split = (r, fw, fh, ch) => {
    const leftW = r.w - fw;
    const leftH = r.h - fh;
    return [
      // Beside the part, in the same band. Its height is the PART's extent and
      // not the kerf-padded footprint: the band's lower boundary is a saw cut,
      // and the gutter below the part IS the kerf for that cut. A neighbour
      // allowed to grow into the gutter leaves the blade nowhere to run, which
      // shows up as two parts a sixteenth apart with an eighth of blade to fit
      // between them.
      { x: r.x + fw, y: r.y, w: leftW, h: Math.min(ch, r.h) },
      // The full-width band below, clear of the kerf.
      { x: r.x, y: r.y + fh, w: r.w, h: leftH },
    ].filter((c) => c.w > EPS && c.h > EPS);
  };

  const place = (sheet, r, piece, cw, ch, rot) => {
    sheet.placements.push({ ...piece, x: r.x, y: r.y, w: cw, h: ch, rotated: rot });
    // A cut on the far face of the part eats a kerf; a cut that lands on the
    // sheet edge does not, so the footprint is clamped to the rectangle.
    const fw = Math.min(cw + k, r.w);
    const fh = Math.min(ch + k, r.h);
    sheet.free.splice(sheet.free.indexOf(r), 1, ...split(r, fw, fh, ch));
  };

  for (const piece of fits) {
    // Candidate orientations: [xExtent, yExtent, rotated]
    const cands = [[piece.len, piece.wid, false]];
    if (piece.canRotate && piece.len !== piece.wid) cands.push([piece.wid, piece.len, true]);

    // Best short-side fit across every open sheet: the rectangle left with the
    // least slack on its tighter axis, which is what keeps big offcuts big.
    // Ties break toward the top-left of the earliest sheet, so the diagrams
    // read in the order you would cut them.
    let best = null;
    for (const sheet of sheets) {
      for (const r of sheet.free) {
        for (const [cw, ch, rot] of cands) {
          if (cw > r.w + EPS || ch > r.h + EPS) continue;
          const slackW = r.w - cw;
          const slackH = r.h - ch;
          const score = [Math.min(slackW, slackH), Math.max(slackW, slackH), r.y, r.x];
          if (!best || better(score, best.score)) best = { sheet, r, cw, ch, rot, score };
        }
      }
    }

    if (best) {
      place(best.sheet, best.r, piece, best.cw, best.ch, best.rot);
      continue;
    }

    // Nothing open has room. A fresh sheet is one whole rectangle, and the
    // oversize check above already proved at least one orientation fits it.
    const sheet = newSheet();
    const r = sheet.free[0];
    const fit = cands.find(([cw, ch]) => cw <= r.w + EPS && ch <= r.h + EPS);
    if (fit) place(sheet, r, piece, fit[0], fit[1], fit[2]);
    else oversize.push(piece);
  }

  const sheetArea = std.sheetLength * std.sheetWidth;
  const usedArea = sheets.reduce((s, sh) => s + sh.placements.reduce((a, p) => a + p.w * p.h, 0), 0);
  return {
    // The free list is working state, not something the diagrams need. Packing
    // ran from a 0,0 origin, so every part shifts in by the trim it references
    // off and the placements come out in real sheet coordinates.
    sheets: sheets.map(({ free, ...s }) => ({
      ...s,
      trim,
      placements: s.placements.map((p) => ({ ...p, x: p.x + trim, y: p.y + trim })),
    })),
    oversize,
    stats: {
      sheetCount: sheets.length,
      pieceCount: fits.length,
      usedSqFt: Math.round((usedArea / 144) * 10) / 10,
      stockSqFt: Math.round(((sheets.length * sheetArea) / 144) * 10) / 10,
      utilization: sheets.length ? Math.round((usedArea / (sheets.length * sheetArea)) * 1000) / 10 : 0,
    },
  };
}

/** Nest every sheet material across the whole job. */
export function nestAll(parts, std = STANDARDS) {
  const sheetPieces = explodeParts(parts, std).filter((p) => p.kind !== 'lumber' && isSheetMaterial(p.material));
  const byMaterial = new Map();
  for (const p of sheetPieces) {
    if (!byMaterial.has(p.material)) byMaterial.set(p.material, []);
    byMaterial.get(p.material).push(p);
  }
  const result = {};
  for (const [material, pieces] of byMaterial) {
    result[material] = nestMaterial(pieces, std);
  }
  return result;
}

export function isSheetMaterial(m) {
  return typeof m === 'string' && m.startsWith('ply-');
}

/** Board feet of rough lumber needed, with a milling waste factor. */
/**
 * Board feet in one part, as the yard would bill it.
 *
 * Thickness is charged at the next quarter up, not at the finished size: a
 * 3/4" part comes out of 4/4 stock and you pay for the full inch whether the
 * board arrives rough or already surfaced to 3/4". That convention is exactly
 * why S4S costs more per board foot than rough — the extra is the milling,
 * priced into a board foot that did not grow.
 *
 * Width and length carry a pad for trimming. Rough stock needs more of it
 * because the edges are not straight and the faces are not parallel yet.
 *
 * The cut allowance is the same pad by another name, so the two do not stack:
 * a part cut 1/2" proud on all four sides already carries 1" on each axis, and
 * whichever of the two is larger is the one that gets billed.
 */
export function partBoardFeet(p, entry, std = STANDARDS) {
  const billedThickness = entry?.stockThickness
    ?? (p.thickness <= 0.75 ? 1 : p.thickness <= 1.0 ? 1.25 : 1.5);
  const base = entry?.surfaced ? { w: 0.125, l: 1 } : { w: 0.25, l: 1 };
  const grow = 2 * allowance(std);
  const pad = { w: Math.max(base.w, grow), l: Math.max(base.l, grow) };
  return ((billedThickness * (p.width + pad.w) * (p.length + pad.l)) / 144) * p.qty;
}

/** Rough-to-finished allowance for a material: its own, or the global default. */
export function lumberWasteFactor(key, materials = MATERIALS, std = STANDARDS) {
  return materials.lumber?.[key]?.wasteFactor ?? std.hardwoodWasteFactor;
}

export function lumberTally(parts, std = STANDARDS, materials = MATERIALS) {
  const byMaterial = new Map();
  for (const p of parts) {
    if (isSheetMaterial(p.material) || !p.material) continue;
    const bf = partBoardFeet(p, materials.lumber?.[p.material], std);
    const rough = roughSize(p, std);
    const cur = byMaterial.get(p.material) || { netBf: 0, pieces: 0, parts: [] };
    cur.netBf += bf;
    cur.pieces += p.qty;
    // Length and width are the ROUGH strip the board has to yield — the rip
    // plan and the strip margin are both counted off these, and a strip ripped
    // to the finished width has nothing left to come back from. The finished
    // size rides along for the cut list.
    cur.parts.push({ part: p.part, cabinet: p.cabinet, qty: p.qty,
                     length: rough.length, width: rough.width,
                     finLength: p.length, finWidth: p.width,
                     bf: Math.round(bf * 100) / 100 });
    byMaterial.set(p.material, cur);
  }
  const out = {};
  for (const [material, v] of byMaterial) {
    const waste = lumberWasteFactor(material, materials, std);
    out[material] = {
      pieces: v.pieces,
      netBf: Math.round(v.netBf * 10) / 10,
      purchaseBf: Math.ceil(v.netBf * (1 + waste)),
      wasteFactor: waste,
      // Already flat, straight and at thickness — nothing here needs a jointer
      // or a planer, which is what the build order has to know.
      surfaced: !!materials.lumber?.[material]?.surfaced,
      parts: v.parts,
    };
  }
  return out;
}
