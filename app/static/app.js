// Ruko UI: language -> intro -> 3 spoken questions (with read-back + confirm) -> verdict.
// Voice in: browser SpeechRecognition (Chrome), or optional server STT (Sarvam) when a key is set.
// Voice out: speechSynthesis. The mic is paused while Ruko speaks so it never hears itself.
// Everything works by tapping or typing too. No audio is stored; only the last verdict is kept locally.

import { detectSignals, score, parseYesNo, STEP_SIGNALS } from './rules.js';
import { LANGS, T } from './translations.js';

const $ = (s) => document.querySelector(s);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

const state = {
  lang: 'en',
  step: 0,
  answers: [],            // per step: Set of signals the person confirmed
  retries: 0,             // unclear-voice attempts on this step
  tapOnly: false,         // voice given up on for this step
  token: 0,               // bumps whenever the screen changes; stale async work stops
  speaking: false,
  listening: false,
  awaiting: null,         // 'answer' | 'yesno' | null
  pendingText: '',
  pendingSignals: new Set(),
  micBlocked: false,
  voiceOK: true,
  voiceMode: SR ? 'browser' : 'none',
  cfg: { stt_available: false, stt_status: 'key not set' },
  family: '',
  timers: [],
  result: null,
  sample: false,          // demo mode: plays a scripted scam through the real flow
};

const t = (key, ...a) => {
  const v = T[state.lang][key] ?? T.en[key];
  return typeof v === 'function' ? v(...a) : v;
};
const code = () => LANGS[state.lang].code;

// ---------- screens ----------
function show(id) {
  state.token++;
  clearSilence();
  stopListening();
  try { window.speechSynthesis?.cancel(); } catch {}
  state.speaking = false;
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  $('#callFamily').hidden = !(id === 'screen-q');
  $('#langChip').hidden = id === 'screen-lang';
  window.scrollTo(0, 0);
}

function notice(msg) { $('#status').textContent = msg || ''; }
function banner(msg) { const b = $('#banner'); b.textContent = msg || ''; b.hidden = !msg; }

function applyStaticText() {
  document.documentElement.lang = LANGS[state.lang].code;
  $('#tagline').textContent = t('tagline');
  $('#langChip').textContent = LANGS[state.lang].label;
  $('#introText').textContent = t('intro');
  $('#familyLabel').textContent = t('familyLabel');
  $('#familyHint').textContent = t('familyHint');
  $('#startBtn').textContent = t('start');
  $('#sampleBtn').textContent = t('sampleBtn');
  $('#sampleBadge').textContent = t('sampleBadge');
  $('#sayTitle').textContent = t('sayTitle');
  $('#privacyNote').textContent = t('privacy');
  $('#micLabel').textContent = t('speak');
  $('#replayBtn').textContent = t('replay');
  $('#heardLabel').textContent = t('heard');
  $('#isRight').textContent = t('isRight');
  $('#yesBtn').textContent = t('yes');
  $('#noBtn').textContent = t('no');
  $('#typeLabel').textContent = t('typeLabel');
  $('#typeSend').textContent = t('send');
  $('#tapHint').textContent = t('tapHint');
  $('#whyLabel').textContent = t('why');
  $('#replayResult').textContent = t('replay');
  $('#alertFamily').textContent = t('alertFamily');
  $('#reportTitle').textContent = t('report');
  $('#reportBody').textContent = t('reportBody');
  $('#alreadySent').textContent = t('alreadySent');
  $('#call1930').textContent = t('call1930');
  $('#againBtn').textContent = t('startOver');
  $('#disclaimer').textContent = t('disclaimer');
  $('#callFamily').textContent = t('callFamily');
  $('#micBtn').hidden = state.voiceMode === 'none';
}

// ---------- speech out ----------
function voicesFor(lang) {
  const all = window.speechSynthesis?.getVoices?.() ?? [];
  const p = lang.slice(0, 2).toLowerCase();
  return all.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(p));
}

async function checkVoice() {
  if (!('speechSynthesis' in window)) return false;
  if (!speechSynthesis.getVoices().length) {
    await new Promise((res) => {
      speechSynthesis.addEventListener('voiceschanged', res, { once: true });
      setTimeout(res, 1200);
    });
  }
  return voicesFor(code()).length > 0;
}

function chime() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(); const g = ac.createGain();
    o.frequency.value = 660; g.gain.value = 0.15;
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.25);
  } catch {}
}

const ttsCache = new Map();
async function speakServer(text) {
  const key = code() + '|' + text;
  let b64 = ttsCache.get(key);
  if (!b64) {
    const r = await fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: code() }),
    });
    if (!r.ok) throw new Error(String(r.status));
    b64 = (await r.json()).audio;
    ttsCache.set(key, b64);
  }
  await new Promise((resolve, reject) => {
    const a = new Audio('data:audio/wav;base64,' + b64);
    state.speaking = true;
    a.onended = () => { state.speaking = false; resolve(); };
    a.onerror = () => { state.speaking = false; reject(new Error('play')); };
    a.play().catch((e) => { state.speaking = false; reject(e); });
  });
}

const hasBrowserVoice = () => 'speechSynthesis' in window && voicesFor(code()).length > 0;

function speak(text) {
  return new Promise(async (resolve) => {
    stopListening();
    if (!hasBrowserVoice()) {
      // No on-device voice for this language: try the optional server voice, else a chime + written text.
      if (state.cfg.tts_available) {
        try { await speakServer(text); return resolve(); } catch { /* fall through to chime */ }
      }
      chime();
      return resolve();
    }
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(guard); state.speaking = false; resolve(); };
    const guard = setTimeout(fin, Math.max(3500, text.length * 120)); // some browsers never fire onend
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = code();
      const v = voicesFor(code())[0];
      if (v) u.voice = v;
      u.rate = 0.88;
      u.onend = fin; u.onerror = fin;
      state.speaking = true;
      speechSynthesis.speak(u);
    } catch { fin(); }
  });
}

// ---------- speech in ----------
function clearSilence() { state.timers.forEach(clearTimeout); state.timers = []; $('#callFamily').classList.remove('pulse'); }

function startSilenceTimers(repeatFn) {
  clearSilence();
  const tok = state.token;
  // 6s of silence: say it again.  12s: highlight "Call my family".
  state.timers.push(setTimeout(() => { if (tok === state.token && state.awaiting) repeatFn(); }, 6000));
  state.timers.push(setTimeout(() => { if (tok === state.token) $('#callFamily').classList.add('pulse'); }, 12000));
}

function setMic(on) {
  state.listening = on;
  const b = $('#micBtn');
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  $('#micLabel').textContent = on ? t('listening') : t('speak');
}

let rec = null;
function stopListening() {
  if (rec) {
    rec.onresult = rec.onerror = rec.onend = null;
    try { rec.abort(); } catch {}
    rec = null;
  }
  if (mediaStop) { try { mediaStop(true); } catch {} }
  setMic(false);
}

let mediaStop = null;
async function listenServer(onResult, ms) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream);
    const chunks = [];
    let cancelled = false;
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      setMic(false);
      mediaStop = null;
      if (cancelled) return;
      notice('…');
      try {
        const fd = new FormData();
        fd.append('file', new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), 'clip.webm');
        fd.append('language', code());
        const r = await fetch('/api/stt', { method: 'POST', body: fd });
        if (!r.ok) throw new Error(String(r.status));
        const { transcript } = await r.json();
        notice('');
        onResult(transcript || '', 1);
      } catch { notice(t('networkErr')); enterTapOnly(); }
    };
    mediaStop = (cancel) => { cancelled = !!cancel; if (mr.state !== 'inactive') mr.stop(); };
    mr.start(); setMic(true);
    setTimeout(() => mediaStop && mediaStop(false), ms);
  } catch { state.micBlocked = true; notice(t('micBlocked')); enterTapOnly(); }
}

function listen(mode, onResult) {
  if (state.voiceMode === 'none' || state.micBlocked || state.speaking || state.tapOnly && mode === 'answer') return;
  stopListening();
  state.awaiting = mode;
  if (state.voiceMode === 'server') return listenServer(onResult, mode === 'yesno' ? 3000 : 7000);
  rec = new SR();
  rec.lang = code();
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  let got = false;
  rec.onresult = (e) => {
    got = true;
    const r = e.results[0][0];
    stopListening();
    clearSilence();
    onResult(r.transcript, r.confidence);
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      state.micBlocked = true; notice(t('micBlocked')); enterTapOnly();
    } else if (e.error === 'network' || e.error === 'language-not-supported') {
      if (state.cfg.stt_available) { state.voiceMode = 'server'; return; }
      state.micBlocked = true; notice(t('networkErr')); enterTapOnly();
    }
  };
  rec.onend = () => {
    setMic(false);
    // Chrome ends a session after a few silent seconds: quietly start another until the timers act.
    if (!got && state.awaiting === mode && !state.speaking && !state.micBlocked) {
      setTimeout(() => state.awaiting === mode && !state.listening && listen(mode, onResult), 250);
    }
  };
  try { rec.start(); setMic(true); } catch {}
}

// ---------- chips ----------
function renderChips() {
  const wrap = $('#chips');
  wrap.innerHTML = '';
  for (const sig of STEP_SIGNALS[state.step]) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.signal = sig;
    b.setAttribute('aria-pressed', String(state.answers[state.step]?.has(sig) ?? false));
    b.textContent = t('signals')[sig];
    b.onclick = () => toggleChip(sig);
    wrap.appendChild(b);
  }
  const none = document.createElement('button');
  none.type = 'button'; none.className = 'chip none'; none.dataset.signal = 'none';
  none.setAttribute('aria-pressed', String(state.noneChosen === true));
  none.textContent = t('none');
  none.onclick = () => toggleChip('none');
  wrap.appendChild(none);
}

function toggleChip(sig) {
  const set = (state.answers[state.step] ??= new Set());
  if (sig === 'none') {
    set.clear();
    state.noneChosen = !state.noneChosen;
  } else {
    state.noneChosen = false;
    set.has(sig) ? set.delete(sig) : set.add(sig);
  }
  renderChips();
  updateNext();
}

function updateNext() {
  const set = state.answers[state.step];
  $('#nextBtn').disabled = !((set && set.size > 0) || state.noneChosen);
}

// ---------- the 3 questions ----------
function setProgress() {
  document.querySelectorAll('.progress i').forEach((el, i) => el.classList.toggle('done', i <= state.step));
}

async function askQuestion(step) {
  show('screen-q');
  state.step = step; state.retries = 0; state.tapOnly = false; state.noneChosen = false;
  state.answers[step] = new Set();
  state.pendingText = ''; state.pendingSignals = new Set(); state.awaiting = null;
  const tok = state.token;
  setProgress();
  $('#sampleBadge').hidden = !state.sample;
  $('#qLabel').textContent = t('qLabel', step + 1);
  $('#qText').textContent = t('q')[step];
  $('#nextBtn').textContent = step === 2 ? t('seeResult') : t('next');
  $('#readback').hidden = true;
  $('#chips').classList.remove('emphasis');
  $('#typeInput').value = '';
  notice('');
  renderChips(); updateNext();
  await speakQuestionThenListen(tok);
}

async function speakQuestionThenListen(tok) {
  await speak(t('q')[state.step]);
  if (tok !== state.token) return;
  startAnswer(tok);
}

function startAnswer(tok) {
  if (tok !== state.token) return;
  $('#readback').hidden = true;
  state.awaiting = 'answer';
  if (state.sample) { setTimeout(() => tok === state.token && onAnswer(t('sample')[state.step], 0.95), 700); return; }
  if (state.voiceMode === 'none' || state.tapOnly) return;
  listen('answer', onAnswer);
  startSilenceTimers(async () => {
    state.awaiting = null; stopListening();
    await speak(t('q')[state.step]);
    if (tok === state.token) startAnswer(tok);
  });
}

async function onAnswer(text, conf, typed = false) {
  const tok = state.token;
  state.awaiting = null; clearSilence();
  const found = detectSignals(text);
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  const lowConf = conf > 0 && conf < 0.6;                // conf 0 means "not reported", not "bad"
  const tooShort = words < 3 && found.size === 0;         // 1-2 word answers are fine if we recognised a signal
  if (!typed && (lowConf || tooShort)) {
    state.retries++;
    if (state.retries >= 2) return enterTapOnly();
    notice(t('retry'));
    await speak(t('retry'));
    return tok === state.token && startAnswer(tok);
  }
  if (typed) {
    // Typed answers need no read-back: tick the matching boxes and let them press Next.
    const set = (state.answers[state.step] ??= new Set());
    found.forEach((s) => set.add(s));
    state.noneChosen = false;
    renderChips(); updateNext();
    notice(found.size ? '' : t('tapOnly'));
    return;
  }
  state.pendingText = text; state.pendingSignals = found;
  $("#heardText").textContent = text.trim();
  $('#readback').hidden = false;
  notice('');
  await speak(`${t('heard')} ${text}. ${t('isRight')}`);
  if (tok !== state.token) return;
  askYesNo(tok);
}

function askYesNo(tok, attempt = 0) {
  state.awaiting = 'yesno';
  if (state.sample) { setTimeout(() => tok === state.token && confirmYes(), 900); return; }
  if (state.voiceMode === 'none') return;
  listen('yesno', async (text) => {
    state.awaiting = null; clearSilence();
    const yn = parseYesNo(text);
    if (yn === 'yes') return confirmYes();
    if (yn === 'no') return confirmNo();
    if (attempt < 1 && tok === state.token) { await speak(t('isRight')); return tok === state.token && askYesNo(tok, attempt + 1); }
  });
  startSilenceTimers(async () => {
    state.awaiting = null; stopListening();
    await speak(`${t('heard')} ${state.pendingText}. ${t('isRight')}`);
    if (tok === state.token) askYesNo(tok, 1);
  });
}

function confirmYes() {
  const set = (state.answers[state.step] ??= new Set());
  state.pendingSignals.forEach((s) => set.add(s));
  state.noneChosen = state.pendingSignals.size === 0 && set.size === 0;
  advance();
}

async function confirmNo() {
  const tok = state.token;
  stopListening(); clearSilence();
  $('#readback').hidden = true;
  state.pendingText = ''; state.pendingSignals = new Set();
  state.retries++;
  if (state.retries >= 2) return enterTapOnly();
  notice(t('retry'));
  await speak(t('retry'));
  if (tok === state.token) startAnswer(tok);
}

async function enterTapOnly() {
  const tok = state.token;
  state.tapOnly = true; state.awaiting = null;
  stopListening(); clearSilence();
  $('#readback').hidden = true;
  $('#chips').classList.add('emphasis');
  notice(t('tapOnly'));
  await speak(t('tapOnly'));
  void tok;
}

function advance() {
  if (state.step < 2) return askQuestion(state.step + 1);
  showResult();
}

// ---------- result ----------
function allSignals() {
  const s = new Set();
  state.answers.forEach((set) => set?.forEach((x) => s.add(x)));
  return s;
}

function normalizePhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length === 10) return '91' + d;
  if (d.length === 12 && d.startsWith('91')) return d;
  if (d.length === 11 && d.startsWith('0')) return '91' + d.slice(1);
  return null;
}

async function showResult() {
  show('screen-result');
  const tok = state.token;
  const r = score(allSignals());
  state.result = r;
  const stop = r.verdict === 'STOP';
  const box = $('#verdict');
  box.className = 'verdict ' + (stop ? 'stop' : 'wait');
  $('#verdictTitle').textContent = stop ? t('stopTitle') : t('unsureTitle');
  const spoken = stop ? t('stopSpoken') : t('unsureSpoken');
  $('#verdictText').textContent = spoken;
  const spokenReasons = r.reasons.map((s) => t('reasonsSpoken')[s]);
  const why = spokenReasons.length ? ` ${t('spokenWhy')} ${spokenReasons.join('; ')}.` : '';
  const full = `${spoken}${why} ${t('sayIntro')} ${t('sayLine')}`;
  $('#sayLine').textContent = `“${t('sayLine')}”`;
  $('#sayRemember').textContent = t('sayRemember');

  const list = $('#whyList');
  list.innerHTML = '';
  const labels = r.reasons.map((s) => t('signals')[s]);
  if (!labels.length) { const li = document.createElement('li'); li.textContent = t('whyNone'); list.appendChild(li); }
  labels.forEach((l) => { const li = document.createElement('li'); li.textContent = l; list.appendChild(li); });

  const tpl = stop ? t('familyMsgStop') : t('familyMsgUnsure');
  const msg = tpl.replace('{reasons}', labels.length ? labels.join('; ') : '-');
  const num = normalizePhone(state.family);
  $('#alertFamily').href = `https://wa.me/${num ?? ''}?text=${encodeURIComponent(msg)}`;

  try {
    localStorage.setItem('ruko:last', JSON.stringify({ verdict: r.verdict, at: new Date().toISOString() }));
  } catch {}

  box.focus();
  $('#replayResult').onclick = () => speak(full);
  await speak(full);
  void tok;
}

// ---------- boot ----------
function showLastCheck() {
  try {
    const v = JSON.parse(localStorage.getItem('ruko:last') || 'null');
    if (v?.verdict) {
      const d = new Date(v.at).toLocaleDateString(code());
      const el = $('#lastCheck');
      el.textContent = `${t('lastCheck')}: ${v.verdict === 'STOP' ? t('stopTitle') : t('unsureTitle')} (${d})`;
      el.hidden = false;
    }
  } catch {}
}

function updateBanner() {
  const b = $('#banner');
  if (!SR && state.voiceMode !== 'server') { b.textContent = t('chromeBanner'); b.hidden = false; return; }
  if (!hasBrowserVoice() && !state.cfg.tts_available) {
    b.textContent = `${t('noVoice')}  ${T.en.noVoiceHelp(LANGS[state.lang].label)}`;
    b.hidden = false; return;
  }
  b.hidden = true;
}

function chooseLang(l) {
  state.lang = l;
  applyStaticText();
  show('screen-intro');
  showLastCheck();
  checkVoice().then((ok) => {
    state.voiceOK = ok;
    updateBanner();
  });
}

function wire() {
  const grid = $('#langGrid');
  for (const [k, v] of Object.entries(LANGS)) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = v.label; b.lang = v.code;
    b.onclick = () => chooseLang(k);
    grid.appendChild(b);
  }
  $('#langChip').onclick = () => { state.sample = false; show('screen-lang'); banner(''); };
  $('#sampleBtn').onclick = () => {
    state.sample = true;
    state.family = $('#familyInput').value;
    state.micBlocked = false;
    askQuestion(0);
  };
  $('#startBtn').onclick = () => {
    updateBanner();
    state.sample = false;
    state.family = $('#familyInput').value;
    state.micBlocked = false;
    askQuestion(0);
  };
  $('#micBtn').onclick = () => {
    if (state.listening) { stopListening(); state.awaiting = null; return; }
    const mode = state.awaiting === 'yesno' ? 'yesno' : 'answer';
    state.tapOnly = false; $('#chips').classList.remove('emphasis');
    listen(mode, mode === 'yesno' ? (txt) => { const y = parseYesNo(txt); y === 'yes' ? confirmYes() : y === 'no' ? confirmNo() : null; } : onAnswer);
  };
  $('#replayBtn').onclick = () => { const tok = state.token; stopListening(); speakQuestionThenListen(tok); };
  $('#yesBtn').onclick = () => confirmYes();
  $('#noBtn').onclick = () => confirmNo();
  $('#typeForm').onsubmit = (e) => {
    e.preventDefault();
    const v = $('#typeInput').value.trim();
    if (v) { onAnswer(v, 1, true); $('#typeInput').value = ''; }
  };
  $('#nextBtn').onclick = () => advance();
  $('#againBtn').onclick = () => show('screen-intro');
  $('#callFamily').onclick = () => {
    let num = normalizePhone(state.family);
    if (!num) {
      num = normalizePhone(window.prompt(t('familyLabel'), '') || '');
      if (!num) { banner(t('numberInvalid')); return; }
      state.family = num;
    }
    location.href = `tel:+${num}`;
  };
}

async function boot() {
  wire();
  try {
    const r = await fetch('/api/config');
    if (r.ok) state.cfg = await r.json();
  } catch {}
  if (!SR && state.cfg.stt_available) state.voiceMode = 'server';
  $('#sttStatus').textContent = `${state.cfg.stt_available ? T.en.sttReady : T.en.sttNotSet} · ${T.en.privacy}`;
  applyStaticText();
  if (!SR && state.voiceMode === 'none') banner(T.en.chromeBanner);
}
boot();

// Test hook (used by tests/e2e.py): lets automated tests feed a "spoken" transcript and yes/no.
window.__ruko = {
  say: (text, conf = 0.9) => onAnswer(text, conf),
  yes: () => confirmYes(),
  no: () => confirmNo(),
  state,
};
