// Ruko's deterministic scorer. No AI, no network: the same words always give the same verdict.
//
// 9 signals, 1 point each:
//   authority, threat, money, otp, remote, video, secret, urgency, prize
// Immediate STOP (even with 1 point): otp, remote, or a transfer to a "safe"/unknown account.
// >= 2 points => STOP.  Otherwise => UNSURE.  There is deliberately NO "safe" verdict:
// Ruko can warn, but it can never promise that something is safe.

import { KEYWORDS, YES_WORDS, NO_WORDS } from './keywords.js';

export const POINT_SIGNALS = ['authority', 'threat', 'money', 'otp', 'remote', 'video', 'secret', 'urgency', 'prize'];
export const IMMEDIATE_SIGNALS = ['otp', 'remote', 'unknownAcct'];
export const ALL_SIGNALS = [...POINT_SIGNALS, 'unknownAcct'];

// Which signals are offered as tap choices for each of the 3 questions.
export const STEP_SIGNALS = [
  ['authority', 'threat', 'prize'],
  ['money', 'unknownAcct', 'otp', 'remote'],
  ['video', 'secret', 'urgency'],
];

const INVISIBLE = /[​‌‍⁠﻿]/g;

export function normalize(text) {
  return String(text ?? '')
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const isLatin = (kw) => /^[a-z0-9 ]+$/.test(kw);
const NEGATION = /\b(?:not|never|didn t|doesn t|don t|wasn t|weren t|no one|nobody)\b/;
const ACTION = /\b(?:ask(?:ed)?|request(?:ed)?|demand(?:ed)?|share(?:d)?|tell|told|give|gave|send|sent|install(?:ed)?|transfer(?:red)?|move|want(?:ed)?|need(?:ed)?)\b/;
const NEGATED_ACTION = new RegExp(`${NEGATION.source}\\s+(?:\\w+\\s+){0,1}${ACTION.source}\\s+(?:\\w+\\s+){0,3}$`);

function hasPositiveMatch(text, matcher) {
  const indexes = [];
  if (typeof matcher === 'string') {
    let from = 0;
    while (true) {
      const index = text.indexOf(matcher, from);
      if (index < 0) break;
      indexes.push(index);
      from = index + 1;
    }
  } else {
    for (const match of text.matchAll(new RegExp(matcher.source, matcher.flags + (matcher.flags.includes('g') ? '' : 'g')))) {
      indexes.push(match.index);
    }
  }
  return indexes.some((index) => {
    const preceding = text.slice(0, index).split(' ').slice(-7).join(' ');
    if (/\bnot only\b/.test(preceding)) return true;
    if (/(?:^|\s)no(?:\s+\w+){0,1}\s*$/.test(preceding)) return false;
    return !NEGATED_ACTION.test(preceding);
  });
}

// Pre-compile every keyword once.
const MATCHERS = Object.entries(KEYWORDS).map(([signal, langs]) => {
  const items = [];
  for (const list of Object.values(langs)) {
    for (const raw of list) {
      const kw = normalize(raw);
      if (!kw) continue;
      if (isLatin(kw)) {
        // Latin: match at a word start. Short words (<=4 chars, e.g. otp, pin, cbi) must be whole words
        // so "pin" does not match "pink"; longer ones may take suffixes ("arrested", "payments").
        const tail = kw.length <= 4 ? '(?![a-z0-9])' : '';
        items.push(new RegExp(`(?<![a-z0-9])${kw}${tail}`));
      } else {
        // Indic scripts attach suffixes to words, so plain substring matching is right.
        items.push(kw);
      }
    }
  }
  return { signal, items };
});

/** Which signals appear in this text? Returns a Set of signal names. */
export function detectSignals(text) {
  const t = normalize(text);
  const found = new Set();
  if (!t) return found;
  for (const { signal, items } of MATCHERS) {
    for (const it of items) {
      if (hasPositiveMatch(t, it)) {
        found.add(signal);
        break;
      }
    }
  }
  // A "safe account" style phrase is, by definition, a request to move money.
  if (found.has('unknownAcct')) found.add('money');
  return found;
}

/** Turn a set of signals into a verdict. Pure function. */
export function score(signals) {
  const set = new Set(signals);
  if (set.has('unknownAcct')) set.add('money');
  const points = POINT_SIGNALS.filter((s) => set.has(s));
  const immediate = IMMEDIATE_SIGNALS.filter((s) => set.has(s));
  const verdict = immediate.length > 0 || points.length >= 2 ? 'STOP' : 'UNSURE';
  // Reasons shown to the person: unknownAcct is shown instead of the generic money line.
  const reasons = ALL_SIGNALS.filter((s) => set.has(s) && !(s === 'money' && set.has('unknownAcct')));
  return { verdict, points: points.length, immediate, reasons };
}

/** Convenience: detect + score a single piece of text. */
export function analyze(text) {
  const signals = detectSignals(text);
  return { signals, ...score(signals) };
}

/** Spoken yes/no. Returns 'yes', 'no' or null when unclear. "No" wins when both appear. */
export function parseYesNo(text) {
  const t = normalize(text);
  if (!t) return null;
  const words = t.split(' ');
  const has = (group) =>
    group.latin.some((w) => words.includes(w)) || group.native.some((w) => t.includes(normalize(w)));
  if (has(NO_WORDS)) return 'no';
  if (has(YES_WORDS)) return 'yes';
  return null;
}
