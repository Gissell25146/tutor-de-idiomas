// English course content. Each language file exports the same shape (see README).

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function under1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  const parts = [];
  if (h) parts.push(ONES[h] + ' hundred');
  if (r) {
    if (r < 20) parts.push(ONES[r]);
    else parts.push(TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''));
  }
  return parts.join(' ');
}

export function numberToWords(n) {
  n = Math.floor(Number(n));
  if (n < 0) return 'minus ' + numberToWords(-n);
  if (n < 20) return ONES[n];
  const scales = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
  const parts = [];
  for (const [v, name] of scales) {
    if (n >= v) { parts.push(under1000(Math.floor(n / v)) + ' ' + name); n %= v; }
  }
  if (n) parts.push(under1000(n));
  return parts.join(' ');
}

const ORD_IRREG = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
export function ordinalWords(n) {
  const w = numberToWords(n);
  return w.replace(/([a-z]+)$/, last => ORD_IRREG[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th'));
}
export function ordinalShort(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function yearToWords(y) {
  if (y >= 2000 && y <= 2009) return y === 2000 ? 'two thousand' : 'two thousand ' + ONES[y - 2000];
  if (y >= 1000 && y <= 9999) {
    const a = Math.floor(y / 100), b = y % 100;
    if (b === 0) return numberToWords(a) + ' hundred';
    if (b < 10) return numberToWords(a) + ' oh ' + ONES[b];
    return numberToWords(a) + ' ' + numberToWords(b);
  }
  return numberToWords(y);
}

export const DAYS = [
  ['Sunday', 'domingo'], ['Monday', 'lunes'], ['Tuesday', 'martes'], ['Wednesday', 'miércoles'],
  ['Thursday', 'jueves'], ['Friday', 'viernes'], ['Saturday', 'sábado'],
];
export const MONTHS = [
  ['January', 'enero'], ['February', 'febrero'], ['March', 'marzo'], ['April', 'abril'], ['May', 'mayo'], ['June', 'junio'],
  ['July', 'julio'], ['August', 'agosto'], ['September', 'septiembre'], ['October', 'octubre'], ['November', 'noviembre'], ['December', 'diciembre'],
];

export function dateToWords(d, style = 'US') {
  const day = DAYS[d.getDay()][0], month = MONTHS[d.getMonth()][0];
  const ord = ordinalWords(d.getDate()), year = yearToWords(d.getFullYear());
  return style === 'US'
    ? `${day}, ${month} ${ord}, ${year}`
    : `${day}, the ${ord} of ${month}, ${year}`;
}
export function dateWritten(d, style = 'US') {
  const day = DAYS[d.getDay()][0], month = MONTHS[d.getMonth()][0];
  return style === 'US'
    ? `${day}, ${month} ${ordinalShort(d.getDate())}, ${d.getFullYear()}`
    : `${day}, ${ordinalShort(d.getDate())} ${month} ${d.getFullYear()}`;
}

export function timeToWords(h, m) {
  const h12 = ((h + 11) % 12) + 1;
  const next = (h12 % 12) + 1;
  const digital = m === 0 ? `${numberToWords(h12)} o'clock` : m < 10 ? `${numberToWords(h12)} oh ${ONES[m]}` : `${numberToWords(h12)} ${numberToWords(m)}`;
  let classic;
  if (m === 0) classic = `${numberToWords(h12)} o'clock`;
  else if (m === 15) classic = `quarter past ${numberToWords(h12)}`;
  else if (m === 30) classic = `half past ${numberToWords(h12)}`;
  else if (m === 45) classic = `quarter to ${numberToWords(next)}`;
  else if (m < 30) classic = `${numberToWords(m)} past ${numberToWords(h12)}`;
  else classic = `${numberToWords(60 - m)} to ${numberToWords(next)}`;
  return { digital, classic };
}

// Speech recognisers often return digits ("3rd", "25"); turn them into words before comparing.
// variant 1 reads 4-digit numbers as years ("1995" -> "nineteen ninety-five").
function normalizeSpoken(t, variant = 0) {
  if (variant === 1) t = t.replace(/\b(1[1-9]\d\d|20\d\d)\b/g, y => yearToWords(+y));
  return t
    .replace(/(\d+)(st|nd|rd|th)\b/g, (_, n) => ordinalWords(+n))
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => timeToWords(+h, +m).digital)
    .replace(/\b\d{1,3}(,\d{3})+\b/g, s => s.replace(/,/g, ''))
    .replace(/\b\d+\b/g, n => numberToWords(+n))
    .replace(/\bo'?clock\b/g, 'oclock')
    .replace(/%/g, ' percent')
    .replace(/\bok\b/g, 'okay')
    .replace(/\bmr\b\.?/g, 'mister').replace(/\bmrs\b\.?/g, 'missus').replace(/\bdr\b\.?/g, 'doctor');
}

// ----------------- Level test -----------------
// type: choice (default) | listen (TTS plays `audio`, then choose)
const levelTest = [
  { level: 'A1', q: 'Completa: "She ___ a teacher."', options: ['is', 'are', 'am', 'be'], answer: 0 },
  { level: 'A1', q: '¿Cómo se dice "Tengo dos hermanos"?', options: ['I has two brothers.', 'I have two brothers.', 'I am two brothers.', 'I having two brothers.'], answer: 1 },
  { level: 'A1', type: 'listen', audio: 'My phone number is five five five, two three nine.', q: 'Escucha. ¿Qué número oíste?', options: ['555-293', '555-239', '595-239', '555-329'], answer: 1 },
  { level: 'A1', q: 'Completa: "___ you like coffee?"', options: ['Are', 'Does', 'Do', 'Is'], answer: 2 },
  { level: 'A2', q: 'Completa: "Yesterday I ___ to the cinema."', options: ['go', 'went', 'gone', 'going'], answer: 1 },
  { level: 'A2', q: 'Elige la oración correcta:', options: ['She is more tall than me.', 'She is taller than me.', 'She is tallest than me.', 'She is more taller than me.'], answer: 1 },
  { level: 'A2', type: 'listen', audio: "We're meeting on Thursday, the twenty-first of May.", q: 'Escucha. ¿Qué fecha es?', options: ['Martes 21 de mayo', 'Jueves 21 de marzo', 'Jueves 21 de mayo', 'Jueves 31 de mayo'], answer: 2 },
  { level: 'A2', q: 'Completa: "Look! It ___ ."', options: ['rains', 'is raining', 'rain', 'rained'], answer: 1 },
  { level: 'B1', q: 'Completa: "I ___ in this city since 2019."', options: ['live', 'am living', 'have lived', 'lived'], answer: 2 },
  { level: 'B1', q: 'Completa: "If it rains tomorrow, we ___ at home."', options: ['would stay', 'will stay', 'stayed', 'stay would'], answer: 1 },
  { level: 'B1', q: 'Elige el orden correcto:', options: ['I always am late.', 'Always I am late.', 'I am always late.', 'I am late always.'], answer: 2 },
  { level: 'B1', type: 'listen', audio: "I'd rather take the train, because the bus takes much longer.", q: 'Escucha. ¿Qué prefiere la persona?', options: ['El autobús, porque es más rápido', 'El tren, porque el autobús tarda más', 'Ir caminando', 'El tren, porque es más barato'], answer: 1 },
  { level: 'B2', q: 'Completa: "If I ___ more time, I would travel more."', options: ['have', 'had', 'would have', 'will have'], answer: 1 },
  { level: 'B2', q: 'Completa: "The report ___ by the manager last week."', options: ['wrote', 'was written', 'has written', 'is writing'], answer: 1 },
  { level: 'B2', q: 'Completa: "She asked me where ___ ."', options: ['did I live', 'I lived', 'do I live', 'I did live'], answer: 1 },
  { level: 'B2', q: 'Elige el orden correcto de adjetivos:', options: ['a red big old car', 'a big old red car', 'an old red big car', 'a red old big car'], answer: 1 },
  { level: 'C1', q: 'Completa: "Hardly ___ the house when it started to rain."', options: ['I had left', 'had I left', 'I left', 'did I left'], answer: 1 },
  { level: 'C1', q: 'Completa: "If she had studied, she ___ the exam."', options: ['would pass', 'will have passed', 'would have passed', 'had passed'], answer: 2 },
  { level: 'C1', q: '"To take something with a pinch of salt" significa…', options: ['Agregar sal a la comida', 'No creer algo completamente', 'Hacer algo con cuidado', 'Exagerar una historia'], answer: 1 },
  { level: 'C1', q: 'Completa: "It\'s high time we ___ a decision."', options: ['make', 'made', 'will make', 'have made'], answer: 1 },
];

const levelInfo = {
  A1: 'Principiante. Puedes presentarte y usar frases muy básicas.',
  A2: 'Básico. Te comunicas en situaciones cotidianas sencillas.',
  B1: 'Intermedio. Te defiendes en viajes y hablas de experiencias.',
  B2: 'Intermedio alto. Conversas con fluidez sobre muchos temas.',
  C1: 'Avanzado. Usas el idioma con flexibilidad y precisión.',
};

// ----------------- Sentence structure -----------------
// Segments: [text, role]  roles: S subject, A auxiliary, V verb, O object, J adjective, P place, T time, X other
const structure = {
  legend: [['S', 'Sujeto'], ['A', 'Auxiliar'], ['V', 'Verbo'], ['O', 'Objeto'], ['J', 'Adjetivo'], ['P', 'Lugar'], ['T', 'Tiempo'], ['X', 'Otro']],
  rules: [
    {
      title: '1. Afirmativa: Sujeto + Verbo + Objeto (SVO)',
      text: 'En inglés el sujeto casi <b>nunca se omite</b>. En español decimos "Como manzanas", pero en inglés siempre va el sujeto: "<i>I</i> eat apples".',
      examples: [
        { segs: [['I', 'S'], ['eat', 'V'], ['apples', 'O']], es: 'Como manzanas.' },
        { segs: [['My sister', 'S'], ['plays', 'V'], ['the guitar', 'O']], es: 'Mi hermana toca la guitarra.' },
        { segs: [['It', 'S'], ['is', 'V'], ['cold', 'J']], es: 'Hace frío. (¡con sujeto "It"!)' },
      ],
    },
    {
      title: '2. Negativa: Sujeto + Auxiliar + not + Verbo',
      text: 'Se usa un auxiliar (<b>do/does/did</b>, o be, have, can…) y después <b>not</b>. El verbo principal vuelve a su forma base.',
      examples: [
        { segs: [['She', 'S'], ["doesn't", 'A'], ['like', 'V'], ['fish', 'O']], es: 'A ella no le gusta el pescado.' },
        { segs: [['We', 'S'], ["didn't", 'A'], ['see', 'V'], ['the movie', 'O']], es: 'No vimos la película.' },
        { segs: [['I', 'S'], ["can't", 'A'], ['swim', 'V']], es: 'No sé nadar.' },
      ],
    },
    {
      title: '3. Pregunta: (Palabra Wh) + Auxiliar + Sujeto + Verbo',
      text: 'El auxiliar <b>va antes del sujeto</b>. Las palabras interrogativas (what, where, when, why, how, who) van al principio.',
      examples: [
        { segs: [['Do', 'A'], ['you', 'S'], ['speak', 'V'], ['English', 'O']], es: '¿Hablas inglés?' },
        { segs: [['Where', 'X'], ['does', 'A'], ['he', 'S'], ['work', 'V']], es: '¿Dónde trabaja él?' },
        { segs: [['What', 'X'], ['are', 'A'], ['you', 'S'], ['doing', 'V']], es: '¿Qué estás haciendo?' },
      ],
    },
    {
      title: '4. Adjetivo antes del sustantivo',
      text: 'Al revés que en español: "una casa <i>grande</i>" → "a <i>big</i> house". Los adjetivos no tienen plural: "big houses", nunca "bigs".',
      examples: [
        { segs: [['a', 'X'], ['red', 'J'], ['car', 'O']], es: 'un coche rojo' },
        { segs: [['They', 'S'], ['have', 'V'], ['two', 'X'], ['small', 'J'], ['dogs', 'O']], es: 'Tienen dos perros pequeños.' },
      ],
      extra: 'Orden de varios adjetivos: <b>opinión → tamaño → edad → forma → color → origen → material → propósito</b>. Ej.: <i>a beautiful big old round red Italian wooden dining table</i>.',
    },
    {
      title: '5. Lugar antes que tiempo',
      text: 'Al final de la oración el orden habitual es <b>Manera → Lugar → Tiempo</b>.',
      examples: [
        { segs: [['I', 'S'], ['go', 'V'], ['to work', 'P'], ['every day', 'T']], es: 'Voy al trabajo todos los días.' },
        { segs: [['She', 'S'], ['studied', 'V'], ['hard', 'X'], ['at the library', 'P'], ['yesterday', 'T']], es: 'Ella estudió mucho en la biblioteca ayer.' },
      ],
    },
    {
      title: '6. Adverbios de frecuencia',
      text: 'Always, usually, often, sometimes, never… van <b>antes del verbo principal</b> pero <b>después del verbo "to be"</b>.',
      examples: [
        { segs: [['I', 'S'], ['always', 'X'], ['drink', 'V'], ['coffee', 'O']], es: 'Siempre tomo café.' },
        { segs: [['He', 'S'], ['is', 'V'], ['never', 'X'], ['late', 'J']], es: 'Él nunca llega tarde.' },
      ],
    },
  ],
  exercises: [
    { en: 'I eat breakfast at home', es: 'Desayuno en casa.' },
    { en: 'She does not like coffee', es: 'A ella no le gusta el café.' },
    { en: 'Where do you live', es: '¿Dónde vives?' },
    { en: 'They have a big red car', es: 'Tienen un coche rojo grande.' },
    { en: 'We always go to the park on Sundays', es: 'Siempre vamos al parque los domingos.' },
    { en: 'He is never late for work', es: 'Él nunca llega tarde al trabajo.' },
    { en: 'What are you doing now', es: '¿Qué estás haciendo ahora?' },
    { en: 'My brother works in a hospital', es: 'Mi hermano trabaja en un hospital.' },
    { en: 'Did you see the movie yesterday', es: '¿Viste la película ayer?' },
    { en: 'I met my friends at the cafe last night', es: 'Vi a mis amigos en el café anoche.' },
    { en: 'It is very cold today', es: 'Hoy hace mucho frío.' },
    { en: 'Can you help me with my homework', es: '¿Me puedes ayudar con mi tarea?' },
  ],
};

// ----------------- Grammar -----------------
const grammar = [
  {
    id: 'to-be', title: 'Verbo "to be" (ser / estar)', level: 'A1',
    html: `<p>En inglés <b>ser</b> y <b>estar</b> son el mismo verbo: <i>to be</i>.</p>
    <table><tr><th>Afirmativa</th><th>Negativa</th><th>Pregunta</th></tr>
    <tr><td>I am (I'm)</td><td>I am not (I'm not)</td><td>Am I…?</td></tr>
    <tr><td>You / We / They are</td><td>…are not (aren't)</td><td>Are you…?</td></tr>
    <tr><td>He / She / It is</td><td>…is not (isn't)</td><td>Is she…?</td></tr></table>
    <div class="tip es">Para la edad se usa <i>to be</i>: "I <b>am</b> 25 years old" (no "I have 25").</div>`,
    examples: [['I am a student.', 'Soy estudiante.'], ['She is tired.', 'Ella está cansada.'], ['Are you ready?', '¿Estás listo?']],
    quiz: [
      { q: 'They ___ from Mexico.', options: ['is', 'are', 'am'], answer: 1 },
      { q: '___ he your brother?', options: ['Is', 'Are', 'Am'], answer: 0 },
      { q: 'I ___ 30 years old.', options: ['have', 'am', 'is'], answer: 1 },
    ],
  },
  {
    id: 'present-simple', title: 'Presente simple', level: 'A1',
    html: `<p>Para rutinas, hábitos y verdades generales.</p>
    <p><b>He / She / It</b> → el verbo lleva <b>-s</b>: <i>works, plays</i>; <b>-es</b> tras -s, -sh, -ch, -x, -o: <i>watches, goes</i>; consonante + y → <b>-ies</b>: <i>studies</i>.</p>
    <table><tr><th></th><th>I / you / we / they</th><th>he / she / it</th></tr>
    <tr><td>+</td><td>I work</td><td>She works</td></tr>
    <tr><td>−</td><td>I don't work</td><td>She doesn't work</td></tr>
    <tr><td>?</td><td>Do you work?</td><td>Does she work?</td></tr></table>
    <div class="tip">Con <i>doesn't</i> y <i>does</i> el verbo pierde la -s: "Does she <b>work</b>?", nunca "Does she works?".</div>`,
    examples: [['He works in a bank.', 'Él trabaja en un banco.'], ["We don't eat meat.", 'No comemos carne.'], ['Does it rain a lot here?', '¿Llueve mucho aquí?']],
    quiz: [
      { q: 'My mother ___ in a school.', options: ['work', 'works', 'working'], answer: 1 },
      { q: '___ they speak French?', options: ['Does', 'Do', 'Are'], answer: 1 },
      { q: "He doesn't ___ TV.", options: ['watches', 'watch', 'watching'], answer: 1 },
    ],
  },
  {
    id: 'present-continuous', title: 'Presente continuo', level: 'A1',
    html: `<p>Para acciones que pasan <b>ahora mismo</b> o planes cercanos. Estructura: <b>am/is/are + verbo-ing</b>.</p>
    <p>Reglas de -ing: <i>make → making</i> (se quita la e), <i>run → running</i> (se dobla la consonante), <i>lie → lying</i>.</p>
    <div class="tip">Verbos de estado (know, like, want, need, believe) normalmente no se usan en continuo: "I <b>know</b>", no "I'm knowing".</div>`,
    examples: [["I'm reading a book.", 'Estoy leyendo un libro.'], ['Is she working today?', '¿Está trabajando hoy?'], ["We're flying to Madrid on Friday.", 'Volamos a Madrid el viernes.']],
    quiz: [
      { q: 'Listen! The baby ___ .', options: ['cries', 'is crying', 'cry'], answer: 1 },
      { q: 'They ___ dinner right now.', options: ['are having', 'have', 'has'], answer: 0 },
      { q: 'I ___ the answer.', options: ["am knowing", 'know', 'knowing'], answer: 1 },
    ],
  },
  {
    id: 'past-simple', title: 'Pasado simple', level: 'A2',
    html: `<p>Acciones terminadas en el pasado. Verbos regulares: <b>-ed</b> (<i>worked, played, studied</i>). Muchos verbos son irregulares:</p>
    <table><tr><th>Base</th><th>Pasado</th><th>Base</th><th>Pasado</th></tr>
    <tr><td>go</td><td>went</td><td>see</td><td>saw</td></tr>
    <tr><td>have</td><td>had</td><td>make</td><td>made</td></tr>
    <tr><td>eat</td><td>ate</td><td>buy</td><td>bought</td></tr>
    <tr><td>take</td><td>took</td><td>write</td><td>wrote</td></tr></table>
    <p>Negativa y pregunta con <b>did</b> + verbo base: "I <b>didn't go</b>", "<b>Did</b> you <b>see</b> it?"</p>
    <div class="tip">Pronunciación de -ed: /t/ en <i>worked</i>, /d/ en <i>played</i>, /ɪd/ solo tras t o d: <i>wanted, needed</i>.</div>`,
    examples: [['I visited my grandmother last week.', 'Visité a mi abuela la semana pasada.'], ["She didn't call me.", 'Ella no me llamó.'], ['Did you buy the tickets?', '¿Compraste los boletos?']],
    quiz: [
      { q: 'We ___ pizza last night.', options: ['eat', 'ate', 'eaten'], answer: 1 },
      { q: 'Did you ___ the email?', options: ['send', 'sent', 'sending'], answer: 0 },
      { q: 'He ___ to the party.', options: ["didn't came", "didn't come", "not came"], answer: 1 },
    ],
  },
  {
    id: 'future', title: 'Futuro: will y going to', level: 'A2',
    html: `<p><b>will</b> + verbo: decisiones del momento, promesas, predicciones. <br><b>be going to</b> + verbo: planes ya decididos o predicciones con evidencia.</p>
    <table><tr><th>will</th><th>going to</th></tr>
    <tr><td>I'll help you. (decido ahora)</td><td>I'm going to study medicine. (plan)</td></tr>
    <tr><td>It will be sunny tomorrow.</td><td>Look at those clouds! It's going to rain.</td></tr></table>`,
    examples: [["I'll call you later.", 'Te llamo más tarde.'], ["We're going to move in June.", 'Nos vamos a mudar en junio.'], ['Will you marry me?', '¿Te casarías conmigo?']],
    quiz: [
      { q: 'The phone is ringing. I ___ answer it.', options: ["'ll", "'m going to", 'am'], answer: 0 },
      { q: "She's bought a ticket. She ___ visit Paris.", options: ['will', 'is going to', 'goes'], answer: 1 },
      { q: 'I think it ___ be a great year.', options: ['will', 'is', 'going'], answer: 0 },
    ],
  },
  {
    id: 'articles', title: 'Artículos: a, an, the', level: 'A1',
    html: `<p><b>a</b> antes de sonido consonante (<i>a book, a university</i>), <b>an</b> antes de sonido vocal (<i>an apple, an hour</i>). <b>the</b> para algo específico.</p>
    <div class="tip es">Diferencias con el español: profesiones llevan artículo ("She is <b>a</b> doctor"); hablando en general no se usa "the": "<b>Dogs</b> are loyal", "I like <b>music</b>".</div>`,
    examples: [['I need an umbrella.', 'Necesito un paraguas.'], ['The book on the table is mine.', 'El libro de la mesa es mío.'], ['Life is beautiful.', 'La vida es bella.']],
    quiz: [
      { q: 'He is ___ engineer.', options: ['a', 'an', 'the'], answer: 1 },
      { q: 'I love ___ chocolate.', options: ['the', '—', 'a'], answer: 1 },
      { q: 'Can you close ___ door, please?', options: ['a', 'an', 'the'], answer: 2 },
    ],
  },
  {
    id: 'comparatives', title: 'Comparativos y superlativos', level: 'A2',
    html: `<table><tr><th>Adjetivo</th><th>Comparativo</th><th>Superlativo</th></tr>
    <tr><td>corto: tall</td><td>taller than</td><td>the tallest</td></tr>
    <tr><td>en -y: happy</td><td>happier than</td><td>the happiest</td></tr>
    <tr><td>largo: expensive</td><td>more expensive than</td><td>the most expensive</td></tr>
    <tr><td>irregular: good / bad / far</td><td>better / worse / farther</td><td>the best / the worst / the farthest</td></tr></table>
    <p>Igualdad: <b>as … as</b>: "She is <i>as tall as</i> me".</p>`,
    examples: [['My car is older than yours.', 'Mi coche es más viejo que el tuyo.'], ['This is the best day of my life.', 'Es el mejor día de mi vida.'], ['English is easier than I thought.', 'El inglés es más fácil de lo que pensaba.']],
    quiz: [
      { q: 'This test is ___ than the last one.', options: ['more easy', 'easier', 'easiest'], answer: 1 },
      { q: "It's the ___ restaurant in town.", options: ['most good', 'better', 'best'], answer: 2 },
      { q: 'A Ferrari is ___ than a bike.', options: ['more expensive', 'expensiver', 'most expensive'], answer: 0 },
    ],
  },
  {
    id: 'present-perfect', title: 'Presente perfecto', level: 'B1',
    html: `<p><b>have/has + participio</b>. Conecta el pasado con el presente: experiencias, acciones que siguen, resultados.</p>
    <ul><li>Experiencia: "I <b>have been</b> to London." (sin decir cuándo)</li>
    <li>Desde: "She <b>has lived</b> here <b>for</b> 5 years / <b>since</b> 2020."</li>
    <li>Recién: "I've <b>just</b> finished." · Ya: "<b>already</b>" · Todavía no: "<b>yet</b>"</li></ul>
    <div class="tip">Si dices <b>cuándo</b> (yesterday, in 2019, last week) usa pasado simple: "I <b>went</b> to London in 2019."</div>`,
    examples: [['Have you ever eaten sushi?', '¿Alguna vez has comido sushi?'], ["I haven't finished yet.", 'Todavía no he terminado.'], ["We've known each other since school.", 'Nos conocemos desde la escuela.']],
    quiz: [
      { q: 'I ___ this movie three times.', options: ['saw', 'have seen', 'see'], answer: 1 },
      { q: 'She has worked here ___ 2018.', options: ['for', 'since', 'from'], answer: 1 },
      { q: 'We ___ to Rome last summer.', options: ['have gone', 'went', 'have been'], answer: 1 },
    ],
  },
  {
    id: 'modals', title: 'Modales: can, must, should…', level: 'B1',
    html: `<p>Los modales van con el verbo en forma base, sin "to", y no llevan -s.</p>
    <table><tr><th>Modal</th><th>Uso</th><th>Ejemplo</th></tr>
    <tr><td>can / could</td><td>habilidad, permiso</td><td>Can I sit here?</td></tr>
    <tr><td>must / have to</td><td>obligación</td><td>You must wear a seatbelt.</td></tr>
    <tr><td>should</td><td>consejo</td><td>You should rest.</td></tr>
    <tr><td>might / may</td><td>posibilidad</td><td>It might rain.</td></tr>
    <tr><td>mustn't vs don't have to</td><td>prohibido vs no necesario</td><td>You mustn't smoke. / You don't have to come.</td></tr></table>`,
    examples: [['You should drink more water.', 'Deberías tomar más agua.'], ['Could you open the window?', '¿Podrías abrir la ventana?'], ['I might be late.', 'Puede que llegue tarde.']],
    quiz: [
      { q: 'She can ___ three languages.', options: ['speaks', 'speak', 'to speak'], answer: 1 },
      { q: "You ___ come if you don't want to.", options: ["mustn't", "don't have to", "can't"], answer: 1 },
      { q: "You look tired. You ___ go to bed.", options: ['should', 'might', 'can'], answer: 0 },
    ],
  },
  {
    id: 'conditionals', title: 'Condicionales (0, 1, 2, 3)', level: 'B2',
    html: `<table><tr><th>Tipo</th><th>Estructura</th><th>Ejemplo</th></tr>
    <tr><td>0 · verdad general</td><td>If + presente, presente</td><td>If you heat ice, it melts.</td></tr>
    <tr><td>1 · real/posible</td><td>If + presente, will + verbo</td><td>If it rains, I'll stay home.</td></tr>
    <tr><td>2 · hipotético</td><td>If + pasado, would + verbo</td><td>If I won the lottery, I'd travel.</td></tr>
    <tr><td>3 · pasado imposible</td><td>If + had + participio, would have + participio</td><td>If I had known, I would have helped.</td></tr></table>
    <div class="tip">Nunca "will" ni "would" después de <i>if</i>. Y en el tipo 2, se prefiere "If I <b>were</b> you…".</div>`,
    examples: [["If I were you, I'd accept the job.", 'Si yo fuera tú, aceptaría el trabajo.'], ['If you study, you will pass.', 'Si estudias, aprobarás.'], ["If we had left earlier, we wouldn't have missed the train.", 'Si hubiéramos salido antes, no habríamos perdido el tren.']],
    quiz: [
      { q: 'If I ___ rich, I would buy a boat.', options: ['am', 'were', 'will be'], answer: 1 },
      { q: 'If you call me, I ___ answer.', options: ['will', 'would', 'had'], answer: 0 },
      { q: 'If she had asked, I ___ her.', options: ['would help', 'will help', 'would have helped'], answer: 2 },
    ],
  },
  {
    id: 'passive', title: 'Voz pasiva', level: 'B2',
    html: `<p><b>be + participio</b>. Se usa cuando importa la acción más que quién la hace.</p>
    <table><tr><th>Tiempo</th><th>Activa</th><th>Pasiva</th></tr>
    <tr><td>Presente</td><td>They make cars here.</td><td>Cars <b>are made</b> here.</td></tr>
    <tr><td>Pasado</td><td>Someone stole my bike.</td><td>My bike <b>was stolen</b>.</td></tr>
    <tr><td>Perfecto</td><td>They have fixed it.</td><td>It <b>has been fixed</b>.</td></tr></table>`,
    examples: [['English is spoken all over the world.', 'El inglés se habla en todo el mundo.'], ['The museum was built in 1900.', 'El museo fue construido en 1900.']],
    quiz: [
      { q: 'This song ___ by millions of people.', options: ['is loved', 'loves', 'is loving'], answer: 0 },
      { q: 'The letters ___ yesterday.', options: ['were sent', 'sent', 'have sent'], answer: 0 },
    ],
  },
  {
    id: 'prepositions', title: 'Preposiciones in, on, at', level: 'A2',
    html: `<table><tr><th></th><th>Tiempo</th><th>Lugar</th></tr>
    <tr><td><b>in</b></td><td>meses, años, estaciones, partes del día: in May, in 2025, in the morning</td><td>espacios cerrados, ciudades, países: in the box, in Lima</td></tr>
    <tr><td><b>on</b></td><td>días y fechas: on Monday, on July 4th</td><td>superficies, calles: on the table, on Main Street</td></tr>
    <tr><td><b>at</b></td><td>horas y momentos: at 7 o'clock, at night, at the weekend (UK)</td><td>puntos concretos: at the door, at school, at home</td></tr></table>`,
    examples: [['See you on Friday at six.', 'Nos vemos el viernes a las seis.'], ['She was born in 1998.', 'Ella nació en 1998.']],
    quiz: [
      { q: 'My birthday is ___ March.', options: ['on', 'in', 'at'], answer: 1 },
      { q: 'The meeting is ___ 3 pm.', options: ['at', 'on', 'in'], answer: 0 },
      { q: "I'll see you ___ Tuesday.", options: ['in', 'at', 'on'], answer: 2 },
    ],
  },
];

// ----------------- Conversations -----------------
// A = tutor, B = you (the learner speaks B lines)
const conversations = [
  {
    id: 'greetings', title: 'Saludos y presentaciones', icon: '👋', level: 'A1',
    lines: [
      ['A', "Hi! I'm Lia. What's your name?", '¡Hola! Soy Lia. ¿Cómo te llamas?'],
      ['B', 'Hi Lia, my name is Sam. Nice to meet you.', 'Hola Lia, me llamo Sam. Mucho gusto.'],
      ['A', 'Nice to meet you too. Where are you from?', 'Igualmente. ¿De dónde eres?'],
      ['B', "I'm from Colombia. And you?", 'Soy de Colombia. ¿Y tú?'],
      ['A', "I'm from Canada. What do you do?", 'Soy de Canadá. ¿A qué te dedicas?'],
      ['B', "I'm a student. I study engineering.", 'Soy estudiante. Estudio ingeniería.'],
      ['A', 'That sounds interesting! See you later.', '¡Suena interesante! Hasta luego.'],
      ['B', 'See you!', '¡Nos vemos!'],
    ],
  },
  {
    id: 'restaurant', title: 'En el restaurante', icon: '🍝', level: 'A2',
    lines: [
      ['A', 'Good evening. Are you ready to order?', 'Buenas noches. ¿Listo para pedir?'],
      ['B', "Yes, I'd like the chicken salad, please.", 'Sí, quisiera la ensalada de pollo, por favor.'],
      ['A', 'Sure. Anything to drink?', 'Claro. ¿Algo de tomar?'],
      ['B', 'Just a glass of water, thank you.', 'Solo un vaso de agua, gracias.'],
      ['A', 'Would you like dessert?', '¿Desea postre?'],
      ['B', 'No, thanks. Could I have the check, please?', 'No, gracias. ¿Me trae la cuenta, por favor?'],
      ['A', 'Of course. Here you are.', 'Por supuesto. Aquí tiene.'],
    ],
  },
  {
    id: 'directions', title: 'Pedir direcciones', icon: '🗺️', level: 'A2',
    lines: [
      ['B', 'Excuse me, how do I get to the train station?', 'Disculpe, ¿cómo llego a la estación de tren?'],
      ['A', 'Go straight ahead and turn left at the traffic lights.', 'Siga derecho y gire a la izquierda en el semáforo.'],
      ['B', 'Is it far from here?', '¿Está lejos de aquí?'],
      ['A', "No, it's about a ten-minute walk. It's next to the bank.", 'No, a unos diez minutos caminando. Está al lado del banco.'],
      ['B', 'Thank you so much!', '¡Muchas gracias!'],
      ['A', "You're welcome. Have a nice day!", 'De nada. ¡Que tenga buen día!'],
    ],
  },
  {
    id: 'shopping', title: 'De compras', icon: '🛍️', level: 'A2',
    lines: [
      ['A', 'Hello! Can I help you?', '¡Hola! ¿Le puedo ayudar?'],
      ['B', "Yes, I'm looking for a jacket.", 'Sí, estoy buscando una chaqueta.'],
      ['A', 'What size are you?', '¿Qué talla usa?'],
      ['B', 'Medium. Can I try this one on?', 'Mediana. ¿Me puedo probar esta?'],
      ['A', 'Of course. The fitting rooms are over there.', 'Claro. Los probadores están allí.'],
      ['B', 'It fits perfectly. How much is it?', 'Me queda perfecta. ¿Cuánto cuesta?'],
      ['A', "It's forty-nine dollars and ninety-nine cents.", 'Cuesta cuarenta y nueve dólares con noventa y nueve.'],
      ['B', "Great, I'll take it.", 'Genial, me la llevo.'],
    ],
  },
  {
    id: 'airport', title: 'En el aeropuerto', icon: '✈️', level: 'B1',
    lines: [
      ['A', 'Good morning. Can I see your passport, please?', 'Buenos días. ¿Me permite su pasaporte?'],
      ['B', 'Here you are.', 'Aquí tiene.'],
      ['A', 'Are you checking any bags today?', '¿Va a documentar maletas hoy?'],
      ['B', 'Yes, just one suitcase.', 'Sí, solo una maleta.'],
      ['A', 'Would you prefer a window or an aisle seat?', '¿Prefiere ventana o pasillo?'],
      ['B', "A window seat, please. What time does boarding start?", 'Ventana, por favor. ¿A qué hora empieza el abordaje?'],
      ['A', 'Boarding starts at ten fifteen at gate twenty-two.', 'El abordaje empieza a las diez y cuarto en la puerta veintidós.'],
      ['B', 'Perfect. Thank you for your help.', 'Perfecto. Gracias por su ayuda.'],
    ],
  },
  {
    id: 'doctor', title: 'En el médico', icon: '🩺', level: 'B1',
    lines: [
      ['A', 'What seems to be the problem?', '¿Cuál parece ser el problema?'],
      ['B', "I've had a headache and a sore throat for three days.", 'He tenido dolor de cabeza y de garganta por tres días.'],
      ['A', 'Do you have a fever?', '¿Tiene fiebre?'],
      ['B', 'Yes, a little. I also feel very tired.', 'Sí, un poco. También me siento muy cansado.'],
      ['A', 'I think you have the flu. You should rest and drink plenty of fluids.', 'Creo que tiene gripe. Debería descansar y tomar muchos líquidos.'],
      ['B', 'Should I take any medicine?', '¿Debería tomar algún medicamento?'],
      ['A', 'Take this twice a day after meals.', 'Tome esto dos veces al día después de las comidas.'],
    ],
  },
  {
    id: 'interview', title: 'Entrevista de trabajo', icon: '💼', level: 'B2',
    lines: [
      ['A', 'Thanks for coming in. Could you tell me a little about yourself?', 'Gracias por venir. ¿Podría hablarme un poco de usted?'],
      ['B', "Sure. I've worked in marketing for five years, mainly in digital campaigns.", 'Claro. He trabajado en marketing cinco años, principalmente en campañas digitales.'],
      ['A', 'Why are you interested in this position?', '¿Por qué le interesa este puesto?'],
      ['B', "I'm looking for new challenges, and I really admire your company's projects.", 'Busco nuevos retos y admiro mucho los proyectos de su empresa.'],
      ['A', "What would you say is your greatest strength?", '¿Cuál diría que es su mayor fortaleza?'],
      ['B', "I'm very organized and I work well under pressure.", 'Soy muy organizado y trabajo bien bajo presión.'],
      ['A', 'Great. Do you have any questions for us?', 'Genial. ¿Tiene alguna pregunta para nosotros?'],
      ['B', 'Yes, what does a typical day look like in this role?', 'Sí, ¿cómo es un día típico en este puesto?'],
    ],
  },
  {
    id: 'phone', title: 'Llamada telefónica', icon: '📞', level: 'B1',
    lines: [
      ['A', 'Hello, Green Dental Clinic. How can I help you?', 'Hola, Clínica Dental Green. ¿En qué le puedo ayudar?'],
      ['B', "Hi, I'd like to make an appointment, please.", 'Hola, quisiera hacer una cita, por favor.'],
      ['A', 'Of course. Is next Tuesday at nine thirty okay?', 'Claro. ¿Le queda bien el próximo martes a las nueve y media?'],
      ['B', "I'm sorry, I work in the mornings. Do you have anything in the afternoon?", 'Lo siento, trabajo en las mañanas. ¿Tiene algo en la tarde?'],
      ['A', 'We have Wednesday at four.', 'Tenemos el miércoles a las cuatro.'],
      ['B', "That's perfect. My name is Sam Rivera.", 'Perfecto. Me llamo Sam Rivera.'],
      ['A', "Thank you, Sam. See you on Wednesday.", 'Gracias, Sam. Nos vemos el miércoles.'],
    ],
  },
];

// ----------------- Pronunciation -----------------
const pronunciation = [
  {
    title: 'El sonido "th"',
    tip: 'Pon la punta de la lengua entre los dientes. Sordo /θ/ en <i>think</i> (como la "z" de España), sonoro /ð/ en <i>this</i>.',
    items: [['think', 'pensar'], ['three', 'tres'], ['this', 'esto'], ['mother', 'madre'], ['Thank you for the birthday cake.', 'Gracias por el pastel de cumpleaños.']],
  },
  {
    title: '"ee" larga vs "i" corta',
    tip: '/iː/ es larga y tensa (<i>sheep</i>); /ɪ/ es corta y relajada (<i>ship</i>). Cambiar una por otra cambia la palabra.',
    items: [['sheep', 'oveja'], ['ship', 'barco'], ['leave', 'irse'], ['live', 'vivir'], ['Please sit in this seat.', 'Por favor siéntate en este asiento.']],
  },
  {
    title: 'V y B',
    tip: 'En inglés son distintas: la <b>v</b> se hace con los dientes de arriba sobre el labio de abajo; la <b>b</b> con los dos labios.',
    items: [['very', 'muy'], ['berry', 'baya'], ['vote', 'votar'], ['boat', 'bote'], ['Victor has a very big van.', 'Víctor tiene una camioneta muy grande.']],
  },
  {
    title: 'La "h" aspirada',
    tip: 'La <b>h</b> se pronuncia como un suspiro suave (no como la "j" fuerte). En <i>hour</i> y <i>honest</i> es muda.',
    items: [['hello', 'hola'], ['house', 'casa'], ['happy', 'feliz'], ['hour', 'hora'], ['How is your husband?', '¿Cómo está tu esposo?']],
  },
  {
    title: 'S inicial: no digas "es"',
    tip: 'Los hispanohablantes tienden a decir "estudent". Empieza directamente con la <b>s</b>: <i>student, Spain, school</i>.',
    items: [['student', 'estudiante'], ['school', 'escuela'], ['Spain', 'España'], ['speak', 'hablar'], ['Steve studies Spanish at school.', 'Steve estudia español en la escuela.']],
  },
  {
    title: 'Terminaciones -ed',
    tip: '/t/ tras sonidos sordos (<i>walked</i>), /d/ tras sonoros (<i>played</i>), /ɪd/ solo tras t o d (<i>wanted</i>). ¡No digas "walk-ed"!',
    items: [['walked', 'caminé'], ['played', 'jugué'], ['wanted', 'quise'], ['needed', 'necesité'], ['I walked home and watched a movie.', 'Caminé a casa y vi una película.']],
  },
  {
    title: 'Frases útiles',
    tip: 'Practica la entonación: en inglés se unen las palabras ("Nice to meet you" suena casi como una sola).',
    items: [["How's it going?", '¿Cómo va todo?'], ['Could you repeat that, please?', '¿Podría repetir eso, por favor?'], ["I'm not sure what you mean.", 'No estoy seguro de qué quieres decir.'], ['What do you recommend?', '¿Qué recomiendas?'], ["I'm looking forward to it.", 'Tengo muchas ganas.']],
  },
];

export default {
  code: 'en',
  name: 'Inglés',
  flag: '🇺🇸',
  speechLang: 'en-US',
  ready: true,
  numberToWords, ordinalWords, ordinalShort, yearToWords, dateToWords, dateWritten, timeToWords,
  normalizeSpoken,
  spokenVariants: 2,
  DAYS, MONTHS,
  levelTest, levelInfo, structure, grammar, conversations, pronunciation,
  numbersGuide: `
    <table><tr><th>0–12</th><td>zero, one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve</td></tr>
    <tr><th>13–19</th><td>terminan en <b>-teen</b>: thirteen, fourteen, fifteen, sixteen… (acento al final: thir<b>TEEN</b>)</td></tr>
    <tr><th>Decenas</th><td>terminan en <b>-ty</b>: twenty, thirty, forty (¡sin u!), fifty, sixty, seventy, eighty, ninety (acento al inicio: <b>THIR</b>ty)</td></tr>
    <tr><th>21–99</th><td>decena + guion + unidad: twenty-one, forty-five, ninety-nine</td></tr>
    <tr><th>Centenas</th><td>one hundred, two hundred… (sin -s): 345 = three hundred (and) forty-five. El "and" es típico del Reino Unido.</td></tr>
    <tr><th>Miles</th><td>1,000 = one thousand · 25,000 = twenty-five thousand · 1,000,000 = one million</td></tr></table>
    <div class="tip es">Ojo: en inglés se usa <b>coma para miles</b> y <b>punto para decimales</b>: 1,500.75 = "one thousand five hundred point seven five". Un "billion" en inglés es <b>mil millones</b>.</div>
    <div class="tip">Teléfonos: se dicen dígito a dígito y el 0 suele ser "oh": 555-0193 = "five five five, oh one nine three".</div>
    <h3>Ordinales</h3>
    <p>1st first · 2nd second · 3rd third · 4th fourth · 5th fifth · 8th eighth · 9th ninth · 12th twelfth · 20th twentieth · 21st twenty-first</p>`,
  datesGuide: `
    <table><tr><th></th><th>Escrito</th><th>Hablado</th></tr>
    <tr><td>🇺🇸 EE. UU.</td><td>March 3, 2026 · 3/3/2026 (mes/día)</td><td>"March third, twenty twenty-six"</td></tr>
    <tr><td>🇬🇧 Reino Unido</td><td>3 March 2026 · 3/3/2026 (día/mes)</td><td>"the third of March, twenty twenty-six"</td></tr></table>
    <div class="tip es">Días y meses van con <b>mayúscula</b> en inglés: Monday, July. El día se dice siempre como <b>ordinal</b> (third, no "three").</div>
    <h3>Años</h3>
    <p>Se dividen en dos: 1995 = <i>nineteen ninety-five</i> · 1905 = <i>nineteen oh five</i> · 2000 = <i>two thousand</i> · 2008 = <i>two thousand eight</i> · 2026 = <i>twenty twenty-six</i></p>
    <h3>La hora</h3>
    <p>7:00 <i>seven o'clock</i> · 7:15 <i>seven fifteen / quarter past seven</i> · 7:30 <i>seven thirty / half past seven</i> · 7:45 <i>seven forty-five / quarter to eight</i> · a.m. (mañana) y p.m. (tarde/noche)</p>
    <h3>Preposiciones</h3>
    <p><b>on</b> + día/fecha (on Monday, on May 5th) · <b>in</b> + mes/año (in May, in 2026) · <b>at</b> + hora (at 9 a.m.)</p>`,
};
