// ---------------------------------------------------------------------------
// Voice formatting command dictionaries (English + Hindi + Marathi)
// Each entry maps a spoken phrase -> the character(s) it should produce.
// NOTE: Phrases are matched as whole words/phrases, case-insensitively, and
// the LONGEST phrases are applied first so that e.g. "new paragraph" is not
// partially consumed by "new line".
// ---------------------------------------------------------------------------

type CommandMap = { phrase: string; value: string }[];

// English commands
const ENGLISH_COMMANDS: CommandMap = [
  { phrase: 'new paragraph', value: '\n\n' },
  { phrase: 'next paragraph', value: '\n\n' },
  { phrase: 'new line', value: '\n' },
  { phrase: 'next line', value: '\n' },
  { phrase: 'newline', value: '\n' },
  { phrase: 'exclamation mark', value: '!' },
  { phrase: 'exclamation point', value: '!' },
  { phrase: 'question mark', value: '?' },
  { phrase: 'open parenthesis', value: '(' },
  { phrase: 'close parenthesis', value: ')' },
  { phrase: 'open bracket', value: '(' },
  { phrase: 'close bracket', value: ')' },
  { phrase: 'quotation mark', value: '"' },
  { phrase: 'open quote', value: '"' },
  { phrase: 'close quote', value: '"' },
  { phrase: 'full stop', value: '.' },
  { phrase: 'dot', value: '.' },
  { phrase: 'period', value: '.' },
  { phrase: 'semicolon', value: ';' },
  { phrase: 'semi colon', value: ';' },
  { phrase: 'comma', value: ',' },
  { phrase: 'colon', value: ':' },
  { phrase: 'hyphen', value: '-' },
  { phrase: 'dash', value: '-' },
  { phrase: 'slash', value: '/' },
  { phrase: 'ampersand', value: '&' },
  { phrase: 'at sign', value: '@' },
  { phrase: 'hash', value: '#' },
  { phrase: 'underscore', value: '_' },
];

// Hindi commands
const HINDI_COMMANDS: CommandMap = [
  { phrase: 'नया पैराग्राफ', value: '\n\n' },
  { phrase: 'नया परिच्छेद', value: '\n\n' },
  { phrase: 'नई लाइन', value: '\n' },
  { phrase: 'नयी लाइन', value: '\n' },
  { phrase: 'अगली लाइन', value: '\n' },
  { phrase: 'नई पंक्ति', value: '\n' },
  { phrase: 'प्रश्नवाचक चिन्ह', value: '?' },
  { phrase: 'प्रश्न चिन्ह', value: '?' },
  { phrase: 'विस्मयादिबोधक चिन्ह', value: '!' },
  { phrase: 'पूर्ण विराम', value: '.' },
  { phrase: 'पूर्णविराम', value: '.' },
  { phrase: 'अर्धविराम', value: ';' },
  { phrase: 'अल्पविराम', value: ',' },
  { phrase: 'कॉमा', value: ',' },
  { phrase: 'कोलन', value: ':' },
  { phrase: 'डैश', value: '-' },
  { phrase: 'डॉट', value: '.' },
  { phrase: 'सेमिकोलन', value: ';' },
];

// Marathi commands
const MARATHI_COMMANDS: CommandMap = [
  { phrase: 'नवीन परिच्छेद', value: '\n\n' },
  { phrase: 'नवीन ओळ', value: '\n' },
  { phrase: 'पुढील ओळ', value: '\n' },
  { phrase: 'नवीन लाईन', value: '\n' },
  { phrase: 'पुढची ओळ', value: '\n' },
  { phrase: 'प्रश्नचिन्ह', value: '?' },
  { phrase: 'प्रश्न चिन्ह', value: '?' },
  { phrase: 'उद्गारवाचक चिन्ह', value: '!' },
  { phrase: 'पूर्णविराम', value: '.' },
  { phrase: 'पूर्ण विराम', value: '.' },
  { phrase: 'स्वल्पविराम', value: ',' },
  { phrase: 'अपूर्णविराम', value: ':' },
  { phrase: 'अर्धविराम', value: ';' },
  { phrase: 'संयोगचिन्ह', value: '-' },
  { phrase: 'डॉट', value: '.' },
  { phrase: 'कॉमा', value: ',' },
  { phrase: 'कोलन', value: ':' },
  { phrase: 'सेमिकोलन', value: ';' },
  { phrase: 'डैश', value: '-' },
];

// All languages combined so that mixed dictation also works.
// Sorted by phrase length (longest first) to avoid partial matches.
const ALL_COMMANDS: CommandMap = [
  ...ENGLISH_COMMANDS,
  ...HINDI_COMMANDS,
  ...MARATHI_COMMANDS,
].sort((a, b) => b.phrase.length - a.phrase.length);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Converts spoken formatting commands inside a transcript chunk into their
 * actual characters (punctuation / line breaks).
 *
 * Uses a lookahead for the trailing boundary so that consecutive commands
 * (e.g. "full stop new line") are all converted in a single pass.
 */
export function processSpokenWords(text: string, _lang: string = 'en-US'): string {
  let processed = text;

  for (const { phrase, value } of ALL_COMMANDS) {
    const esc = escapeRegExp(phrase);
    // (^|\s) captures a leading boundary; lookahead keeps the trailing boundary
    // available for the next command. \s matches spaces and Devanagari is fine.
    const re = new RegExp(`(^|\\s)${esc}(?=\\s|$|[^\\w])`, 'gi');
    processed = processed.replace(re, (_m, lead) => `${lead}${value}`);
  }

  return processed;
}

/**
 * Normalises spacing & punctuation across a piece of text.
 *  - removes spaces before , . ; : ? ! )
 *  - guarantees a single space after , ; : and after . ? !
 *  - removes spaces around line breaks
 *  - collapses repeated spaces (never collapses newlines)
 *  - capitalises sentence starts for ENGLISH ONLY
 */
export function cleanSpacing(text: string, lang: string = 'en-US'): string {
  let t = text;

  // Collapse repeated spaces/tabs (leave newlines untouched)
  t = t.replace(/[ \t]{2,}/g, ' ');

  // Remove space(s) before closing punctuation
  t = t.replace(/[ \t]+([,.;:?!)])/g, '$1');

  // Remove space(s) right after an opening bracket/quote
  t = t.replace(/([(])[ \t]+/g, '$1');

  // Ensure a single space after , ; : when immediately followed by a word char
  t = t.replace(/([,;:])(?=[^\s.,;:?!)\n])/g, '$1 ');

  // Ensure a single space after . ? ! when followed by a word char
  t = t.replace(/([.?!])(?=[^\s.,;:?!)\n])/g, '$1 ');

  // Remove stray spaces/tabs around newlines
  t = t.replace(/[ \t]*\n[ \t]*/g, '\n');

  // Capitalise sentence starts — English only (never alter Hindi/Marathi)
  if (lang.toLowerCase().startsWith('en')) {
    t = t.replace(/(^|[.?!]\s+|\n+)([a-z])/g, (_m, pre, ch) => pre + ch.toUpperCase());
  }

  return t;
}

/**
 * Kept for backwards compatibility. Performs a light formatting pass that
 * preserves manual line breaks (does NOT trim every line away).
 */
export function formatTextForDocument(text: string, lang: string = 'en-US'): string {
  return cleanSpacing(text, lang);
}

export function getFormattedDateTime(): string {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getFormattedDate(): string {
  const now = new Date();
  return now.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
