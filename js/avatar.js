// Lia: the animated tutor. Pure SVG + CSS, mouth driven from JS while speaking.

const SVG = `
<svg viewBox="0 0 200 210" aria-hidden="true">
  <defs>
    <radialGradient id="skin" cx="38%" cy="32%" r="75%">
      <stop offset="0%" stop-color="#ffe0a3"/>
      <stop offset="100%" stop-color="#ffab4a"/>
    </radialGradient>
  </defs>
  <ellipse cx="100" cy="200" rx="58" ry="8" fill="#000" opacity=".08"/>
  <g class="body">
    <!-- headset -->
    <path d="M38 98 Q38 24 100 24 Q162 24 162 98" fill="none" stroke="#2b3040" stroke-width="7" stroke-linecap="round"/>
    <circle cx="100" cy="104" r="74" fill="url(#skin)"/>
    <ellipse cx="72" cy="58" rx="20" ry="11" fill="#fff" opacity=".35" transform="rotate(-25 72 58)"/>
    <rect x="22" y="84" width="22" height="38" rx="10" fill="#2b3040"/>
    <rect x="156" y="84" width="22" height="38" rx="10" fill="#2b3040"/>
    <path d="M33 120 Q40 150 70 150" fill="none" stroke="#2b3040" stroke-width="4" stroke-linecap="round"/>
    <circle cx="72" cy="150" r="5" fill="#ff7a45"/>
    <!-- listening waves -->
    <path class="ear-wave" d="M184 88 Q194 103 184 118" fill="none" stroke="#5b6cff" stroke-width="4" stroke-linecap="round"/>
    <path class="ear-wave" d="M190 80 Q206 103 190 126" fill="none" stroke="#5b6cff" stroke-width="4" stroke-linecap="round"/>
    <!-- cheeks -->
    <ellipse cx="58" cy="122" rx="12" ry="7" fill="#ff7a45" opacity=".28"/>
    <ellipse cx="142" cy="122" rx="12" ry="7" fill="#ff7a45" opacity=".28"/>
    <!-- brows -->
    <path class="brow" d="M60 72 Q72 64 84 70" fill="none" stroke="#3a2c1f" stroke-width="4" stroke-linecap="round"/>
    <path class="brow" d="M116 70 Q128 64 140 72" fill="none" stroke="#3a2c1f" stroke-width="4" stroke-linecap="round"/>
    <!-- eyes -->
    <g class="eye"><ellipse cx="73" cy="95" rx="11" ry="13" fill="#fff"/><g class="pupil"><circle cx="75" cy="97" r="7" fill="#1f2430"/><circle cx="78" cy="93" r="2.4" fill="#fff"/></g></g>
    <g class="eye"><ellipse cx="127" cy="95" rx="11" ry="13" fill="#fff"/><g class="pupil"><circle cx="129" cy="97" r="7" fill="#1f2430"/><circle cx="132" cy="93" r="2.4" fill="#fff"/></g></g>
    <!-- mouth -->
    <path class="mouth" d="" fill="#7a2b1c" stroke="#3a2c1f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
  </g>
</svg>`;

export class Avatar {
  constructor(el) {
    this.el = el;
    el.innerHTML = SVG;
    this.mouth = el.querySelector('.mouth');
    this.open = 0;
    this.target = 0;
    this.mood = 'idle';
    this.talking = false;
    this.setMouth(0);
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  setMouth(o) {
    // o: 0 (closed smile) .. 10 (wide open)
    let up = 132, low = 132 + o * 2.6;
    if (this.mood === 'sad' && !this.talking) { up = 120; low = 120; }
    if (this.mood === 'happy' && !this.talking) { up = 136; low = 150; }
    const d = `M80 128 Q100 ${up} 120 128 Q100 ${low} 80 128 Z`;
    this.mouth.setAttribute('d', d);
  }

  _loop() {
    if (this.talking) {
      // random-ish syllable rhythm, nudged by word boundaries
      this.target = Math.max(0, this.target - 0.6);
      if (Math.random() < 0.18) this.target = 3 + Math.random() * 6;
    } else {
      this.target = 0;
    }
    this.open += (this.target - this.open) * 0.35;
    this.setMouth(this.open);
    requestAnimationFrame(this._loop);
  }

  pulse() { this.target = 6 + Math.random() * 4; }

  setState(state) {
    const c = this.el.classList;
    c.remove('talking', 'listening', 'thinking');
    if (state) c.add(state);
    this.talking = state === 'talking';
  }

  react(mood) {
    this.mood = mood;
    const c = this.el.classList;
    c.remove('happy', 'sad');
    void this.el.offsetWidth; // restart animation
    c.add(mood);
    clearTimeout(this._moodT);
    this._moodT = setTimeout(() => { c.remove(mood); this.mood = 'idle'; }, 1600);
  }
}
