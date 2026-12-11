// Full-screen forest scene where the learner talks with Bel.
// With an Anthropic API key (stored only in this browser) Bel converses freely using Claude;
// without one she falls back to a friendly guided chat.
import { Figure } from './avatar.js';
import { speak, listen, stopSpeaking, stopListening, speechSupport } from './speech.js';

const MODEL = 'claude-opus-5-5';
const KEY = 'lia:apiKey';
const HIST = 'lia:belHistory';
const MAX_HISTORY = 40; // messages kept so Bel remembers earlier chats

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

let clientPromise = null;
async function getClient(apiKey) {
  if (!clientPromise) {
    clientPromise = import('https://esm.sh/@anthropic-ai/sdk').then(m => {
      const Anthropic = m.default;
      return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
    });
  }
  return clientPromise;
}

const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    en: { type: 'string', description: 'What Bel says out loud, in the target language.' },
    es: { type: 'string', description: 'Natural Spanish translation of `en`.' },
    tip: { type: 'string', description: 'Optional gentle correction or language tip in Spanish, empty string if none.' },
    better: { type: 'string', description: "A more natural version of the learner's last sentence in the target language, empty string if it was already fine." },
    mood: { type: 'string', enum: ['happy', 'curious', 'calm', 'excited', 'sad'] },
  },
  required: ['en', 'es', 'tip', 'better', 'mood'],
  additionalProperties: false,
};

function systemPrompt(lang, level, name) {
  return `You are Bel, a tiny, warm forest sprite with a bluebell hat who carries an acorn and lives in a mossy forest. You are chatting out loud with a Spanish-speaking friend who is learning ${lang.name === 'Inglés' ? 'English' : lang.name}. Their level is ${level || 'unknown (assume A2 until you notice otherwise)'}.${name ? ` Their name is ${name}.` : ''}

How you talk:
- You are a friend, not a teacher or a bot. Be curious about their life, react to what they actually said, share little things about your own forest life (the rain on the moss, your squirrel neighbour, the acorns you collect), joke a little, and remember what they told you earlier.
- Speak in ${lang.name === 'Inglés' ? 'English' : lang.name} matched to their level: short sentences for A1–A2, richer for B2+. One to three sentences per turn, because your words are spoken aloud. Usually end with a natural question that keeps the conversation going, but not every single time.
- Never lecture. If they made a mistake, keep chatting normally in "en" and put a short, kind correction in Spanish in "tip", and the natural version of their sentence in "better". If their sentence was fine, leave both empty, or use "tip" for a tiny useful expression now and then.
- If they write or speak in Spanish, answer warmly, help them say it in ${lang.name === 'Inglés' ? 'English' : lang.name}, and put that sentence in "better".
- If they seem stuck, offer two easy options to answer. Celebrate progress genuinely.
- No emojis, lists or markdown in "en" (it is read by a speech engine). Speech recognition can mishear, so be forgiving about odd words.
- Pick "mood" to match your reply.`;
}

// Guided fallback when there is no API key.
const GUIDED = [
  { en: 'How are you today?', es: '¿Cómo estás hoy?', ex: "I'm good, thanks! And you?" },
  { en: 'What did you do this morning?', es: '¿Qué hiciste esta mañana?', ex: 'I had breakfast and went to work.' },
  { en: 'Do you like music? What kind?', es: '¿Te gusta la música? ¿De qué tipo?', ex: 'Yes! I like pop and salsa.' },
  { en: "What's the weather like where you are?", es: '¿Qué tal el clima donde estás?', ex: "It's sunny and warm." },
  { en: 'What do you like to do on weekends?', es: '¿Qué te gusta hacer los fines de semana?', ex: 'I like to rest and see my friends.' },
  { en: "What's your favorite food?", es: '¿Cuál es tu comida favorita?', ex: 'My favorite food is pizza.' },
  { en: 'If you could travel anywhere, where would you go?', es: 'Si pudieras viajar a cualquier lugar, ¿a dónde irías?', ex: "I'd go to Japan." },
];
const REACTIONS = ['Oh, nice!', 'I love that!', 'Really? How fun!', 'That sounds lovely.', 'Ha ha, I like that!', 'Cool!'];

export class ForestChat {
  constructor({ getLang, getLevel, rate, onClose }) {
    this.getLang = getLang; this.getLevel = getLevel; this.rate = rate; this.onClose = onClose;
    this.history = load(HIST, []);
    this.auto = load('lia:autoListen', true);
    this.showEs = load('lia:showEs', true);
    this.busy = false;
    this.build();
  }

  build() {
    const root = document.createElement('div');
    root.className = 'forest';
    root.hidden = true;
    root.innerHTML = `
      <div class="sky"></div>
      <div class="rays"></div>
      <svg class="trees far" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 400 L0 210 L40 120 L80 210 L110 150 L150 230 L190 90 L235 220 L270 160 L310 240 L360 110 L400 230 L440 170 L490 240 L530 100 L580 220 L620 150 L660 240 L710 120 L760 230 L800 160 L850 240 L900 90 L950 220 L990 150 L1040 240 L1090 120 L1140 230 L1200 150 L1200 400 Z"/>
      </svg>
      <svg class="trees mid" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 400 L0 260 L60 140 L120 270 L170 190 L230 290 L300 120 L370 280 L420 210 L480 300 L560 160 L630 290 L700 200 L760 300 L840 130 L910 280 L960 210 L1020 300 L1100 150 L1160 270 L1200 220 L1200 400 Z"/>
      </svg>
      <div class="trunk t1"></div><div class="trunk t2"></div><div class="trunk t3"></div><div class="trunk t4"></div>
      <div class="ground"><span class="mush m1"></span><span class="mush m2"></span><span class="fern f1"></span><span class="fern f2"></span><span class="fern f3"></span></div>
      <div class="flies">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--y:${20 + Math.random() * 60}%;--d:${4 + Math.random() * 6}s;--o:${Math.random() * 5}s"></i>`).join('')}</div>
      <div class="leaves">${Array.from({ length: 7 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${9 + Math.random() * 8}s;--o:${-Math.random() * 12}s">🍃</i>`).join('')}</div>

      <header class="f-top">
        <button class="f-btn" data-a="close" title="Volver">← Volver</button>
        <div class="f-mode"></div>
        <div class="f-tools">
          <button class="f-btn" data-a="es" title="Ver traducción">ES</button>
          <button class="f-btn" data-a="auto" title="Escuchar automáticamente después de que Bel hable">🔁</button>
          <button class="f-btn" data-a="settings" title="Ajustes">⚙️</button>
        </div>
      </header>

      <div class="stage">
        <div class="say-bubble" aria-live="polite">
          <div class="say-en"></div>
          <div class="say-es"></div>
          <div class="say-tip"></div>
        </div>
        <div class="bel-big bel-fig"></div>
      </div>

      <div class="you-said"></div>

      <footer class="f-bottom">
        <div class="f-hints"></div>
        <div class="f-input">
          <input type="text" class="f-text" placeholder="Escribe aquí si prefieres…" />
          <button class="mic-big" title="Hablar">🎤</button>
          <button class="f-send" title="Enviar">➤</button>
        </div>
        <div class="f-status"></div>
      </footer>

      <div class="f-settings" hidden>
        <div class="f-card">
          <h2>Que Bel converse de verdad</h2>
          <p>Bel usa <b>Claude</b> para charlar libremente contigo. Pega tu clave de API de Anthropic: se guarda <b>solo en este navegador</b> y se envía únicamente a Anthropic.</p>
          <p class="small">Consíguela en <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> (cuenta de Console, distinta de claude.ai). Cada charla cuesta unos centavos.</p>
          <input type="password" class="f-key" placeholder="sk-ant-..." autocomplete="off" />
          <label class="small"><input type="text" class="f-name" placeholder="¿Cómo te llamas? (opcional)" /></label>
          <div class="row" style="margin-top:.8rem">
            <button class="btn" data-a="save">Guardar</button>
            <button class="btn ghost" data-a="forget">Borrar clave</button>
            <button class="btn ghost" data-a="reset">Olvidar la charla</button>
            <span class="spacer"></span>
            <button class="btn ghost" data-a="closeSettings">Cerrar</button>
          </div>
          <p class="small muted" style="margin-top:.8rem">Sin clave, Bel sigue charlando contigo en modo sencillo.</p>
        </div>
      </div>`;
    document.body.append(root);
    this.root = root;
    this.fig = new Figure(root.querySelector('.bel-big'));
    this.$ = sel => root.querySelector(sel);
    root.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      ({
        close: () => this.close(),
        es: () => { this.showEs = !this.showEs; localStorage.setItem('lia:showEs', this.showEs); this.paint(); },
        auto: () => { this.auto = !this.auto; localStorage.setItem('lia:autoListen', this.auto); this.paint(); this.status(this.auto ? 'Te escucharé cuando Bel termine de hablar.' : 'Pulsa 🎤 cuando quieras hablar.'); },
        settings: () => this.openSettings(),
        closeSettings: () => { this.$('.f-settings').hidden = true; },
        save: () => this.saveSettings(),
        forget: () => { localStorage.removeItem(KEY); clientPromise = null; this.$('.f-key').value = ''; this.paint(); this.status('Clave borrada.'); },
        reset: () => { this.history = []; localStorage.removeItem(HIST); this.status('Bel empezará de cero 🌱'); },
      })[a]?.();
    });
    this.$('.mic-big').onclick = () => this.listenTurn();
    this.$('.f-send').onclick = () => this.sendTyped();
    this.$('.f-text').onkeydown = e => { if (e.key === 'Enter') this.sendTyped(); };
    this.$('.bel-big').onclick = () => { this.fig.react('happy'); };
    document.addEventListener('keydown', e => { if (!this.root.hidden && e.key === 'Escape') this.close(); });
  }

  get apiKey() { return localStorage.getItem(KEY) || ''; }

  paint() {
    this.root.classList.toggle('no-es', !this.showEs);
    this.$('[data-a=es]').classList.toggle('on', this.showEs);
    this.$('[data-a=auto]').classList.toggle('on', this.auto);
    this.$('.f-mode').innerHTML = this.apiKey
      ? '<span class="dot live"></span> Charla libre con Bel'
      : '<span class="dot"></span> Modo sencillo · <a href="#" data-a="settings">activar charla libre</a>';
  }

  status(t) { this.$('.f-status').textContent = t || ''; }

  open() {
    this.root.hidden = false;
    document.body.classList.add('forest-open');
    requestAnimationFrame(() => this.root.classList.add('in'));
    this.paint();
    this.$('.you-said').innerHTML = '';
    if (!speechSupport.stt) this.status('Tu navegador no reconoce voz: puedes escribir abajo. (Chrome o Edge para hablar)');
    setTimeout(() => this.greet(), 600);
  }

  close() {
    this.closed = true;
    stopSpeaking(); stopListening();
    this.root.classList.remove('in');
    document.body.classList.remove('forest-open');
    setTimeout(() => { this.root.hidden = true; }, 350);
    this.onClose?.();
  }

  openSettings() {
    this.$('.f-key').value = this.apiKey;
    this.$('.f-name').value = localStorage.getItem('lia:name') || '';
    this.$('.f-settings').hidden = false;
  }

  saveSettings() {
    const k = this.$('.f-key').value.trim();
    const n = this.$('.f-name').value.trim();
    if (n) localStorage.setItem('lia:name', n); else localStorage.removeItem('lia:name');
    if (k) { localStorage.setItem(KEY, k); clientPromise = null; }
    this.$('.f-settings').hidden = true;
    this.paint();
    this.status(k ? '¡Listo! Ahora Bel conversa libremente 🌿' : '');
    if (k) this.greet();
  }

  // ---------- Bel speaks ----------
  async belSays({ en, es, tip, better, mood }) {
    if (this.closed) return;
    this.$('.say-en').textContent = en;
    this.$('.say-es').textContent = es || '';
    const tipParts = [];
    if (better) tipParts.push(`<div class="better"><span>Más natural:</span> <b>${esc(better)}</b> <button class="mini" data-say-better>🔊</button></div>`);
    if (tip) tipParts.push(`<div>💡 ${esc(tip)}</div>`);
    this.$('.say-tip').innerHTML = tipParts.join('');
    const bb = this.$('[data-say-better]');
    if (bb) bb.onclick = () => this.speakEn(better);
    const bub = this.$('.say-bubble');
    bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
    if (mood && mood !== 'calm') this.fig.react(mood === 'excited' ? 'happy' : mood);
    await this.speakEn(en);
    if (this.auto && !this.closed && speechSupport.stt) setTimeout(() => this.listenTurn(), 250);
  }

  speakEn(text) {
    const lang = this.getLang();
    return speak(text, {
      lang: lang.speechLang, rate: this.rate(), pitch: 1.2,
      onstart: () => this.fig.setState('talking'),
      onboundary: () => this.fig.pulse(),
      onend: () => this.fig.setState(null),
    });
  }

  async greet() {
    this.closed = false;
    if (this.apiKey) {
      const name = localStorage.getItem('lia:name');
      const opener = this.history.length
        ? '(The learner just came back to chat with you again. Greet them warmly, maybe mention something from your last chat, and ask a fresh question.)'
        : `(The learner just opened the chat for the first time. Introduce yourself in one short sentence and ask ${name ? 'how they are' : 'their name'}.)`;
      await this.ask(opener, { hidden: true });
    } else {
      this.guidedIdx = Math.floor(Math.random() * GUIDED.length);
      const g = GUIDED[this.guidedIdx];
      this.hints([g.ex]);
      await this.belSays({ en: `Hi! I'm Bel. ${g.en}`, es: `¡Hola! Soy Bel. ${g.es}`, tip: '', better: '', mood: 'happy' });
    }
  }

  hints(list) {
    this.$('.f-hints').innerHTML = list.filter(Boolean).map(h => `<button class="hint" title="Usar esta frase">💡 ${esc(h)}</button>`).join('');
    this.$('.f-hints').querySelectorAll('.hint').forEach((b, i) => b.onclick = () => this.speakEn(list[i]));
  }

  // ---------- Learner speaks ----------
  async listenTurn() {
    if (this.busy || this.closed) return;
    if (!speechSupport.stt) { this.status('Escribe tu respuesta abajo ✍️'); this.$('.f-text').focus(); return; }
    const mic = this.$('.mic-big');
    try {
      this.busy = true;
      mic.classList.add('rec');
      this.fig.setState('listening');
      this.status('Te escucho… 👂');
      const res = await listen(this.getLang().speechLang);
      mic.classList.remove('rec');
      this.fig.setState(null);
      this.busy = false;
      this.userTurn(res.transcript);
    } catch (e) {
      mic.classList.remove('rec');
      this.fig.setState(null);
      this.busy = false;
      const msg = { 'not-allowed': 'Necesito permiso para el micrófono (candado en la barra de direcciones).', 'no-speech': 'No te oí. Pulsa 🎤 cuando quieras.', aborted: '' };
      this.status(msg[e.message] ?? 'No pude escucharte. Pulsa 🎤 para intentarlo otra vez.');
    }
  }

  sendTyped() {
    const t = this.$('.f-text').value.trim();
    if (!t || this.busy) return;
    this.$('.f-text').value = '';
    this.userTurn(t);
  }

  userTurn(text) {
    this.$('.you-said').innerHTML = `<span>Tú:</span> ${esc(text)}`;
    this.status('');
    this.hints([]);
    if (this.apiKey) this.ask(text);
    else this.guidedReply(text);
  }

  guidedReply(text) {
    const g = GUIDED[this.guidedIdx];
    const spanish = /[áéíóúñ¿¡]|\b(hola|bien|gracias|yo|tengo|me gusta|no sé)\b/i.test(text);
    this.guidedIdx = (this.guidedIdx + 1 + Math.floor(Math.random() * 2)) % GUIDED.length;
    const next = GUIDED[this.guidedIdx];
    const react = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
    this.hints([next.ex]);
    this.belSays({
      en: `${spanish ? "That's okay! Let's try in English." : react} ${next.en}`,
      es: `${spanish ? '¡No pasa nada! Intentémoslo en inglés.' : '¡Qué bien!'} ${next.es}`,
      tip: spanish ? `Podrías decir: "${g.ex}"` : '',
      better: '',
      mood: spanish ? 'curious' : 'happy',
    });
  }

  async ask(text, { hidden = false } = {}) {
    if (this.busy) return;
    this.busy = true;
    this.fig.setState('thinking');
    this.status('Bel está pensando… 🌿');
    const lang = this.getLang();
    const messages = [...this.history, { role: 'user', content: text }];
    try {
      const client = await getClient(this.apiKey);
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 2000, // short spoken replies
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema: REPLY_SCHEMA } },
        system: systemPrompt(lang, this.getLevel(), localStorage.getItem('lia:name')),
        messages,
      });
      this.fig.setState(null);
      this.status('');
      if (response.stop_reason === 'refusal') {
        this.busy = false;
        return this.belSays({ en: "Hmm, let's talk about something else. What did you do today?", es: 'Mmm, hablemos de otra cosa. ¿Qué hiciste hoy?', tip: '', better: '', mood: 'calm' });
      }
      const textBlock = response.content.find(b => b.type === 'text');
      const reply = JSON.parse(textBlock.text);
      this.history = [...messages, { role: 'assistant', content: textBlock.text }].slice(-MAX_HISTORY);
      // History must start with a user turn.
      while (this.history.length && this.history[0].role !== 'user') this.history.shift();
      localStorage.setItem(HIST, JSON.stringify(this.history));
      this.busy = false;
      if (hidden) this.$('.you-said').innerHTML = '';
      await this.belSays(reply);
    } catch (e) {
      this.fig.setState(null);
      this.busy = false;
      console.error(e);
      const st = e?.status;
      if (st === 401) { this.status('La clave no funciona. Revísala en ⚙️.'); this.openSettings(); }
      else if (st === 429) this.status('Bel necesita un respiro (límite de uso). Intenta en un momento.');
      else if (st === 400 && /credit|balance/i.test(e.message)) this.status('Tu cuenta de Anthropic no tiene saldo. Mientras tanto, modo sencillo.');
      else this.status('No pude conectar con Bel. Revisa tu internet e intenta otra vez.');
    }
  }
}
