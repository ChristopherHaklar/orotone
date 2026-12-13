// Abbreviations that Kokoro's G2P (misaki) reads literally ("Nov." as "nahv", "ft." as "F-T"),
// expanded before the text goes to the server. Each entry only fires in a context that makes it
// unambiguous, e.g. "Mt." becomes "Mount" only before a capitalized word ("Mt. Everest").
// Runs after custom pronunciations, so a user's own pronunciation for a phrase always wins.
//
// Entry: { id, abbr, expansion, plural?, when, optionalDot? }. `plural` is used after any number but
// 1 ("5 ft." -> "5 feet", "1 ft." / "a 6-ft. fence" -> "foot"). `optionalDot` also matches the
// abbreviation without its period ("Nov 12").
//
// Saved state: { custom: [entry], edits: { builtinId: entry }, disabled: [id], removed: [builtinId] }.
// Built-ins live in code and the state only records changes, so "Restore Built-ins" just clears them
// and built-ins added in later versions show up on their own.

const KEY = 'abbreviations';
const FORMAT = 'orotone-abbreviations';

export const CONTEXTS = {
  'always': 'Always',
  'before-number': 'Before a number',
  'after-number': 'After a number',
  'before-name': 'Before a capitalized word',
  'after-name': 'After a capitalized word or numbered street',
  'after-city': 'After a city (“Austin, TX”)',
  'before-zip': 'Before a ZIP code',
};

const b = (group, id, abbr, expansion, when, extra = {}) => ({ group, id, abbr, expansion, when, ...extra });
const month = (abbr, expansion) => b('Dates', `month-${abbr.toLowerCase()}`, `${abbr}.`, expansion, 'before-number', { optionalDot: true });
// Addresses often drop the period ("8 Oakmont Dr", "5th Ave"), so street words match without it
const street = (id, abbr, expansion, when = 'after-name') => b('Streets & places', id, abbr, expansion, when, { optionalDot: true });
const title = (id, abbr, expansion, when = 'before-name') => b('Titles & names', id, abbr, expansion, when);
const unit = (id, abbr, singular, plural, optionalDot = true) => b('Units', id, abbr, singular, 'after-number', { plural, optionalDot });
// Codes that are also everyday words ("OK", "OR", "IN", "HI", "ME") only expand before a ZIP code
const AMBIGUOUS_STATES = new Set(['AL', 'CO', 'DE', 'HI', 'ID', 'IN', 'LA', 'MA', 'ME', 'OH', 'OK', 'OR', 'PA']);
const state = (abbr, expansion) => b('States', `state-${abbr.toLowerCase()}`, abbr, expansion, AMBIGUOUS_STATES.has(abbr) ? 'before-zip' : 'after-city');

// Only abbreviations misaki gets wrong. "No.", "Mrs.", "vs.", "e.g." and "lbs" it already reads well.
export const BUILTIN_ABBREVIATIONS = [
  // "Nov 12" without the period too; "Mar" and "Jan" alone stay words and names
  month('Jan', 'January'), month('Feb', 'February'), month('Mar', 'March'), month('Apr', 'April'),
  month('Jun', 'June'), month('Jul', 'July'), month('Aug', 'August'), month('Sep', 'September'),
  month('Sept', 'September'), month('Oct', 'October'), month('Nov', 'November'), month('Dec', 'December'),

  street('saint', 'St.', 'Saint', 'before-name'),
  street('street', 'St.', 'Street'),
  street('avenue', 'Ave.', 'Avenue'),
  street('boulevard', 'Blvd.', 'Boulevard', 'always'),
  street('road', 'Rd.', 'Road'),
  street('drive', 'Dr.', 'Drive'), // misaki always says "doctor"; Doctor before a name is under titles
  street('lane', 'Ln.', 'Lane'),
  street('court', 'Ct.', 'Court'),
  street('place', 'Pl.', 'Place'),
  street('square', 'Sq.', 'Square'),
  street('terrace', 'Ter.', 'Terrace'),
  street('circle', 'Cir.', 'Circle'),
  street('point', 'Pt.', 'Point'),
  street('highway', 'Hwy.', 'Highway', 'always'),
  street('parkway', 'Pkwy.', 'Parkway', 'always'),
  street('mount', 'Mt.', 'Mount', 'before-name'),
  street('fort', 'Ft.', 'Fort', 'before-name'),

  { ...title('doctor', 'Dr.', 'Doctor'), optionalDot: true },
  title('junior', 'Jr.', 'Junior', 'always'),
  title('senior', 'Sr.', 'Senior', 'always'),
  title('governor', 'Gov.', 'Governor'),
  title('senator', 'Sen.', 'Senator'),
  title('representative', 'Rep.', 'Representative'),
  title('general', 'Gen.', 'General'),
  title('captain', 'Capt.', 'Captain'),
  title('lieutenant', 'Lt.', 'Lieutenant'),
  title('sergeant', 'Sgt.', 'Sergeant'),
  title('professor', 'Prof.', 'Professor'),

  b('Organizations', 'incorporated', 'Inc.', 'Incorporated', 'always'),
  b('Organizations', 'limited', 'Ltd.', 'Limited', 'always'),
  b('Organizations', 'department', 'Dept.', 'Department', 'always'),
  b('Organizations', 'university', 'Univ.', 'University', 'always'),

  b('References', 'approximately', 'approx.', 'approximately', 'always'),
  b('References', 'volume', 'vol.', 'volume', 'before-number'),
  b('References', 'chapter', 'ch.', 'chapter', 'before-number'),
  b('References', 'figure', 'fig.', 'figure', 'before-number'),
  b('References', 'pages', 'pp.', 'pages', 'before-number'),

  unit('square-feet', 'sq. ft.', 'square foot', 'square feet'),
  unit('feet', 'ft.', 'foot', 'feet'),
  unit('inches', 'in.', 'inch', 'inches', false), // "5 in a row" must stay a word
  unit('miles', 'mi.', 'mile', 'miles'),
  unit('yards', 'yd.', 'yard', 'yards'),
  unit('millimeters', 'mm', 'millimeter', 'millimeters'),
  unit('ounces', 'oz.', 'ounce', 'ounces'),
  unit('pounds', 'lb.', 'pound', 'pounds'),
  unit('teaspoons', 'tsp.', 'teaspoon', 'teaspoons'),
  unit('gallons', 'gal.', 'gallon', 'gallons'),
  unit('quarts', 'qt.', 'quart', 'quarts'),
  unit('hour', 'hr.', 'hour', 'hours'),
  unit('hours', 'hrs.', 'hour', 'hours'),
  unit('minute', 'min.', 'minute', 'minutes'),
  unit('minutes', 'mins.', 'minute', 'minutes'),
  unit('seconds', 'sec.', 'second', 'seconds'),

  state('AL', 'Alabama'), state('AK', 'Alaska'), state('AZ', 'Arizona'), state('AR', 'Arkansas'),
  state('CA', 'California'), state('CO', 'Colorado'), state('CT', 'Connecticut'), state('DE', 'Delaware'),
  state('FL', 'Florida'), state('GA', 'Georgia'), state('HI', 'Hawaii'), state('ID', 'Idaho'),
  state('IL', 'Illinois'), state('IN', 'Indiana'), state('IA', 'Iowa'), state('KS', 'Kansas'),
  state('KY', 'Kentucky'), state('LA', 'Louisiana'), state('ME', 'Maine'), state('MD', 'Maryland'),
  state('MA', 'Massachusetts'), state('MI', 'Michigan'), state('MN', 'Minnesota'), state('MS', 'Mississippi'),
  state('MO', 'Missouri'), state('MT', 'Montana'), state('NE', 'Nebraska'), state('NV', 'Nevada'),
  state('NH', 'New Hampshire'), state('NJ', 'New Jersey'), state('NM', 'New Mexico'), state('NY', 'New York'),
  state('NC', 'North Carolina'), state('ND', 'North Dakota'), state('OH', 'Ohio'), state('OK', 'Oklahoma'),
  state('OR', 'Oregon'), state('PA', 'Pennsylvania'), state('RI', 'Rhode Island'), state('SC', 'South Carolina'),
  state('SD', 'South Dakota'), state('TN', 'Tennessee'), state('TX', 'Texas'), state('UT', 'Utah'),
  state('VT', 'Vermont'), state('VA', 'Virginia'), state('WA', 'Washington'), state('WV', 'West Virginia'),
  state('WI', 'Wisconsin'), state('WY', 'Wyoming'),
];
const BUILTIN_BY_ID = new Map(BUILTIN_ABBREVIATIONS.map((e) => [e.id, e]));

const FIELDS = ['abbr', 'expansion', 'plural', 'when', 'optionalDot'];

// Keeps only the fields that describe a rule, trimmed, with empty optional ones dropped
export function cleanEntry(e) {
  const out = { abbr: String(e.abbr ?? '').trim(), expansion: String(e.expansion ?? '').trim(), when: e.when in CONTEXTS ? e.when : 'always' };
  const plural = String(e.plural ?? '').trim();
  if (plural && out.when === 'after-number') out.plural = plural;
  if (e.optionalDot && out.abbr.endsWith('.')) out.optionalDot = true;
  return out;
}

const sameRule = (a, b) => FIELDS.every((f) => (a[f] || '') === (b[f] || ''));
const keyOf = (e) => `${e.abbr.trim()}\u0000${e.when}`;

export const isUsableAbbreviation = (e) => !!e.abbr?.trim() && !!e.expansion?.trim() && e.when in CONTEXTS;

export async function loadAbbreviations() {
  const { [KEY]: s } = await chrome.storage.local.get(KEY);
  return { custom: s?.custom ?? [], edits: s?.edits ?? {}, disabled: s?.disabled ?? [], removed: s?.removed ?? [] };
}

export function saveAbbreviations(state) {
  const { custom, edits, disabled, removed } = state;
  return chrome.storage.local.set({ [KEY]: { custom, edits, disabled, removed } });
}

// Every entry as the user currently sees it:
// { ...rule, id, builtin, edited, enabled }, built-ins in their original order, then custom ones
export function listAbbreviations(state) {
  const builtins = BUILTIN_ABBREVIATIONS.filter((e) => !state.removed.includes(e.id)).map((e) => {
    const edit = state.edits[e.id];
    return { ...cleanEntry(edit ?? e), id: e.id, group: e.group, builtin: true, edited: !!edit, enabled: !state.disabled.includes(e.id) };
  });
  const custom = state.custom.map((e) => ({ ...cleanEntry(e), id: e.id, builtin: false, edited: false, enabled: !state.disabled.includes(e.id) }));
  return [...builtins, ...custom];
}

export const activeCount = (state) => listAbbreviations(state).filter((e) => e.enabled && isUsableAbbreviation(e)).length;

export const defaultFor = (id) => BUILTIN_BY_ID.get(id);

// Saves an entry, new or existing. An edit that matches the built-in's default clears the edit.
export function putAbbreviation(state, entry) {
  const rule = cleanEntry(entry);
  const builtin = BUILTIN_BY_ID.get(entry.id);
  if (builtin) {
    const edits = { ...state.edits };
    if (sameRule(rule, cleanEntry(builtin))) delete edits[entry.id];
    else edits[entry.id] = rule;
    return { ...state, edits };
  }
  const id = entry.id ?? crypto.randomUUID();
  // A custom entry with the same abbreviation and context replaces the old one
  const custom = state.custom.filter((e) => e.id !== id && keyOf(e) !== keyOf(rule));
  return { ...state, custom: [...custom, { id, ...rule }] };
}

export function removeAbbreviation(state, id) {
  const disabled = state.disabled.filter((x) => x !== id);
  if (BUILTIN_BY_ID.has(id)) {
    const edits = { ...state.edits };
    delete edits[id];
    return { ...state, edits, disabled, removed: [...state.removed, id] };
  }
  return { ...state, disabled, custom: state.custom.filter((e) => e.id !== id) };
}

export function setEnabled(state, id, enabled) {
  const disabled = state.disabled.filter((x) => x !== id);
  return { ...state, disabled: enabled ? disabled : [...disabled, id] };
}

export function restoreDefault(state, id) {
  const edits = { ...state.edits };
  delete edits[id];
  return { ...state, edits };
}

// Built-ins that were edited, switched off or deleted
export const builtinChanges = (state) =>
  new Set([...Object.keys(state.edits), ...state.removed, ...state.disabled.filter((id) => BUILTIN_BY_ID.has(id))]).size;

export function restoreBuiltins(state) {
  return { ...state, edits: {}, removed: [], disabled: state.disabled.filter((id) => !BUILTIN_BY_ID.has(id)) };
}

export function exportAbbreviations(state) {
  const entries = listAbbreviations(state).map(({ id, group, builtin, edited, ...rest }) => rest);
  return JSON.stringify({ format: FORMAT, version: 1, entries }, null, 2);
}

// Merges a file in. An entry with the same abbreviation and context as a built-in becomes an edit
// of that built-in (and brings it back if it was deleted); others add or replace custom entries.
// Returns { state, added, replaced, skipped }.
export function importAbbreviations(json, state) {
  const data = JSON.parse(json);
  const raw = Array.isArray(data) ? data : data?.entries;
  if (!Array.isArray(raw) || (data?.format && data.format !== FORMAT)) throw new Error('Not an Orotone abbreviations file.');
  let added = 0, replaced = 0, skipped = 0;
  for (const item of raw) {
    if (!item || typeof item !== 'object' || !(item.when in CONTEXTS)) { skipped++; continue; }
    const rule = cleanEntry(item);
    if (!isUsableAbbreviation(rule)) { skipped++; continue; }
    const current = listAbbreviations(state);
    const builtin = current.find((e) => e.builtin && keyOf(e) === keyOf(rule))
      ?? BUILTIN_ABBREVIATIONS.find((e) => keyOf(e) === keyOf(rule));
    const existing = builtin ?? current.find((e) => !e.builtin && keyOf(e) === keyOf(rule));
    if (builtin) state = { ...state, removed: state.removed.filter((id) => id !== builtin.id) };
    state = putAbbreviation(state, { ...rule, id: existing?.id });
    const id = existing?.id ?? state.custom.at(-1).id;
    state = setEnabled(state, id, item.enabled !== false);
    if (existing && current.some((e) => e.id === existing.id)) replaced++; else added++;
  }
  return { state, added, replaced, skipped };
}

// ---------- sentence splitting ----------

// Capitalized words that start sentences far more often than they follow "St." or "Dr." as a name,
// so "Paul St. Then we left" reads Street and ends the sentence there
const STARTERS = ['The', 'Then', 'This', 'That', 'These', 'Those', 'There', 'It', 'Its', 'I', 'We', 'He', 'She',
  'They', 'You', 'A', 'An', 'But', 'And', 'So', 'In', 'On', 'At', 'After', 'Before', 'When', 'If', 'Our', 'His',
  'Her', 'My', 'Their', 'Your'];
const STARTER_RE = new RegExp(`^\\s*(?:${STARTERS.join('|')})(?![\\p{L}\\p{N}])`, 'u');

// Titles misaki already reads well, but that still end a "sentence" for Intl.Segmenter
const TITLES = ['Mr.', 'Mrs.', 'Ms.', 'Mx.'];
const LAST_WORD_RE = /(?:^|\s)[("'“‘\[]*(\S+\.)\s*$/u;

// Intl.Segmenter ends a sentence at "Oct." in "Oct. 24" and at "Dr." in "Dr. Smith", which reads
// "24" and "Smith" as sentences of their own, out of reach of the rules above. Rejoin a piece to the
// next when the period clearly isn't a full stop: the next piece starts with a number or a lowercase
// letter, or the word is an abbreviation that comes before names (any such entry, even if off).
export function joinSentences(pieces, state) {
  const names = new Set([...TITLES, ...listAbbreviations(state).filter((e) => e.when === 'before-name').map((e) => e.abbr)]);
  const out = [];
  for (const piece of pieces) {
    const prev = out.at(-1);
    const word = prev && LAST_WORD_RE.exec(prev)?.[1];
    const join = word && (/^\s*[\p{Ll}\p{N}]/u.test(piece) || (names.has(word) && !STARTER_RE.test(piece)));
    if (join) out[out.length - 1] = prev + piece;
    else out.push(piece);
  }
  return out;
}

// ---------- matching ----------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Context entries run first, so "St. Paul St." becomes "Saint Paul Street" and "Visit St. Paul"
// prefers Saint over Street. Longer abbreviations go first, so "sq. ft." wins over "ft.".
const PRIORITY = ['before-zip', 'after-city', 'before-number', 'after-number', 'before-name', 'after-name', 'always'];

const ZIP = '\\s+\\d{5}(?:-\\d{4})?(?!\\d)';

function compile(entry) {
  const { abbr, expansion, plural, when, optionalDot } = cleanEntry(entry);
  const dotted = abbr.endsWith('.');
  let body = escapeRe(abbr).replace(/\s+/g, '\\s*'); // "sq. ft." also matches "sq.ft."
  if (dotted && optionalDot) body = `${escapeRe(abbr.slice(0, -1)).replace(/\s+/g, '\\s*')}\\.?`;
  const start = '(?<![\\p{L}\\p{N}_.])';
  const end = dotted && !optionalDot ? '' : '(?![\\p{L}\\p{N}_])';
  const before = {
    // The number and what separates it are captured, for "1 ft." and "6-ft. fence" (singular)
    'after-number': '(?<=(?<![\\d.,])(?<num>\\d[\\d,]*(?:\\.\\d+)?)(?<sep>\\s*-?\\s*))',
    // "Oakmont Dr", or a numbered street: "5th Ave", "42nd St"
    'after-name': `(?<=(?:\\p{Lu}[\\p{L}'’-]*|\\d+(?:st|nd|rd|th)|[${PUA}])\\s+)`,
    'after-city': `(?<=(?:\\p{Lu}[\\p{L}'’.-]*|[${PUA}]),\\s*)`,
  }[when] ?? '';
  const after = {
    'before-number': '(?=\\s+\\d)',
    'before-name': `(?=\\s+(?!(?:${STARTERS.join('|')})(?![\\p{L}\\p{N}]))[\\p{Lu}${PUA}])`,
    // Followed by a ZIP code, or ending the clause: "Austin, TX 78701", "Austin, TX."
    'after-city': `(?=${ZIP}|\\s*(?:$|[,.;:!?)]))`,
    'before-zip': `(?=${ZIP})`,
  }[when] ?? '';
  return { re: new RegExp(`${before}${start}${body}${end}${after}`, 'gu'), expansion, plural };
}

// The compiled rules for a saved state, in the order they should run
export function activeRules(state) {
  const rank = (e) => PRIORITY.indexOf(e.when) * 1000 - e.abbr.length;
  const on = listAbbreviations(state).filter((e) => e.enabled && isUsableAbbreviation(e));
  const custom = on.filter((e) => !e.builtin).sort((a, b) => rank(a) - rank(b));
  const builtin = on.filter((e) => e.builtin).sort((a, b) => rank(a) - rank(b));
  return [...custom, ...builtin].map(compile);
}

// Inline overrides such as [Orotone](/ˈɔɹətˌOn/) must pass through untouched, but still count as
// context: in "[Los Angeles](/…/), CA" the override is the city before the state. Each one is swapped
// for a private-use placeholder while the rules run, and the rules accept a placeholder anywhere they
// look for a capitalized word.
const OVERRIDE_RE = /\[[^\]]*\]\(\/[^)]*\/\)/g;
const PUA = '\\uE000-\\uF8FF';
const PUA_RE = /[-]/g;

function protect(text, fn) {
  const saved = [];
  const masked = text.replace(PUA_RE, '').replace(OVERRIDE_RE, (m) => String.fromCharCode(0xE000 + saved.push(m) - 1));
  return fn(masked).replace(PUA_RE, (c) => saved[c.charCodeAt(0) - 0xE000] ?? '');
}

export function expandAbbreviations(text, rules) {
  if (!rules.length) return text;
  return protect(text, (t) => {
    for (const { re, expansion, plural } of rules) {
      t = t.replace(re, (match, ...args) => {
        const groups = typeof args.at(-1) === 'object' ? args.at(-1) : null;
        const whole = groups ? args.at(-2) : args.at(-1);
        const offset = groups ? args.at(-3) : args.at(-2);
        const singular = !groups?.num || groups.num === '1' || groups.sep.includes('-');
        const word = plural && !singular ? plural : expansion;
        // The period is dropped mid-sentence ("Nov. 12" would pause like a full stop), but kept
        // when the abbreviation ends the sentence ("on Elm Ave.")
        const ends = match.endsWith('.') && /^["'”’)\]]*\s*$/.test(whole.slice(offset + match.length));
        return ends ? `${word}.` : word;
      });
    }
    return t;
  });
}

// ---------- dates ----------

// "October 24" is said "October twenty-fourth", but misaki reads "twenty-four". It does read "24th"
// right, so add the suffix to a day (1-31) after a month name, also across ranges ("June 1-3").
// Years ("October 2026"), times and decimals don't match, and neither do days already written "24th".
const MONTH_NAMES = 'January|February|March|April|May|June|July|August|September|October|November|December';
const DATE_RE = new RegExp(`\\b(${MONTH_NAMES})(\\s+)(\\d{1,2})(?:(\\s*[-–]\\s*)(\\d{1,2}))?(?![\\p{L}\\p{N}]|[.,:]\\d)`, 'gu');

function ordinal(day) {
  const n = Number(day);
  if (n < 1 || n > 31) return null;
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th';
  return `${n}${suffix}`;
}

export function ordinalDates(text) {
  return protect(text, (t) => t.replace(DATE_RE, (match, month, space, day, dash, end) => {
    const first = ordinal(day);
    const last = end === undefined ? '' : ordinal(end);
    if (!first || last === null) return match;
    return `${month}${space}${first}${dash ?? ''}${last}`;
  }));
}

// ---------- ZIP codes ----------

// "CA 90049" is read "ninety thousand forty-nine"; a ZIP code is said digit by digit. Only five
// digits (with an optional +4) after a state, as a code or a name, count as a ZIP code.
const STATE_NAMES = BUILTIN_ABBREVIATIONS.filter((e) => e.group === 'States').map((e) => e.expansion);
const ZIP_RE = new RegExp(`(?<=(?:\\b[A-Z]{2}|\\b(?:${STATE_NAMES.join('|')})),?\\s+)(\\d{5})(?:-(\\d{4}))?(?![\\d-])`, 'g');
const digits = (s) => [...s].join(' ');

export function zipCodes(text) {
  return protect(text, (t) => t.replace(ZIP_RE, (_, zip, plus4) => (plus4 ? `${digits(zip)}, ${digits(plus4)}` : digits(zip))));
}

const SAMPLE = {
  'always': (a) => [a],
  'before-number': (a) => [`${a} 12`],
  'after-number': (a) => [`5 ${a}`, `1 ${a}`],
  'before-name': (a) => [`${a} Smith`],
  'after-name': (a) => [`Elm ${a}`],
  'after-city': (a) => [`Austin, ${a}`],
  'before-zip': (a) => [`${a} 90049`],
};

// Examples of an entry in use, for the editor: [["5 ft.", "5 feet"], ["1 ft.", "1 foot"]]
export function examplesFor(entry) {
  const rule = cleanEntry(entry);
  const samples = SAMPLE[rule.when](rule.abbr);
  if (!rule.plural) samples.splice(1);
  return samples.map((s) => {
    let out = expandAbbreviations(s, [compile(rule)]);
    // An abbreviation at the very end keeps its sentence-ending period; the example has none
    if (s.endsWith(rule.abbr) && rule.abbr.endsWith('.') && out.endsWith('.') && out !== s) out = out.slice(0, -1);
    return [s, out];
  });
}
