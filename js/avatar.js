// Bel: a little bluebell forest sprite who pops up, chats casually and hides again.

export const SVG = `
<svg viewBox="0 0 200 285" aria-hidden="true">
  <defs>
    <linearGradient id="hatG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#cfe6f3"/>
      <stop offset="100%" stop-color="#93c2e2"/>
    </linearGradient>
    <radialGradient id="faceG" cx="45%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#d9ecee"/>
      <stop offset="100%" stop-color="#a9d0d6"/>
    </radialGradient>
    <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#b4d8dc"/>
      <stop offset="100%" stop-color="#86bcc4"/>
    </linearGradient>
  </defs>
  <ellipse cx="100" cy="276" rx="44" ry="6" fill="#2f4a2a" opacity=".18"/>
  <g class="body">
    <!-- legs -->
    <path d="M94 248 L93 272 M106 248 L107 272" stroke="#86bcc4" stroke-width="5" stroke-linecap="round"/>
    <!-- leafy dress -->
    <path d="M91 186 L109 186 C118 206 124 226 128 250 L114 242 L104 258 L96 242 L82 252 C80 228 84 206 91 186 Z" fill="url(#bodyG)" stroke="#78aab3" stroke-width="1.5"/>
    <path d="M100 192 L100 246 M100 210 L90 226 M100 214 L112 230" stroke="#78aab3" stroke-width="1.2" fill="none" opacity=".7"/>
    <!-- arms -->
    <g class="arm-r"><path d="M108 196 Q122 210 130 228" stroke="#9cc9cf" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>
    <g class="arm-l"><path d="M92 196 Q76 214 68 234" stroke="#9cc9cf" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <!-- acorn -->
      <g transform="translate(62 244)">
        <ellipse cx="0" cy="6" rx="12" ry="14" fill="#a8682f"/>
        <ellipse cx="-4" cy="2" rx="3" ry="6" fill="#c98b4c" opacity=".7"/>
        <path d="M-13 -2 Q0 -12 13 -2 Q14 2 0 3 Q-14 2 -13 -2 Z" fill="#7a4f2b"/>
        <path d="M-9 -3 L9 -3 M-11 0 L11 0 M-5 -7 L5 -7" stroke="#5d3b1f" stroke-width="1" opacity=".6"/>
        <path d="M0 -9 Q2 -14 5 -15" stroke="#5d3b1f" stroke-width="2" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <!-- side petals hanging behind face -->
    <ellipse cx="50" cy="140" rx="11" ry="22" fill="#8dbde0" transform="rotate(18 50 140)"/>
    <ellipse cx="150" cy="140" rx="11" ry="22" fill="#8dbde0" transform="rotate(-18 150 140)"/>
    <!-- face -->
    <ellipse cx="100" cy="150" rx="46" ry="40" fill="url(#faceG)"/>
    <ellipse cx="70" cy="167" rx="9" ry="5" fill="#f2a7b0" opacity=".55"/>
    <ellipse cx="130" cy="167" rx="9" ry="5" fill="#f2a7b0" opacity=".55"/>
    <g class="eye"><ellipse cx="80" cy="150" rx="10.5" ry="12.5" fill="#141414"/><circle class="glint" cx="84" cy="145" r="3.2" fill="#fff" opacity=".9"/><circle cx="77" cy="155" r="1.4" fill="#fff" opacity=".6"/></g>
    <g class="eye"><ellipse cx="120" cy="150" rx="10.5" ry="12.5" fill="#141414"/><circle class="glint" cx="124" cy="145" r="3.2" fill="#fff" opacity=".9"/><circle cx="117" cy="155" r="1.4" fill="#fff" opacity=".6"/></g>
    <path class="mouth" d="" fill="#5a2e2e" stroke="#2a2a2a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- bluebell hat -->
    <g class="hat">
      <path d="M100 38 Q126 6 150 16" stroke="#7fa86a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g class="flower" transform="translate(156 30)">
        <ellipse cx="0" cy="-9" rx="5.5" ry="8" fill="#9ec3f0"/>
        <ellipse cx="0" cy="-9" rx="5.5" ry="8" fill="#9ec3f0" transform="rotate(72)"/>
        <ellipse cx="0" cy="-9" rx="5.5" ry="8" fill="#9ec3f0" transform="rotate(144)"/>
        <ellipse cx="0" cy="-9" rx="5.5" ry="8" fill="#9ec3f0" transform="rotate(216)"/>
        <ellipse cx="0" cy="-9" rx="5.5" ry="8" fill="#9ec3f0" transform="rotate(288)"/>
        <circle r="3.5" fill="#d7e8a6"/>
      </g>
      <path d="M96 34 C74 40 66 72 56 98 C48 116 32 122 14 128 C32 137 52 133 64 126 C80 137 120 137 136 126 C148 133 168 137 186 128 C168 122 152 116 144 98 C134 72 126 40 104 34 Z" fill="url(#hatG)" stroke="#7fb0cf" stroke-width="1.5"/>
      <path d="M90 44 C82 70 76 96 70 122 M110 44 C118 70 124 96 130 122 M100 40 L100 130" stroke="#7fb0cf" stroke-width="1.2" fill="none" opacity=".55"/>
      <ellipse cx="84" cy="70" rx="7" ry="16" fill="#fff" opacity=".28" transform="rotate(18 84 70)"/>
    </g>
  </g>
</svg>`;

// Bel from the real 3D render: layered photo (head + body) with calm, natural motion,
// blinking eyelids, eye glints that look at the user, and a mouth that moves when she talks.
const BASE = new URL('../assets/', import.meta.url).href;
const OVERLAY = `
<svg class="bp-over" viewBox="0 0 380 568" aria-hidden="true">
  <defs>
    <linearGradient id="lidG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b4c55"/><stop offset="1" stop-color="#3f6f6c"/></linearGradient>
    <radialGradient id="blushG"><stop offset="0" stop-color="#ff9aa5" stop-opacity=".55"/><stop offset="1" stop-color="#ff9aa5" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="bp-blush" cx="128" cy="276" rx="20" ry="11" fill="url(#blushG)"/>
  <ellipse class="bp-blush" cx="250" cy="270" rx="20" ry="11" fill="url(#blushG)"/>
  <g class="bp-glints">
    <circle cx="146" cy="236" r="4.2" fill="#fff" opacity=".85"/><circle cx="133" cy="254" r="1.8" fill="#fff" opacity=".5"/>
    <circle cx="242" cy="232" r="4.2" fill="#fff" opacity=".85"/><circle cx="229" cy="250" r="1.8" fill="#fff" opacity=".5"/>
  </g>
  <ellipse class="bp-mouth" cx="182" cy="272" rx="8" ry="0" fill="#2a1717"/>
  <g class="bp-lids">
    <ellipse class="bp-lid" cx="140" cy="245" rx="25" ry="27" fill="url(#lidG)"/>
    <ellipse class="bp-lid" cx="235" cy="242" rx="23" ry="25" fill="url(#lidG)"/>
  </g>
  <g class="bp-flower" transform="translate(312 24)">
    <ellipse cx="0" cy="-9" rx="6" ry="9" fill="#a9c6f2"/><ellipse cx="0" cy="-9" rx="6" ry="9" fill="#9dbdee" transform="rotate(72)"/>
    <ellipse cx="0" cy="-9" rx="6" ry="9" fill="#a9c6f2" transform="rotate(144)"/><ellipse cx="0" cy="-9" rx="6" ry="9" fill="#9dbdee" transform="rotate(216)"/>
    <ellipse cx="0" cy="-9" rx="6" ry="9" fill="#a9c6f2" transform="rotate(288)"/><circle r="3.6" fill="#e6efb5"/>
  </g>
</svg>`;

let pointer = { x: innerWidth / 2, y: innerHeight / 2, t: 0 };
addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });

export class Figure {
  constructor(el) {
    this.el = el;
    el.classList.add('belp');
    el.insertAdjacentHTML('beforeend', `
      <div class="bp-shadow"></div>
      <div class="bp-body"><img src="${BASE}bel-body.png" alt="" draggable="false"></div>
      <div class="bp-head"><img src="${BASE}bel-head.png" alt="" draggable="false">${OVERLAY}</div>`);
    this.head = el.querySelector('.bp-head');
    this.body = el.querySelector('.bp-body');
    this.mouth = el.querySelector('.bp-mouth');
    this.lids = [...el.querySelectorAll('.bp-lid')];
    this.glints = el.querySelector('.bp-glints');
    this.flower = el.querySelector('.bp-flower');
    this.blushes = [...el.querySelectorAll('.bp-blush')];
    this.state = null; this.mood = 'idle';
    this.open = 0; this.target = 0;
    this.blink = 0; this.nextBlink = performance.now() + 1500;
    this.hop = 0; this.gaze = { x: 0, y: 0 };
    this.seed = Math.random() * 100;
    this.lids.forEach(l => l.style.transformOrigin = `${l.getAttribute('cx')}px ${+l.getAttribute('cy') - +l.getAttribute('ry')}px`);
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _loop(now) {
    const t = now / 1000 + this.seed;
    // --- gaze: look at the pointer if it moved recently, otherwise at the viewer with small drifts
    const r = this.el.getBoundingClientRect();
    let gx = Math.sin(t * 0.37) * 0.25, gy = Math.sin(t * 0.23) * 0.15;
    if (now - pointer.t < 4000 && r.width) {
      gx = Math.max(-1, Math.min(1, (pointer.x - (r.left + r.width / 2)) / (innerWidth / 2)));
      gy = Math.max(-1, Math.min(1, (pointer.y - (r.top + r.height * 0.4)) / (innerHeight / 2)));
    }
    if (this.state === 'listening') { gx *= 0.3; gy = 0.1; }
    if (this.state === 'thinking') { gx = 0.6; gy = -0.7; }
    this.gaze.x += (gx - this.gaze.x) * 0.06;
    this.gaze.y += (gy - this.gaze.y) * 0.06;

    // --- calm idle motion (layered slow sines), talking adds a soft nod
    const talk = this.state === 'talking';
    let tilt = Math.sin(t * 0.55) * 1.6 + Math.sin(t * 0.21) * 0.8 + this.gaze.x * 2.2;
    let hy = Math.sin(t * 1.1) * 1.2 + (talk ? Math.sin(t * 7) * 1.4 : 0);
    let hx = this.gaze.x * 3;
    if (this.state === 'listening') tilt += 5;            // curious head tilt
    if (this.mood === 'sad') { tilt -= 3; hy += 4; }
    const breathe = 1 + Math.sin(t * 1.6) * 0.012;
    // hop for happy moments (smooth, decaying)
    this.hop *= 0.92;
    const lift = -Math.abs(Math.sin(this.hop * 6)) * this.hop * 14;
    this.head.style.transform = `translate(${hx}px, ${hy + lift}px) rotate(${tilt}deg)`;
    this.body.style.transform = `translateY(${lift}px) scale(${1 + (breathe - 1) * 0.5}, ${breathe})`;
    this.el.style.setProperty('--sway', `${Math.sin(t * 0.4) * 1.2}deg`);

    // --- eyes
    this.glints.setAttribute('transform', `translate(${this.gaze.x * 4} ${this.gaze.y * 3})`);
    if (now > this.nextBlink) { this.blinkStart = now; this.nextBlink = now + 2500 + Math.random() * 4000; if (Math.random() < 0.2) this.doubleBlink = now + 260; }
    if (this.doubleBlink && now > this.doubleBlink) { this.blinkStart = now; this.doubleBlink = 0; }
    const bt = this.blinkStart ? (now - this.blinkStart) / 170 : 2;
    const lid = bt < 1 ? Math.sin(bt * Math.PI) : (this.state === 'thinking' ? 0.25 : this.mood === 'happy' ? 0.18 : 0);
    this.lids.forEach(l => l.style.transform = `scaleY(${lid})`);

    // --- mouth
    if (talk) {
      this.target = Math.max(0, this.target - 0.35);
      if (Math.random() < 0.16) this.target = 2 + Math.random() * 4;
    } else this.target = 0;
    this.open += (this.target - this.open) * 0.3;
    this.mouth.setAttribute('ry', (this.open * 1.25).toFixed(2));
    this.mouth.setAttribute('rx', (7 + this.open * 0.5).toFixed(2));

    // --- flower & blush
    this.flower.setAttribute('transform', `translate(312 24) scale(1.5) rotate(${Math.sin(t * 0.9) * 10})`);
    const blush = this.mood === 'happy' ? 1 : 0.55;
    this.blushes.forEach(b => b.style.opacity = blush);
    requestAnimationFrame(this._loop);
  }

  pulse() { this.target = 4 + Math.random() * 2; }

  setState(state) {
    this.state = state;
    this.el.classList.toggle('listening', state === 'listening');
  }

  react(mood) {
    this.mood = mood === 'excited' ? 'happy' : mood;
    if (this.mood === 'happy') this.hop = 1;
    clearTimeout(this._moodT);
    this._moodT = setTimeout(() => { this.mood = 'idle'; }, 2200);
  }
}

export class Buddy {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="buddy-bubble" role="status" aria-live="polite">
        <button class="buddy-x" title="Cerrar" aria-label="Cerrar">×</button>
        <div class="buddy-text"></div>
        <div class="buddy-chips"></div>
      </div>
      <button class="buddy-char" title="Hablar con Bel" aria-label="Hablar con Bel"></button>`;
    this.el = root.querySelector('.buddy-char');
    this.fig = new Figure(this.el);
    this.text = root.querySelector('.buddy-text');
    this.chips = root.querySelector('.buddy-chips');
    root.querySelector('.buddy-x').onclick = () => this.hide();
    this.el.onclick = () => this.onPoke?.();
  }

  pulse() { this.fig.pulse(); }
  react(mood) { this.fig.react(mood); }

  setState(state) {
    this.fig.setState(state);
    if (state) this.peek();
    else if (!this.holding) { clearTimeout(this._hideT); this._hideT = setTimeout(() => this.hide(), 4500); }
  }

  // Show a message. chips: [{label, onClick}] ; hold: keep open until closed.
  say(html, { chips = [], hold = false, ms } = {}) {
    this.text.innerHTML = html;
    this.chips.innerHTML = '';
    chips.forEach(ch => {
      const b = document.createElement('button');
      b.className = 'bchip';
      b.innerHTML = ch.label;
      b.onclick = () => ch.onClick();
      this.chips.append(b);
    });
    this.root.classList.add('open', 'out');
    clearTimeout(this._hideT);
    this.holding = hold || chips.length > 0;
    if (!this.holding) {
      const t = ms ?? Math.min(9000, 3500 + html.replace(/<[^>]+>/g, '').length * 45);
      this._hideT = setTimeout(() => this.hide(), t);
    }
  }

  peek() { this.root.classList.add('out'); clearTimeout(this._hideT); }

  hide() {
    clearTimeout(this._hideT);
    this.holding = false;
    this.root.classList.remove('open', 'out');
  }
}
