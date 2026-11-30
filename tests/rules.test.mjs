import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, score, parseYesNo, detectSignals } from '../app/static/rules.js';
import { T } from '../app/static/translations.js';
import { STEP_SIGNALS, ALL_SIGNALS } from '../app/static/rules.js';

const v = (s) => analyze(s).verdict;

test('English scam script -> STOP', () => {
  const r = analyze('I am from the police, your parcel has drugs, send money now');
  assert.equal(r.verdict, 'STOP');
  assert.ok(r.points >= 3);
});
test('OTP alone is an immediate STOP', () => assert.equal(v('He asked for my OTP'), 'STOP'));
test('obviously negated OTP request is not a scam signal', () => {
  assert.equal(analyze('They did not ask for my OTP').signals.has('otp'), false);
  assert.equal(v('They did not ask for my OTP'), 'UNSURE');
  assert.equal(v('They asked for my OTP'), 'STOP');
});
test('remote app alone is an immediate STOP', () => assert.equal(v('install AnyDesk on your phone'), 'STOP'));
test('safe account is an immediate STOP and counts as money', () => {
  const r = analyze('transfer to the safe account');
  assert.equal(r.verdict, 'STOP');
  assert.ok(r.signals.has('money') && r.signals.has('unknownAcct'));
});
test('one non-critical signal -> UNSURE, never safe', () => {
  assert.equal(v('there is a lottery prize'), 'UNSURE');
  assert.equal(v('my nephew called to say hello'), 'UNSURE');
  for (const s of ['hello', '', 'prize']) assert.notEqual(v(s), 'SAFE');
});
test('two points -> STOP', () => assert.equal(v('they said arrest warrant and do it right now'), 'STOP'));
test('whole-word matching: pink/pineapple do not trigger "pin"', () => assert.equal(analyze('pink pineapple').points, 0));
test('Hindi (Devanagari)', () => assert.equal(v('मैं सीबीआई से बोल रहा हूँ, आपके नाम पर वारंट है'), 'STOP'));
test('Hinglish (Latin)', () => assert.equal(v('turant paise bhejo kisi ko mat batana'), 'STOP'));
test('Telugu', () => assert.equal(v('ఎవరికీ చెప్పొద్దు, ఇప్పుడే డబ్బు పంపండి'), 'STOP'));
test('Tamil', () => assert.equal(v('உடனே பணம் அனுப்புங்கள்'), 'STOP'));
test('Tamil OTP', () => assert.equal(v('ஓடிபி சொல்லுங்கள்'), 'STOP'));
test('Telugu OTP with zero-width joiner text', () => assert.equal(v('ఓటీపీ చెప్పండి'), 'STOP'));
test('score() from tapped signals', () => {
  assert.equal(score(['otp']).verdict, 'STOP');
  assert.equal(score(['urgency']).verdict, 'UNSURE');
  assert.equal(score(['urgency', 'secret']).verdict, 'STOP');
  assert.equal(score(['unknownAcct']).verdict, 'STOP');
  assert.deepEqual(score(['unknownAcct']).reasons, ['unknownAcct']);
});
test('yes/no parsing across languages', () => {
  assert.equal(parseYesNo('haan sahi hai'), 'yes');
  assert.equal(parseYesNo('nahi galat'), 'no');
  assert.equal(parseYesNo('అవును'), 'yes');
  assert.equal(parseYesNo('కాదు'), 'no');
  assert.equal(parseYesNo('ஆம்'), 'yes');
  assert.equal(parseYesNo('இல்லை'), 'no');
  assert.equal(parseYesNo('नहीं'), 'no');
  assert.equal(parseYesNo('blah'), null);
});
test('every language has every string the UI needs', () => {
  const keys = Object.keys(T.en).filter((k) => k !== 'noVoiceHelp'); // English-only help text
  for (const l of ['hi', 'te', 'ta']) {
    for (const k of keys) assert.ok(T[l][k] !== undefined, `${l} missing ${k}`);
    for (const s of ALL_SIGNALS) assert.ok(T[l].signals[s], `${l} missing signal ${s}`);
    assert.equal(T[l].q.length, 3);
  }
  assert.equal(STEP_SIGNALS.flat().length, ALL_SIGNALS.length);
});

test('sample scam scripts trigger the expected signals in every language', () => {
  for (const l of ['en', 'hi', 'te', 'ta']) {
    const [q1, q2, q3] = T[l].sample;
    const a = detectSignals(q1), b = detectSignals(q2), c = detectSignals(q3);
    assert.ok(a.has('authority') && a.has('threat'), `${l} q1: ${[...a]}`);
    assert.ok(b.has('otp') && b.has('remote'), `${l} q2: ${[...b]}`);
    assert.ok(c.has('secret') && c.has('urgency'), `${l} q3: ${[...c]}`);
    assert.equal(score([...a, ...b, ...c]).verdict, 'STOP');
  }
});
test('every signal has a spoken reason in every language, and a "what to say" line', () => {
  for (const l of ['en', 'hi', 'te', 'ta']) {
    for (const s of ALL_SIGNALS) assert.ok(T[l].reasonsSpoken[s], `${l} missing reasonsSpoken ${s}`);
    for (const k of ['sayLine', 'sayRemember', 'sayIntro', 'sayTitle', 'spokenWhy', 'sampleBtn']) assert.ok(T[l][k], `${l} ${k}`);
  }
});
