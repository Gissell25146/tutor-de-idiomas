// Text-to-speech, speech recognition and pronunciation scoring (Web Speech API).

const synth = window.speechSynthesis;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let voices = [];
function loadVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

export const speechSupport = {
  tts: !!synth,
  stt: !!Recognition,
};

export function pickVoice(lang) {
  if (!voices.length) loadVoices();
  const base = lang.split('-')[0];
  const exact = voices.filter(v => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
  const pool = exact.length ? exact : voices.filter(v => v.lang.toLowerCase().startsWith(base));
  // Prefer natural/online/Google voices which usually sound better.
  const rank = v => (/natural|neural|online|google|samantha|aria|jenny|guy/i.test(v.name) ? 0 : 1) + (v.localService ? 0.5 : 0);
  return pool.sort((a, b) => rank(a) - rank(b))[0] || null;
}

let currentHooks = null;

export function speak(text, { lang = 'en-US', rate = 0.9, pitch = 1, onstart, onend, onboundary } = {}) {
  return new Promise(resolve => {
    if (!synth) { resolve(); return; }
    synth.cancel();
    if (currentHooks?.onend) currentHooks.onend();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    u.pitch = pitch;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    currentHooks = { onend };
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (currentHooks?.onend === onend) currentHooks = null;
      onend?.();
      resolve();
    };
    u.onstart = () => onstart?.();
    u.onboundary = e => onboundary?.(e);
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
    // Chrome sometimes never fires onend for long texts; safety net.
    setTimeout(finish, 1500 + text.length * 140 / rate);
  });
}

export function stopSpeaking() { synth?.cancel(); }

let activeRec = null;

export function listen(lang = 'en-US', { onstart } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) { reject(new Error('unsupported')); return; }
    stopSpeaking();
    activeRec?.abort();
    const rec = new Recognition();
    activeRec = rec;
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let got = false;
    rec.onstart = () => onstart?.();
    rec.onresult = e => {
      got = true;
      const res = e.results[0];
      const alternatives = Array.from(res).map(a => ({ transcript: a.transcript, confidence: a.confidence }));
      resolve({ transcript: alternatives[0].transcript, confidence: alternatives[0].confidence, alternatives });
    };
    rec.onerror = e => { if (!got) reject(new Error(e.error || 'error')); };
    rec.onend = () => { activeRec = null; if (!got) reject(new Error('no-speech')); };
    rec.start();
  });
}

export function stopListening() { activeRec?.stop(); }

// ---------- Scoring ----------

export function normalize(text, lang, variant = 0) {
  let t = String(text).toLowerCase();
  if (lang?.normalizeSpoken) t = lang.normalizeSpoken(t, variant);
  return t
    .replace(/[’‘`]/g, "'")
    .replace(/[-–—]/g, ' ')
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/'/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function similarity(a, b) {
  if (!a && !b) return 1;
  return 1 - lev(a, b) / Math.max(a.length, b.length);
}

// Align target words to heard words (DP on word similarity) and grade each word.
function alignScore(targetWords, heardWords) {
  const m = targetWords.length, n = heardWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const sim = (i, j) => similarity(targetWords[i], heardWords[j]);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const s = sim(i - 1, j - 1);
      dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1] + (s >= 0.5 ? s : 0));
    }
  }
  // backtrack
  const per = new Array(m).fill(0);
  let i = m, j = n;
  while (i > 0 && j > 0) {
    const s = sim(i - 1, j - 1);
    if (s >= 0.5 && Math.abs(dp[i][j] - (dp[i - 1][j - 1] + s)) < 1e-9) { per[i - 1] = s; i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  const extra = Math.max(0, n - m);
  const total = per.reduce((a, b) => a + b, 0) / Math.max(1, m + extra * 0.5);
  return { per, total };
}

export function scorePronunciation(target, result, lang) {
  const targetDisplay = String(target).replace(/\s+/g, ' ').trim().split(' ');
  // A display token like "twenty-six" may normalize to several words.
  const tokenParts = targetDisplay.map(w => normalize(w, lang).split(' ').filter(Boolean));
  const targetWords = tokenParts.flat();
  let best = null;
  const variants = lang?.spokenVariants || 1;
  for (const alt of result.alternatives || [{ transcript: result.transcript, confidence: result.confidence }]) {
    for (let v = 0; v < variants; v++) {
      const heard = normalize(alt.transcript, lang, v).split(' ').filter(Boolean);
      const { per, total } = alignScore(targetWords, heard);
      if (!best || total > best.total) best = { per, total, alt };
    }
  }
  const conf = best.alt.confidence || 0;
  let score = best.total * 100;
  if (conf > 0) score = score * 0.85 + conf * 100 * 0.15 * best.total;
  score = Math.round(Math.max(0, Math.min(100, score)));
  // Map display words to grades (skip display tokens that normalize to empty).
  let k = 0;
  const words = targetDisplay.map((w, i) => {
    const n = tokenParts[i].length;
    if (!n) return { word: w, grade: 'ok' };
    let sum = 0;
    for (let j = 0; j < n; j++) sum += best.per[k++] ?? 0;
    const s = sum / n;
    return { word: w, grade: s >= 0.85 ? 'ok' : s >= 0.5 ? 'near' : 'bad' };
  });
  return { score, words, heard: best.alt.transcript };
}
