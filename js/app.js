import { Buddy } from './avatar.js';
import { speak, listen, stopSpeaking, scorePronunciation, speechSupport } from './speech.js';
import { LANGUAGES, getLanguage } from './languages/index.js';

// ---------------- State ----------------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('lia:' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('lia:' + k, JSON.stringify(v)); },
};
let lang = getLanguage(store.get('lang', 'en'));
const view = document.getElementById('view');
const avatar = new Buddy(document.getElementById('buddy'));
const rateEl = document.getElementById('rate');
rateEl.value = store.get('rate', 0.9);
rateEl.addEventListener('change', () => store.set('rate', +rateEl.value));

function stats() { return store.get('stats:' + lang.code, { level: null, attempts: 0, scoreSum: 0, done: {} }); }
function saveStats(s) { store.set('stats:' + lang.code, s); }
function recordScore(score) { const s = stats(); s.attempts++; s.scoreSum += score; saveStats(s); }
function markDone(key) { const s = stats(); s.done[key] = true; saveStats(s); }

// ---------------- Helpers ----------------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// Bel talks to the learner casually in Spanish; she pops up, then hides again.
let belVoice = store.get('belVoice', true);
const plain = html => html.replace(/<span class="en">.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
function tell(msg, opts = {}) {
  avatar.say(msg, opts);
  if (opts.voice && belVoice) {
    speak(plain(msg), {
      lang: 'es-MX', rate: 1.05, pitch: 1.35,
      onstart: () => avatar.setState('talking'), onboundary: () => avatar.pulse(), onend: () => avatar.setState(null),
    }).then(() => { if (opts.thenEn) say(opts.thenEn); });
  } else if (opts.thenEn) say(opts.thenEn);
}

function say(text) {
  return speak(text, {
    lang: lang.speechLang,
    rate: +rateEl.value,
    onstart: () => avatar.setState('talking'),
    onboundary: () => avatar.pulse(),
    onend: () => avatar.setState(null),
  });
}

const sayBtn = (text, label = '🔊') => `<button class="icon-btn" data-say="${esc(text)}" title="Escuchar">${label}</button>`;
const micBtn = (text, label = '🎤') => `<button class="icon-btn" data-practice="${esc(text)}" title="Decirlo y calificar">${label}</button>`;

function scoreHTML(r) {
  const color = r.score >= 85 ? 'var(--good)' : r.score >= 60 ? 'var(--warn)' : 'var(--bad)';
  const words = r.words.map(w => `<span class="w-${w.grade}">${esc(w.word)}</span>`).join(' ');
  const msg = r.score >= 85 ? '¡Excelente!' : r.score >= 60 ? 'Bien, casi perfecto.' : 'Inténtalo otra vez.';
  return `<div class="score"><div class="ring" style="--p:${r.score};--c:${color}"><b>${r.score}</b></div>
    <div><div class="words">${words}</div><div class="heard">Escuché: "${esc(r.heard)}" · ${msg}</div></div></div>`;
}

function speechError(e) {
  const m = {
    unsupported: 'Tu navegador no permite reconocer voz. Prueba con Chrome o Edge.',
    'not-allowed': 'Necesito permiso para usar el micrófono. Revisa el ícono del candado en la barra de direcciones.',
    'no-speech': 'No escuché nada. Acércate al micrófono e intenta de nuevo.',
    'audio-capture': 'No encontré un micrófono.',
    network: 'El reconocimiento de voz necesita internet.',
    aborted: 'Grabación cancelada.',
  };
  return m[e.message] || 'Hubo un problema con el micrófono: ' + e.message;
}

// Listen to the learner and grade against `target`. Returns the result or null.
async function practice(target, resultEl, btn) {
  if (!speechSupport.stt) { tell(speechError(new Error('unsupported'))); return null; }
  try {
    btn?.classList.add('rec');
    avatar.setState('listening');
    tell('Te escucho… 👂');
    const res = await listen(lang.speechLang);
    avatar.setState('thinking');
    const r = scorePronunciation(target, res, lang);
    recordScore(r.score);
    if (resultEl) resultEl.innerHTML = scoreHTML(r);
    avatar.setState(null);
    avatar.react(r.score >= 60 ? 'happy' : 'sad');
    tell(r.score >= 85 ? `¡Muy bien! ${r.score}/100 🎉` : r.score >= 60 ? `${r.score}/100. ¡Vas bien! Revisa las palabras en amarillo.` : `${r.score}/100. Escucha otra vez y repite despacio.`);
    return r;
  } catch (e) {
    avatar.setState(null);
    tell(speechError(e));
    return null;
  } finally {
    btn?.classList.remove('rec');
  }
}

// Global click delegation for listen / practice buttons.
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]');
  if (s) { say(s.dataset.say); return; }
  const p = e.target.closest('[data-practice]');
  if (p) {
    const host = p.closest('.say, .practice-host') || p.parentElement;
    let out = host.nextElementSibling?.classList.contains('result') ? host.nextElementSibling : null;
    if (!out) { out = document.createElement('div'); out.className = 'result'; host.after(out); }
    practice(p.dataset.practice, out, p);
  }
});

function sayRow(en, es) {
  return `<div class="say">${sayBtn(en)}${micBtn(en)}<div class="txt"><div class="en">${esc(en)}</div>${es ? `<div class="es">${esc(es)}</div>` : ''}</div></div>`;
}

function quizBlock(questions, onFinish) {
  const wrap = document.createElement('div');
  let i = 0, correct = 0;
  const render = () => {
    if (i >= questions.length) {
      wrap.innerHTML = `<div class="feedback ${correct === questions.length ? 'ok' : 'info'}">Resultado: ${correct} de ${questions.length} correctas.</div>
        <button class="btn ghost" style="margin-top:.6rem">Repetir</button>`;
      wrap.querySelector('button').onclick = () => { i = 0; correct = 0; render(); };
      onFinish?.(correct, questions.length);
      return;
    }
    const q = questions[i];
    wrap.innerHTML = `<div class="muted small">Pregunta ${i + 1} de ${questions.length}</div>
      <div class="row"><b>${esc(q.q)}</b>${q.audio ? sayBtn(q.audio, '🔊') : ''}</div>
      <div class="options">${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`;
    if (q.audio) setTimeout(() => say(q.audio), 300);
    wrap.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      wrap.querySelectorAll('.opt').forEach(x => x.disabled = true);
      wrap.querySelector(`[data-k="${q.answer}"]`).classList.add('correct');
      if (k === q.answer) { correct++; avatar.react('happy'); tell(pick(['¡Correcto! ✨', '¡Eso es! 🌟', '¡Muy bien! 🌼']), { ms: 1800 }); }
      else { b.classList.add('wrong'); avatar.react('sad'); tell(`Casi. La respuesta es: <b>${esc(q.options[q.answer])}</b>`); }
      setTimeout(() => { i++; render(); }, 1300);
    });
  };
  render();
  return wrap;
}

// ---------------- Views ----------------
const routes = {};

routes[''] = () => {
  const s = stats();
  const avg = s.attempts ? Math.round(s.scoreSum / s.attempts) : null;
  const hour = new Date().getHours();
  const saludo = hour < 12 ? '¡Buenos días!' : hour < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  const first = !store.get('met', false);
  const tiles = [
    ['conversations', '💬', 'Charlar', 'Situaciones de todos los días: el café, el aeropuerto, el médico…'],
    ['pronunciation', '🗣️', 'Pronunciar', 'Repite conmigo y te digo qué tal sonó cada palabra.'],
    ['structure', '🧩', 'Armar oraciones', 'El orden de las palabras, con colores y piezas para mover.'],
    ['grammar', '📘', 'Gramática', 'Explicada fácil, con ejemplos y un mini-juego.'],
    ['numbers', '🔢', 'Números', 'Escucha, escribe y di números sin trabarte.'],
    ['dates', '📅', 'Fechas y hora', 'Días, meses, años y cómo decir la hora.'],
    ['test', '🎯', 'Mi nivel', 'Un test cortito para saber por dónde empezar.'],
  ];
  view.innerHTML = `
    <section class="welcome">
      <img src="assets/bel.jpg" alt="Bel, un pequeño espíritu del bosque con sombrero de campanilla" />
      <div>
        <h1>${saludo} Soy Bel 🌿</h1>
        <p class="hi">${first ? 'Vivo en el bosque y me encantan los idiomas. Vamos a aprender ' + esc(lang.name.toLowerCase()) + ' juntos, poquito a poco y sin presión.' : s.level ? `Qué gusto verte otra vez. Vas en nivel <b>${s.level}</b>${avg ? ` y tu pronunciación va en <b>${avg}/100</b>` : ''}. ¿Qué te apetece hoy?` : '¡Qué bueno que volviste! ¿Qué te apetece hoy?'}</p>
        <p class="muted small" style="margin:0">¿Cómo te sientes hoy?</p>
        <div class="mood">
          ${s.level ? '<a class="main" href="#/conversations"><span>☕</span>Con ganas de charlar</a>' : '<a class="main" href="#/test"><span>🎯</span>Quiero saber mi nivel</a>'}
          <a href="#/smalltalk"><span>🌼</span>Hablemos un ratito</a>
          <a href="#/structure"><span>🌱</span>Empezar desde cero</a>
        </div>
      </div>
    </section>
    <div class="section-title"><h2>Senderos para aprender</h2><span class="muted small">elige el que quieras, no hay orden</span></div>
    <div class="grid">${tiles.map(([r, i, t, d]) => `<a class="tile" href="#/${r}"><div class="ico">${i}</div><h3>${t}</h3><p>${d}</p></a>`).join('')}</div>
    <div class="section-title"><h2>Idiomas</h2><span class="muted small">empezamos por inglés y vamos sumando</span></div>
    <div class="row">${LANGUAGES.map(l => `<span class="tile" style="padding:.5rem .9rem;box-shadow:none">${l.flag} ${l.name} ${l.ready ? '' : '<span class="tag" style="margin:0">pronto</span>'}</span>`).join('')}</div>`;
  if (first) {
    store.set('met', true);
    setTimeout(() => tell('¡Hola! Soy Bel. Si me necesitas, toca mi sombrerito aquí abajo 🌸', { voice: true, chips: [{ label: '¡Hola, Bel! 👋', onClick: () => smallTalkInvite() }, { label: 'Luego hablamos', onClick: () => avatar.hide() }] }), 700);
  }
};

// ---- Casual chat with Bel ----
const SMALL_TALK = [
  { q: 'How are you today?', es: '¿Cómo estás hoy?', ex: "I'm good, thanks! And you?" },
  { q: 'What did you have for breakfast?', es: '¿Qué desayunaste?', ex: 'I had coffee and some toast.' },
  { q: 'Do you like music?', es: '¿Te gusta la música?', ex: 'Yes, I love music. I listen to pop.' },
  { q: "What's the weather like today?", es: '¿Qué tal el clima hoy?', ex: "It's sunny and a little warm." },
  { q: 'What do you do on weekends?', es: '¿Qué haces los fines de semana?', ex: 'I usually rest and see my friends.' },
  { q: 'Do you have any pets?', es: '¿Tienes mascotas?', ex: 'Yes, I have a dog. His name is Max.' },
  { q: "What's your favorite food?", es: '¿Cuál es tu comida favorita?', ex: 'My favorite food is pizza.' },
  { q: 'Where would you like to travel?', es: '¿A dónde te gustaría viajar?', ex: "I'd like to travel to Japan." },
];
let lastTalk = -1;
function smallTalk() {
  let k; do { k = Math.floor(Math.random() * SMALL_TALK.length); } while (k === lastTalk);
  lastTalk = k;
  const t = SMALL_TALK[k];
  const answer = async () => {
    if (!speechSupport.stt) { tell(speechError(new Error('unsupported')), { chips: [{ label: 'Ok', onClick: () => avatar.hide() }] }); return; }
    try {
      avatar.setState('listening');
      tell('Te escucho… 👂', { hold: true });
      const res = await listen(lang.speechLang);
      avatar.setState(null);
      avatar.react('happy');
      const nice = pick(['¡Me encanta!', '¡Qué bien!', '¡Te entendí perfecto!', '¡Genial!', '¡Bien dicho!']);
      tell(`${nice} Dijiste: <i>"${esc(res.transcript)}"</i><br><span class="small muted">Otra forma natural de decirlo:</span><span class="en">${esc(t.ex)}</span>`, {
        chips: [{ label: '🔊 Escuchar', onClick: () => say(t.ex) }, { label: 'Otra pregunta ✨', onClick: smallTalk }, { label: 'Ya me voy 👋', onClick: () => tell('¡Nos vemos! Aquí estaré 🌿', { ms: 2500 }) }],
      });
    } catch (e) {
      avatar.setState(null);
      tell(speechError(e), { chips: [{ label: '🎤 Intentar otra vez', onClick: () => answer() }, { label: 'Otra pregunta', onClick: smallTalk }] });
    }
  };
  tell(`Te pregunto algo en inglés 😊<span class="en">${esc(t.q)}</span><span class="small muted">(${esc(t.es)})</span>`, {
    chips: [
      { label: '🎤 Responder', onClick: () => answer() },
      { label: '🔊 Otra vez', onClick: () => say(t.q) },
      { label: '💡 Ayúdame', onClick: () => tell(`Podrías decir algo así:<span class="en">${esc(t.ex)}</span>`, { chips: [{ label: '🎤 Responder', onClick: () => answer() }, { label: '🔊 Escuchar', onClick: () => say(t.ex) }] }) },
      { label: 'Otra pregunta', onClick: smallTalk },
    ],
  });
  setTimeout(() => say(t.q), 250);
}
function smallTalkInvite() {
  tell('¡Hola! ¿Charlamos un ratito en inglés? Yo pregunto y tú respondes, sin presión.', {
    voice: true,
    chips: [{ label: '¡Sí, dale! 🌼', onClick: smallTalk }, { label: 'Una frase del día', onClick: phraseOfDay }, { label: '¿Qué me recomiendas?', onClick: recommend }, { label: 'Ahora no', onClick: () => avatar.hide() }],
  });
}
function phraseOfDay() {
  const all = lang.pronunciation.flatMap(p => p.items).filter(([en]) => en.includes(' '));
  const [en, es] = all[(new Date().getDate() + Math.floor(Math.random() * 5)) % all.length];
  const again = { label: 'Otra frase', onClick: phraseOfDay };
  tell(`Frase para hoy:<span class="en">${esc(en)}</span><span class="small muted">${esc(es)}</span>`, {
    chips: [
      { label: '🔊 Escuchar', onClick: () => say(en) },
      { label: '🎤 Repetir', onClick: async () => { const r = await practice(en, null, null); if (r) tell(`¡${r.score}/100! ${r.score >= 85 ? 'Suenas muy natural 🌟' : r.score >= 60 ? 'Muy bien, casi perfecto.' : 'Escúchala otra vez y repite despacito.'}`, { chips: [{ label: '🔊 Escuchar', onClick: () => say(en) }, again] }); } },
      again,
    ],
  });
  say(en);
}
function recommend() {
  const s = stats();
  if (!s.level) return tell('Primero hagamos el test de nivel, es cortito y así sé cómo ayudarte 💙', { chips: [{ label: 'Vamos 🎯', onClick: () => { location.hash = '#/test'; } }] });
  const go = ['A1', 'A2'].includes(s.level) ? ['structure', 'Armar oraciones'] : ['conversations', 'Charlar'];
  tell(`Con tu nivel <b>${s.level}</b> te recomiendo <b>${go[1]}</b>. ¡Y practicar un poquito cada día!`, { chips: [{ label: 'Ir allá →', onClick: () => { location.hash = '#/' + go[0]; } }] });
}
avatar.onPoke = () => (avatar.root.classList.contains('open') ? avatar.hide() : smallTalkInvite());
routes['smalltalk'] = () => { routes[''](); setTimeout(smallTalk, 200); };

routes['test'] = () => {
  tell('Tranqui, no es un examen 😊 Algunas preguntas tienen audio: toca 🔊 si quieres oírlas otra vez.');
  const qs = lang.levelTest;
  const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
  let i = 0; const answers = [];
  view.innerHTML = `<a class="back" href="#/">← Inicio</a><div class="card"><h2>Test de nivel</h2><div class="progress"><div style="width:0"></div></div><div id="tq"></div></div>`;
  const bar = view.querySelector('.progress > div'), box = view.querySelector('#tq');
  const finish = () => {
    const by = {};
    order.forEach(l => by[l] = { ok: 0, n: 0 });
    qs.forEach((q, k) => { by[q.level].n++; if (answers[k]) by[q.level].ok++; });
    let level = 'A1';
    for (const l of order) { if (by[l].ok / by[l].n >= 0.5) level = l; else break; }
    const total = answers.filter(Boolean).length;
    const s = stats(); s.level = level; saveStats(s);
    avatar.react('happy');
    tell(`¡Listo! Tu nivel es <b>${level}</b>. ¡Muy bien hecho! 🌟`, { voice: true });
    box.innerHTML = `<div style="text-align:center"><div class="level-badge">${level}</div>
      <p style="margin-top:1rem"><b>${lang.levelInfo[level]}</b></p>
      <p class="muted">${total} de ${qs.length} respuestas correctas.</p>
      <table>${order.map(l => `<tr><td>${l}</td><td>${by[l].ok} / ${by[l].n}</td></tr>`).join('')}</table>
      <div class="row" style="justify-content:center"><a class="btn accent" href="#/${['A1', 'A2'].includes(level) ? 'structure' : 'conversations'}">Empezar a practicar</a><button class="btn ghost" id="again">Repetir test</button></div></div>`;
    box.querySelector('#again').onclick = () => routes['test']();
  };
  const render = () => {
    bar.style.width = (i / qs.length * 100) + '%';
    if (i >= qs.length) { finish(); return; }
    const q = qs[i];
    box.innerHTML = `<div class="muted small">Pregunta ${i + 1} de ${qs.length} · nivel ${q.level}</div>
      <div class="row" style="margin-top:.4rem"><b style="font-size:1.1rem">${esc(q.q)}</b>${q.audio ? sayBtn(q.audio) : ''}</div>
      <div class="options">${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
      <div class="row" style="margin-top:.8rem"><button class="btn ghost sm" id="skip">No lo sé</button></div>`;
    if (q.audio) setTimeout(() => say(q.audio), 350);
    const next = ok => { answers[i] = ok; i++; setTimeout(render, 600); };
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      box.querySelectorAll('.opt').forEach(x => x.disabled = true);
      b.classList.add(+b.dataset.k === q.answer ? 'correct' : 'wrong');
      next(+b.dataset.k === q.answer);
    });
    box.querySelector('#skip').onclick = () => next(false);
  };
  render();
};

routes['structure'] = () => {
  const st = lang.structure;
  tell('Mira los colores: cada uno es una pieza de la oración. Toca 🔊 para oír y 🎤 para repetir.');
  const seg = ([t, r]) => `<span class="seg ${r}">${esc(t)}<small>${st.legend.find(l => l[0] === r)?.[1] || ''}</small></span>`;
  view.innerHTML = `<a class="back" href="#/">← Inicio</a>
    <div class="card"><h2>Estructura y orden de las oraciones</h2>
      <p class="muted">El inglés tiene un orden de palabras mucho más fijo que el español. Si aprendes estos patrones, construirás oraciones correctas desde el primer día.</p>
      <div class="legend">${st.legend.map(([r, n]) => `<span class="seg ${r}">${n}</span>`).join('')}</div>
    </div>
    ${st.rules.map(rule => `<div class="card"><h3>${rule.title}</h3><p>${rule.text}</p>
      ${rule.examples.map(ex => { const sentence = ex.segs.map(s => s[0]).join(' ') + (/^(do|does|did|where|what|are|is|can|how|when|why)$/i.test(ex.segs[0][0]) ? '?' : '.'); return `<div class="say practice-host">${sayBtn(sentence)}${micBtn(sentence)}<div class="txt"><div>${ex.segs.map(seg).join(' ')}</div><div class="es">${esc(ex.es)}</div></div></div>`; }).join('')}
      ${rule.extra ? `<div class="tip">${rule.extra}</div>` : ''}</div>`).join('')}
    <div class="card" id="builder-card"><h2>🧩 Ordena la oración</h2><div id="builder"></div></div>`;
  const host = view.querySelector('#builder');
  let order = shuffle(st.exercises), idx = 0;
  const renderEx = () => {
    const ex = order[idx % order.length];
    const words = ex.en.split(' ');
    const chips = shuffle(words.map((w, k) => ({ w, k })));
    let built = [];
    host.innerHTML = `<p>Traduce ordenando las palabras: <b>${esc(ex.es)}</b></p>
      <div class="builder" id="slot"><span class="muted small">Toca las palabras en orden…</span></div>
      <div class="chips">${chips.map(c => `<button class="chip" data-k="${c.k}">${esc(c.w)}</button>`).join('')}</div>
      <div class="row" style="margin-top:.8rem"><button class="btn green" id="check">Comprobar</button><button class="btn ghost" id="undo">↶ Borrar</button><span class="spacer"></span><button class="btn ghost" id="next">Siguiente →</button></div>
      <div id="fb"></div>`;
    const slot = host.querySelector('#slot');
    const draw = () => {
      slot.innerHTML = built.length ? built.map(c => `<span class="chip">${esc(c.w)}</span>`).join('') : '<span class="muted small">Toca las palabras en orden…</span>';
      host.querySelectorAll('.chips .chip').forEach(b => b.classList.toggle('used', built.some(x => x.k == b.dataset.k)));
    };
    host.querySelectorAll('.chips .chip').forEach(b => b.onclick = () => { built.push(chips.find(c => c.k == b.dataset.k)); draw(); });
    host.querySelector('#undo').onclick = () => { built.pop(); draw(); };
    host.querySelector('#next').onclick = () => { idx++; renderEx(); };
    host.querySelector('#check').onclick = () => {
      const attempt = built.map(c => c.w).join(' ');
      const fb = host.querySelector('#fb');
      if (attempt === ex.en) {
        avatar.react('happy'); tell('¡Perfecto! Ahora dila en voz alta 🎤');
        markDone('structure:' + ex.en);
        fb.innerHTML = `<div class="feedback ok">¡Correcto!</div><div class="say practice-host">${sayBtn(ex.en + '.')}${micBtn(ex.en)}<div class="txt en">${esc(ex.en)}.</div></div>`;
        say(ex.en);
      } else {
        avatar.react('sad'); tell('Revisa el orden: sujeto, auxiliar, verbo, objeto, lugar, tiempo.');
        fb.innerHTML = `<div class="feedback no">Todavía no. ${built.length < words.length ? 'Te faltan palabras.' : 'El orden no es correcto.'}</div>`;
      }
    };
  };
  renderEx();
};

routes['grammar'] = (id) => {
  if (id) return grammarTopic(id);
  tell('Elige el tema que quieras. Te lo explico fácil y al final jugamos un poquito.');
  const s = stats();
  view.innerHTML = `<a class="back" href="#/">← Inicio</a><div class="card"><h2>Gramática</h2><p class="muted">Explicaciones en español, pensadas para hispanohablantes.</p></div>
    <div class="grid">${lang.grammar.map(g => `<a class="tile" href="#/grammar/${g.id}"><h3>${esc(g.title)}</h3><span class="tag">${g.level}</span> ${s.done['grammar:' + g.id] ? '<span class="tag">✓ hecho</span>' : ''}</a>`).join('')}</div>`;
};

function grammarTopic(id) {
  const g = lang.grammar.find(x => x.id === id);
  if (!g) { location.hash = '#/grammar'; return; }
  tell(`Tema: <b>${esc(g.title)}</b>. Lee, escucha los ejemplos y luego haz el quiz.`);
  view.innerHTML = `<a class="back" href="#/grammar">← Gramática</a>
    <div class="card"><h2>${esc(g.title)} <span class="tag" style="font-size:.8rem">${g.level}</span></h2>${g.html}</div>
    <div class="card"><h3>Ejemplos</h3>${g.examples.map(([en, es]) => sayRow(en, es)).join('')}</div>
    <div class="card"><h3>Mini-quiz</h3><div id="quiz"></div></div>`;
  view.querySelector('#quiz').append(quizBlock(g.quiz, (c, n) => { if (c / n >= 0.6) markDone('grammar:' + g.id); }));
}

routes['numbers'] = () => {
  tell('Escribe cualquier número y te digo cómo suena. ¡O juguemos a adivinar!');
  view.innerHTML = `<a class="back" href="#/">← Inicio</a>
    <div class="card"><h2>Números</h2>${lang.numbersGuide}</div>
    <div class="card"><h3>Conversor</h3>
      <div class="row"><input type="number" id="numIn" value="1987" style="max-width:200px" /><button class="btn" id="numSay">🔊 Escuchar</button></div>
      <p class="big" id="numOut" style="margin-top:.6rem"></p><p class="muted" id="numOrd"></p></div>
    <div class="card"><h3>Práctica</h3>
      <div class="tabs"><button class="on" data-t="listen">👂 Escucha y escribe</button><button data-t="speak">🎤 Di el número</button></div>
      <div id="numPractice"></div></div>`;
  const inp = view.querySelector('#numIn'), out = view.querySelector('#numOut'), ord = view.querySelector('#numOrd');
  const upd = () => { const n = parseInt(inp.value, 10); if (isNaN(n) || Math.abs(n) > 999999999999) { out.textContent = '—'; ord.textContent = ''; return; } out.textContent = lang.numberToWords(n); ord.innerHTML = n > 0 && n < 1e6 ? `Ordinal: <b>${lang.ordinalShort(n)}</b> · ${lang.ordinalWords(n)}` : ''; };
  inp.oninput = upd; upd();
  view.querySelector('#numSay').onclick = () => say(out.textContent);
  const ph = view.querySelector('#numPractice');
  const ranges = [[0, 20], [10, 99], [100, 999], [1000, 9999], [10000, 999999]];
  let lvl = 1;
  const listenMode = () => {
    const n = rand(...ranges[lvl]);
    ph.innerHTML = `<p>Escucha el número y escríbelo con cifras.</p>
      <div class="row"><button class="btn" id="play">🔊 Escuchar</button><input type="number" id="ans" style="max-width:200px" placeholder="Tu respuesta" /><button class="btn green" id="ok">Comprobar</button>
      <select id="lvl">${['0–20', '10–99', '100–999', '1.000–9.999', '10.000+'].map((t, k) => `<option value="${k}" ${k === lvl ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div id="fb"></div>`;
    const play = () => say(lang.numberToWords(n));
    ph.querySelector('#play').onclick = play; setTimeout(play, 300);
    ph.querySelector('#lvl').onchange = e => { lvl = +e.target.value; listenMode(); };
    const check = () => {
      const a = parseInt(ph.querySelector('#ans').value, 10);
      const fb = ph.querySelector('#fb');
      if (a === n) { avatar.react('happy'); tell('¡Bien escuchado!'); fb.innerHTML = `<div class="feedback ok">¡Correcto! ${n} = ${lang.numberToWords(n)}</div>`; setTimeout(listenMode, 1500); }
      else { avatar.react('sad'); fb.innerHTML = `<div class="feedback no">Era <b>${n}</b> (${lang.numberToWords(n)}). <button class="btn sm ghost" id="nx">Otro</button></div>`; ph.querySelector('#nx').onclick = listenMode; }
    };
    ph.querySelector('#ok').onclick = check;
    ph.querySelector('#ans').onkeydown = e => { if (e.key === 'Enter') check(); };
  };
  const speakMode = () => {
    const n = rand(...ranges[lvl]);
    const words = lang.numberToWords(n);
    ph.innerHTML = `<p>Di este número en voz alta:</p><div class="practice-host"><div class="row"><span class="big">${n.toLocaleString('en-US')}</span>${micBtn(words, '🎤')}${sayBtn(words)}<button class="btn ghost sm" id="nx">Otro →</button></div></div><div class="result"></div>
      <p class="muted small">Se dice: <span id="hint" style="filter:blur(5px);cursor:pointer" title="Toca para ver">${esc(words)}</span></p>`;
    ph.querySelector('#hint').onclick = e => e.target.style.filter = 'none';
    ph.querySelector('#nx').onclick = speakMode;
  };
  view.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    view.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    b.dataset.t === 'listen' ? listenMode() : speakMode();
  });
  listenMode();
};

routes['dates'] = () => {
  tell('Toca un día o un mes para escucharlo. Después practicamos fechas juntos.');
  const today = new Date();
  const iso = today.toISOString().slice(0, 10);
  view.innerHTML = `<a class="back" href="#/">← Inicio</a>
    <div class="card"><h2>Fechas y hora</h2>
      <h3>Días de la semana</h3><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(k => `<button class="chip" data-say="${lang.DAYS[k][0]}">${lang.DAYS[k][0]} <span class="muted small">${lang.DAYS[k][1]}</span></button>`).join('')}</div>
      <h3 style="margin-top:1rem">Meses</h3><div class="chips">${lang.MONTHS.map(m => `<button class="chip" data-say="${m[0]}">${m[0]} <span class="muted small">${m[1]}</span></button>`).join('')}</div>
      <div style="margin-top:1rem">${lang.datesGuide}</div></div>
    <div class="card"><h3>Conversor de fechas</h3>
      <div class="row"><input type="date" id="dIn" value="${iso}" style="padding:.5rem;border-radius:12px;border:1.5px solid var(--line)" /></div>
      <div id="dOut" style="margin-top:.6rem"></div></div>
    <div class="card"><h3>Práctica</h3>
      <div class="tabs"><button class="on" data-t="say">🎤 Di la fecha</button><button data-t="listen">👂 Escucha y elige</button><button data-t="time">⏰ Di la hora</button></div>
      <div id="dPractice"></div></div>`;
  const dIn = view.querySelector('#dIn'), dOut = view.querySelector('#dOut');
  const upd = () => {
    const [y, m, d] = dIn.value.split('-').map(Number);
    if (!y) return;
    const dt = new Date(y, m - 1, d);
    dOut.innerHTML = ['US', 'UK'].map(st => `<div class="say">${sayBtn(lang.dateToWords(dt, st))}${micBtn(lang.dateToWords(dt, st))}<div class="txt"><div class="en">${st === 'US' ? '🇺🇸' : '🇬🇧'} ${esc(lang.dateWritten(dt, st))}</div><div class="es">${esc(lang.dateToWords(dt, st))}</div></div></div>`).join('');
  };
  dIn.onchange = upd; upd();
  const ph = view.querySelector('#dPractice');
  const randDate = () => new Date(rand(1950, 2035), rand(0, 11), rand(1, 28));
  const sayMode = () => {
    const dt = randDate(); const words = lang.dateToWords(dt, 'US');
    ph.innerHTML = `<p>Di esta fecha en voz alta (formato EE. UU.):</p><div class="practice-host"><div class="row"><span class="big" style="font-size:1.5rem">${esc(lang.dateWritten(dt, 'US'))}</span>${micBtn(words)}${sayBtn(words)}<button class="btn ghost sm" id="nx">Otra →</button></div></div><div class="result"></div>
      <p class="muted small">Se dice: <span id="hint" style="filter:blur(5px);cursor:pointer">${esc(words)}</span></p>`;
    ph.querySelector('#hint').onclick = e => e.target.style.filter = 'none';
    ph.querySelector('#nx').onclick = sayMode;
  };
  const fmtEs = dt => `${lang.DAYS[dt.getDay()][1]} ${dt.getDate()} de ${lang.MONTHS[dt.getMonth()][1]} de ${dt.getFullYear()}`;
  const listenMode = () => {
    const dt = randDate();
    const opts = [dt];
    while (opts.length < 4) {
      const v = new Date(dt); const t = rand(0, 2);
      if (t === 0) v.setDate(v.getDate() + pick([-10, -2, 1, 10, 3]));
      if (t === 1) v.setMonth(v.getMonth() + pick([-1, 1, 2]));
      if (t === 2) v.setFullYear(v.getFullYear() + pick([-10, 10, 1, -1]));
      if (!opts.some(o => o.getTime() === v.getTime())) opts.push(v);
    }
    const q = { q: 'Escucha la fecha y elige la correcta', audio: lang.dateToWords(dt, pick(['US', 'UK'])), options: [], answer: 0 };
    const sh = shuffle(opts);
    q.options = sh.map(fmtEs); q.answer = sh.indexOf(dt);
    ph.innerHTML = '';
    ph.append(quizBlock([q], () => setTimeout(listenMode, 1200)));
  };
  const timeMode = () => {
    const h = rand(1, 12), m = pick([0, 5, 10, 15, 20, 30, 40, 45, 50, rand(1, 59)]);
    const t = lang.timeToWords(h, m);
    const shown = `${h}:${String(m).padStart(2, '0')}`;
    ph.innerHTML = `<p>Di esta hora. Vale cualquiera de las dos formas.</p><div class="practice-host"><div class="row"><span class="big">⏰ ${shown}</span><button class="icon-btn" id="mic" title="Decirlo">🎤</button>${sayBtn(t.digital)}<button class="btn ghost sm" id="nx">Otra →</button></div></div><div class="result"></div>
      <p class="muted small">Formas: <b>${esc(t.digital)}</b> · <b>${esc(t.classic)}</b></p>`;
    ph.querySelector('#nx').onclick = timeMode;
    ph.querySelector('#mic').onclick = async e => {
      const btn = e.currentTarget;
      if (!speechSupport.stt) { tell(speechError(new Error('unsupported'))); return; }
      try {
        btn.classList.add('rec'); avatar.setState('listening'); tell('Te escucho… 👂');
        const res = await listen(lang.speechLang);
        const a = scorePronunciation(t.digital, res, lang), b = scorePronunciation(t.classic, res, lang);
        const r = a.score >= b.score ? a : b;
        recordScore(r.score);
        ph.querySelector('.result').innerHTML = scoreHTML(r);
        avatar.setState(null); avatar.react(r.score >= 60 ? 'happy' : 'sad');
        tell(r.score >= 60 ? '¡Bien dicho!' : 'Inténtalo otra vez, despacio.');
      } catch (err) { avatar.setState(null); tell(speechError(err)); } finally { btn.classList.remove('rec'); }
    };
  };
  view.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    view.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    ({ say: sayMode, listen: listenMode, time: timeMode })[b.dataset.t]();
  });
  sayMode();
};

routes['conversations'] = (id) => {
  if (id) return conversation(id);
  tell('Elige una situación. Yo hago un papel y tú el otro, ¡como un juego! 🎭');
  const s = stats();
  view.innerHTML = `<a class="back" href="#/">← Inicio</a><div class="card"><h2>Conversaciones cotidianas</h2><p class="muted">Escucha el diálogo completo y luego practícalo: yo digo mis líneas y tú dices las tuyas con el micrófono.</p></div>
    <div class="grid">${lang.conversations.map(c => `<a class="tile" href="#/conversations/${c.id}"><div class="ico">${c.icon}</div><h3>${esc(c.title)}</h3><span class="tag">${c.level}</span> ${s.done['conv:' + c.id] ? '<span class="tag">✓ hecho</span>' : ''}</a>`).join('')}</div>`;
};

function conversation(id) {
  const c = lang.conversations.find(x => x.id === id);
  if (!c) { location.hash = '#/conversations'; return; }
  tell(`<b>${esc(c.title)}</b>. Toca "Escuchar" para oír el diálogo, o "Practicar" y hablamos tú y yo.`);
  view.innerHTML = `<a class="back" href="#/conversations">← Conversaciones</a>
    <div class="card"><div class="row"><h2 style="margin:0">${c.icon} ${esc(c.title)}</h2><span class="spacer"></span>
      <button class="btn" id="playAll">🔊 Escuchar</button><button class="btn mic" id="role">🎭 Practicar mi parte</button><button class="btn ghost" id="stop">⏹</button>
      <label class="small"><input type="checkbox" id="showEs" checked /> Traducción</label></div>
      <div class="dialog" id="dlg" style="margin-top:1rem">${c.lines.map(([who, en, es], k) => `<div class="line ${who}" data-k="${k}"><div class="who">${who === 'A' ? 'Bel' : 'Tú'}</div><div><div class="msg">${esc(en)}<span class="es">${esc(es)}</span></div><div class="row ctrl" style="margin-top:.3rem">${sayBtn(en)}${who === 'B' ? micBtn(en) : ''}</div><div class="result"></div></div></div>`).join('')}</div></div>`;
  const dlg = view.querySelector('#dlg');
  view.querySelector('#showEs').onchange = e => dlg.classList.toggle('hide-es', !e.target.checked);
  let run = 0;
  const lineEl = k => dlg.querySelector(`[data-k="${k}"]`);
  const highlight = k => { dlg.querySelectorAll('.line').forEach(l => l.classList.remove('current')); if (k != null) { lineEl(k).classList.add('current'); lineEl(k).scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
  view.querySelector('#stop').onclick = () => { run++; stopSpeaking(); highlight(null); tell('Pausado.'); };
  view.querySelector('#playAll').onclick = async () => {
    const my = ++run;
    for (let k = 0; k < c.lines.length; k++) { if (my !== run) return; highlight(k); await say(c.lines[k][1]); await new Promise(r => setTimeout(r, 350)); }
    highlight(null);
  };
  view.querySelector('#role').onclick = async () => {
    const my = ++run; const scores = [];
    for (let k = 0; k < c.lines.length; k++) {
      if (my !== run) return;
      const [who, en] = c.lines[k];
      highlight(k);
      if (who === 'A') { tell('Escucha…'); await say(en); await new Promise(r => setTimeout(r, 300)); continue; }
      // Learner's turn: listen, allow retry, continue when satisfied.
      const el = lineEl(k);
      tell('Tu turno: di la frase resaltada 🎤');
      const result = await new Promise(resolve => {
        const ctrl = document.createElement('div');
        ctrl.className = 'row turn';
        ctrl.style.marginTop = '.3rem';
        ctrl.innerHTML = `<button class="btn mic sm" data-a="rec">🎤 Hablar</button><button class="btn ghost sm" data-a="skip">Saltar</button>`;
        el.querySelector('.result').before(ctrl);
        let last = null;
        ctrl.onclick = async e => {
          const a = e.target.closest('button')?.dataset.a;
          if (a === 'skip' || a === 'next') { ctrl.remove(); resolve(last); }
          if (a === 'rec') {
            const r = await practice(en, el.querySelector('.result'), e.target.closest('button'));
            if (my !== run) { ctrl.remove(); resolve(null); return; }
            if (r) { last = r; if (!ctrl.querySelector('[data-a=next]')) ctrl.insertAdjacentHTML('beforeend', '<button class="btn green sm" data-a="next">Continuar →</button>'); }
            if (r && r.score >= 85) { setTimeout(() => { if (ctrl.isConnected) { ctrl.remove(); resolve(r); } }, 1200); }
          }
        };
        setTimeout(() => ctrl.querySelector('[data-a=rec]')?.click(), 400);
      });
      if (result) scores.push(result.score);
    }
    highlight(null);
    if (my !== run) return;
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    if (avg >= 60) markDone('conv:' + c.id);
    avatar.react(avg >= 60 ? 'happy' : 'sad');
    tell(scores.length ? `¡Conversación terminada! Tu pronunciación media: <b>${avg}/100</b>.` : 'Conversación terminada.');
  };
}

routes['pronunciation'] = () => {
  tell('Escucha 🔊, repite 🎤 y te digo qué tal sonó: verde es perfecto, amarillo casi, rojo para repasar.');
  view.innerHTML = `<a class="back" href="#/">← Inicio</a>
    <div class="card"><h2>Pronunciación</h2><p class="muted">Los sonidos que más cuestan a los hispanohablantes. Tu nota se calcula comparando lo que reconoce el micrófono con la frase objetivo.</p>
      <div class="row small"><span class="w-ok">● bien</span><span class="w-near">● casi</span><span class="w-bad">● repasar</span></div></div>
    <div class="card"><h3>Practica cualquier frase</h3>
      <div class="practice-host"><div class="row"><input type="text" id="free" value="I would like a cup of coffee, please." style="flex:1;min-width:220px" /><button class="btn" id="freeSay">🔊</button><button class="btn mic" id="freeMic">🎤 Decir</button></div></div><div class="result" id="freeRes"></div></div>
    ${lang.pronunciation.map(p => `<div class="card"><h3>${esc(p.title)}</h3><div class="tip">${p.tip}</div>${p.items.map(([en, es]) => sayRow(en, es)).join('')}</div>`).join('')}`;
  const free = view.querySelector('#free');
  view.querySelector('#freeSay').onclick = () => say(free.value);
  view.querySelector('#freeMic').onclick = e => practice(free.value, view.querySelector('#freeRes'), e.currentTarget);
};

// ---------------- Router & shell ----------------
function router() {
  stopSpeaking();
  avatar.setState(null);
  avatar.hide();
  const [, name = '', arg] = location.hash.replace(/^#\/?/, '#/').split('/');
  (routes[name] || routes[''])(arg ? decodeURIComponent(arg) : undefined);
  document.querySelectorAll('.mainnav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + name));
  document.getElementById('mainnav').classList.remove('open');
  window.scrollTo({ top: 0 });
}

const sel = document.getElementById('langSelect');
sel.innerHTML = LANGUAGES.map(l => `<option value="${l.code}" ${l.ready ? '' : 'disabled'} ${l.code === lang.code ? 'selected' : ''}>${l.flag} ${l.name}${l.ready ? '' : ' (pronto)'}</option>`).join('');
sel.onchange = () => { lang = getLanguage(sel.value); store.set('lang', lang.code); router(); };
document.getElementById('menuBtn').onclick = () => document.getElementById('mainnav').classList.toggle('open');

const sup = [];
if (!speechSupport.tts) sup.push('<span class="warn">Tu navegador no tiene voz (síntesis).</span>');
if (!speechSupport.stt) sup.push('<span class="warn">Tu navegador no reconoce voz: usa Chrome o Edge para hablar.</span>');
document.getElementById('support').innerHTML = sup.join(' ') || '🔊 Voz y 🎤 micrófono listos';
const vb = document.getElementById('voiceBtn');
const paintVoice = () => { vb.classList.toggle('off', !belVoice); vb.textContent = belVoice ? '🔔 Bel habla' : '🔕 Bel callada'; };
vb.onclick = () => { belVoice = !belVoice; store.set('belVoice', belVoice); paintVoice(); if (belVoice) tell('¡Hola de nuevo! 🌸', { voice: true, ms: 2000 }); else { stopSpeaking(); avatar.hide(); } };
paintVoice();

window.addEventListener('hashchange', router);
router();
