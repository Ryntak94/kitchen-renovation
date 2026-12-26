// Fractional-inch parsing and formatting. Shop math is done in decimal inches
// internally and only ever displayed as fractions.

const MM_PER_IN = 25.4;

/**
 * Parse a shop-style measurement into decimal inches.
 * Accepts: 24 | 24.5 | "24 1/2" | "24-1/2" | 1/2 | "1 3/8" | 42mm | 1067mm
 *          8' | "8'2" | "8' 2 1/2\"" | "8ft 2in" | "102 in"
 * Returns NaN if unparseable.
 */
export function parseInches(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  if (input == null) return NaN;
  let s = String(input).trim().toLowerCase();
  if (!s) return NaN;

  // millimetres / centimetres
  let m = s.match(/^([\d.]+)\s*mm$/);
  if (m) return Number(m[1]) / MM_PER_IN;
  m = s.match(/^([\d.]+)\s*cm$/);
  if (m) return (Number(m[1]) * 10) / MM_PER_IN;

  // normalise unit words to symbols
  s = s.replace(/\s*(feet|foot|ft)\b/g, "'").replace(/\s*(inches|inch|in)\b/g, '"');

  // feet-and-inches: 8' , 8'2" , 8' 2 1/2"
  m = s.match(/^([\d.]+)\s*'\s*(.*)$/);
  if (m) {
    const feet = Number(m[1]);
    const rest = m[2].replace(/"/g, '').trim();
    const inches = rest ? parseInches(rest) : 0;
    if (!Number.isFinite(inches)) return NaN;
    return feet * 12 + inches;
  }

  s = s.replace(/"/g, '').trim();

  // "24 1/2" or "24-1/2"
  m = s.match(/^(\d+)[\s-]+(\d+)\s*\/\s*(\d+)$/);
  if (m) {
    const d = Number(m[3]);
    if (!d) return NaN;
    return Number(m[1]) + Number(m[2]) / d;
  }

  // bare fraction "1/2"
  m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (m) {
    const d = Number(m[2]);
    if (!d) return NaN;
    return Number(m[1]) / d;
  }

  // plain decimal
  if (/^[\d.]+$/.test(s)) {
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

/** Round to the nearest 1/denom of an inch. */
export function roundTo(value, denom = 16) {
  return Math.round(value * denom) / denom;
}

const GCD = (a, b) => (b ? GCD(b, a % b) : a);

/**
 * Format decimal inches as a shop fraction, e.g. 23.25 -> '23 1/4'.
 * denom is the finest fraction shown; values are rounded to it.
 */
export function fmtIn(value, denom = 16) {
  if (value == null || !Number.isFinite(value)) return '—';
  const neg = value < 0;
  const v = Math.abs(value);
  const total = Math.round(v * denom);
  let whole = Math.floor(total / denom);
  let num = total - whole * denom;
  let den = denom;
  if (num > 0) {
    const g = GCD(num, den);
    num /= g;
    den /= g;
  }
  let out;
  if (num === 0) out = String(whole);
  else if (whole === 0) out = `${num}/${den}`;
  else out = `${whole} ${num}/${den}`;
  return (neg ? '-' : '') + out;
}

/** Format with an inch mark, e.g. '23 1/4"'. */
export function fmtInMark(value, denom = 16) {
  const s = fmtIn(value, denom);
  return s === '—' ? s : `${s}"`;
}

/** Decimal inches -> millimetres, rounded to 0.5mm. */
export function toMm(value) {
  return Math.round(value * MM_PER_IN * 2) / 2;
}

/** Millimetres -> decimal inches. */
export function fromMm(mm) {
  return mm / MM_PER_IN;
}

/** Inches -> feet-and-inches string, e.g. 102 -> "8' 6"". */
export function fmtFeetIn(value, denom = 16) {
  if (!Number.isFinite(value)) return '—';
  const feet = Math.floor(value / 12);
  const inches = value - feet * 12;
  if (feet === 0) return fmtInMark(inches, denom);
  if (Math.abs(inches) < 1 / (denom * 2)) return `${feet}'`;
  return `${feet}' ${fmtInMark(inches, denom)}`;
}

/** Square inches -> square feet, 2dp. */
export const sqIn2sqFt = (v) => Math.round((v / 144) * 100) / 100;

/** Board feet from rough thickness/width/length in inches. */
export const boardFeet = (t, w, l) => (t * w * l) / 144;
