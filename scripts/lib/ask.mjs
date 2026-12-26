// Terminal prompt helpers for the collection wizard. No dependencies.
// Everything accepts shop-style input ("24 1/2", "8'2", "42mm") and shows the
// parsed value back so a typo is obvious before you move on.

import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { parseInches, fmtInMark } from './frac.mjs';

const useColor = output.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
export const style = {
  bold: c('1'), dim: c('2'), red: c('31'), green: c('32'),
  yellow: c('33'), blue: c('36'), magenta: c('35'),
};

/**
 * A buffered line source over stdin.
 *
 * readline's own question() only captures the first line of whatever chunk
 * arrives; on a pipe or a here-doc the rest of the buffer is emitted while no
 * question is pending and silently lost. Keeping one permanent 'line'
 * listener and queueing what it receives makes piped input behave exactly
 * like typing, which is what lets the wizard be scripted and tested.
 */
class EndOfInput extends Error {
  constructor() { super('input ended'); this.name = 'EndOfInput'; }
}
export { EndOfInput };

let source;
function lineSource() {
  if (source) return source;
  const rl = readline.createInterface({ input, output, terminal: !!input.isTTY });
  const queue = [];
  const waiters = [];
  let closed = false;
  rl.on('line', (l) => {
    const w = waiters.shift();
    if (w) w(l);
    else queue.push(l);
  });
  rl.on('close', () => {
    closed = true;
    while (waiters.length) waiters.shift()(null);
  });
  source = {
    rl,
    next() {
      if (queue.length) return Promise.resolve(queue.shift());
      if (closed) return Promise.resolve(null);
      return new Promise((resolve) => waiters.push(resolve));
    },
    close() { rl.close(); },
  };
  return source;
}

export function openPrompt() { return lineSource().rl; }
export function closePrompt() {
  if (source) { source.close(); source = undefined; }
}

/** Print a prompt and read one line. Throws EndOfInput at EOF. */
async function askRaw(prompt) {
  const src = lineSource();
  if (input.isTTY) {
    src.rl.setPrompt(prompt);
    src.rl.prompt();
  } else {
    output.write(prompt);
  }
  const line = await src.next();
  if (line === null) {
    output.write('\n');
    throw new EndOfInput();
  }
  if (!input.isTTY) output.write(line + '\n');
  return line;
}

export function heading(text) {
  const line = '─'.repeat(Math.max(10, Math.min(72, text.length + 4)));
  console.log(`\n${style.blue(line)}\n${style.bold(' ' + text)}\n${style.blue(line)}`);
}
export function note(text) { console.log(style.dim('  ' + text)); }
export function warn(text) { console.log(style.yellow('  ! ' + text)); }
export function ok(text) { console.log(style.green('  ✓ ' + text)); }

function defaultHint(def) {
  return def === undefined || def === null || def === '' ? '' : style.dim(` [${def}]`);
}

/** Free-text / parsed prompt with a default, validation, and a retry loop. */
export async function ask(question, opts = {}) {
  const { default: def, parse, validate, help, allowEmpty = false } = opts;
  for (;;) {
    if (help) note(help);
    const raw = (await askRaw(`${style.bold('?')} ${question}${defaultHint(def)} `)).trim();
    const value = raw === '' ? def : raw;
    if ((value === undefined || value === '') && !allowEmpty) { warn('A value is required.'); continue; }
    if (value === undefined || value === '') return undefined;
    let parsed = value;
    if (parse) {
      parsed = parse(value);
      if (parsed === undefined || (typeof parsed === 'number' && Number.isNaN(parsed))) {
        warn(`Could not read "${value}".`);
        continue;
      }
    }
    if (validate) {
      const problem = validate(parsed);
      if (problem) { warn(problem); continue; }
    }
    return parsed;
  }
}

/** Measurement prompt. Echoes the parsed fraction back for confirmation. */
export async function askInches(question, opts = {}) {
  const v = await ask(question, {
    ...opts,
    parse: parseInches,
    validate: (n) => {
      if (!Number.isFinite(n)) return 'Not a measurement.';
      if (opts.min != null && n < opts.min) return `Must be at least ${fmtInMark(opts.min)}.`;
      if (opts.max != null && n > opts.max) return `Must be at most ${fmtInMark(opts.max)}.`;
      return opts.validate ? opts.validate(n) : null;
    },
  });
  if (v !== undefined && opts.echo !== false) console.log(style.dim(`    = ${fmtInMark(v)}`));
  return v;
}

export async function askNumber(question, opts = {}) {
  return ask(question, {
    ...opts,
    parse: (s) => Number(s),
    validate: (n) => {
      if (!Number.isFinite(n)) return 'Not a number.';
      if (opts.int && !Number.isInteger(n)) return 'Must be a whole number.';
      if (opts.min != null && n < opts.min) return `Must be at least ${opts.min}.`;
      if (opts.max != null && n > opts.max) return `Must be at most ${opts.max}.`;
      return opts.validate ? opts.validate(n) : null;
    },
  });
}

export async function askYesNo(question, def = true) {
  const v = await ask(`${question} (y/n)`, {
    default: def ? 'y' : 'n',
    validate: (s) => (/^[ynYN]/.test(s) ? null : 'Answer y or n.'),
  });
  return /^[yY]/.test(v);
}

/**
 * Numbered menu. options: [{value, label, note}] or ['a','b'].
 * Accepts the number, or a unique prefix of the label.
 */
export async function askChoice(question, options, opts = {}) {
  const list = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  console.log(`\n${style.bold('?')} ${question}`);
  list.forEach((o, i) => {
    console.log(`  ${style.bold(String(i + 1))}) ${o.label}${o.note ? style.dim('  — ' + o.note) : ''}`);
  });
  const defIdx = opts.default !== undefined ? list.findIndex((o) => o.value === opts.default) : -1;
  for (;;) {
    const raw = (await askRaw(`  choose${defIdx >= 0 ? style.dim(` [${defIdx + 1}]`) : ''} `)).trim();
    const s = raw === '' && defIdx >= 0 ? String(defIdx + 1) : raw;
    const n = Number(s);
    if (Number.isInteger(n) && n >= 1 && n <= list.length) return list[n - 1].value;
    const matches = list.filter((o) => o.label.toLowerCase().startsWith(s.toLowerCase()) || String(o.value).toLowerCase() === s.toLowerCase());
    if (matches.length === 1) return matches[0].value;
    warn(`Pick 1–${list.length}.`);
  }
}

/** Default one-line summary of a list entry, used in the pick menus. */
function describeEntry(it, i) {
  const id = it.id || '';
  const label = it.label && it.label !== id ? ` — ${it.label}` : '';
  return `${id || `entry ${i + 1}`}${label}`;
}

/** Pick one entry from a list, or cancel. Returns an index, or -1. */
export async function pickIndex(items, describe, question) {
  return askChoice(question, [
    ...items.map((it, i) => ({ value: i, label: describe(it, i) })),
    { value: -1, label: 'Cancel — go back' },
  ], { default: -1 });
}

/**
 * Build and maintain a list of entries.
 *
 * `fn(siblings, current)` collects one entry. On an edit it is called with the
 * existing entry as `current`, so every prompt inside it can offer the present
 * value as its default and you can press enter through the fields you are not
 * changing.
 */
export async function askList(label, fn, opts = {}) {
  const items = opts.existing ? [...opts.existing] : [];
  const singular = opts.singular || label.replace(/s$/, '');
  const describe = opts.describe || describeEntry;
  const name = (it) => it?.id || it?.label || 'entry';

  for (;;) {
    if (items.length) {
      console.log(style.dim(`\n  ${items.length} ${label} recorded:`));
      items.forEach((it, i) => console.log(style.dim(`    ${i + 1}. ${describe(it, i)}`)));

      const action = await askChoice(`What do you want to do with the ${label}?`, [
        { value: 'keep', label: 'Keep them as they are — move on' },
        { value: 'edit', label: `Change one of the ${label}` },
        { value: 'add', label: `Add another ${singular}` },
        { value: 'delete', label: `Delete one of the ${label}` },
        { value: 'redo', label: `Start the ${label} over`, note: 'discards all of them' },
      ], { default: 'keep' });

      if (action === 'keep') return items;

      if (action === 'edit') {
        const i = await pickIndex(items, describe, `Which ${singular} do you want to change?`);
        if (i >= 0) {
          note('Press enter to keep the value shown in brackets.');
          const siblings = items.filter((_, j) => j !== i);
          const updated = await fn(siblings, items[i]);
          if (updated) { items[i] = updated; ok(`Updated ${name(updated)}`); }
        }
        continue;
      }

      if (action === 'delete') {
        const i = await pickIndex(items, describe, `Which ${singular} do you want to delete?`);
        if (i >= 0 && (await askYesNo(`Delete ${name(items[i])}?`, false))) {
          const [gone] = items.splice(i, 1);
          if (opts.onDelete) await opts.onDelete(gone, items);
          ok(`Deleted ${name(gone)}`);
        }
        continue;
      }

      if (action === 'redo') {
        if (await askYesNo(`Discard all ${items.length} ${label} and start over?`, false)) items.length = 0;
        continue;
      }
      // action === 'add' falls through to the add loop below
    } else {
      // Optional lists (openings, cutouts, quotes) must be able to stay empty;
      // required ones (walls) go straight to the first entry.
      const more = opts.atLeastOne
        ? true
        : await askYesNo(`Add ${opts.article || 'a'} ${singular}?`, opts.firstDefault ?? false);
      if (!more) return items;
    }

    for (;;) {
      const item = await fn(items);
      if (item) { items.push(item); ok(`Added ${name(item)}`); }
      if (opts.max && items.length >= opts.max) return items;
      if (!(await askYesNo(`Add another ${singular}?`, false))) break;
    }
    if (!items.length) return items;
  }
}

export function table(rows, columns) {
  if (!rows.length) return;
  const widths = columns.map((col) =>
    Math.max(col.header.length, ...rows.map((r) => String(col.get(r) ?? '').length))
  );
  const line = (cells) => '  ' + cells.map((s, i) => String(s ?? '').padEnd(widths[i])).join('  ');
  console.log(style.dim(line(columns.map((c) => c.header))));
  console.log(style.dim('  ' + widths.map((w) => '─'.repeat(w)).join('  ')));
  rows.forEach((r) => console.log(line(columns.map((c) => c.get(r)))));
}
