# Bel · Tutor de idiomas con voz

Página web para aprender idiomas hablando, empezando por **inglés**. Interfaz en español.

## Qué incluye

- 🗣️ **Voz**: Bel, un pequeño espíritu del bosque con sombrero de campanilla, aparece cuando tiene algo que decirte, charla contigo de forma casual (también con voz) y se esconde. Tócala para charlar en inglés, pedir la frase del día o una recomendación.
- 🌿 **Hablar con Bel**: escena de bosque a pantalla completa. Bel conversa contigo por voz como una amiga, recuerda lo que le contaste y te corrige con cariño. La charla libre usa Claude con tu propia clave de API de Anthropic (se guarda solo en tu navegador, ⚙️ en la escena); sin clave, Bel charla en modo sencillo.
- 🎯 **Test de nivel** A1–C1 con preguntas de gramática y de escucha.
- 🎤 **Hablar y calificar pronunciación**: reconoce lo que dices y te da una nota de 0 a 100, marcando cada palabra en verde, amarillo o rojo.
- 🧩 **Estructura de oraciones**: el orden de las palabras explicado con colores (sujeto, auxiliar, verbo, objeto, lugar, tiempo) y ejercicios para ordenar.
- 📘 **Gramática**: to be, presente simple y continuo, pasado, futuro, artículos, comparativos, presente perfecto, modales, condicionales, pasiva y preposiciones, cada uno con mini-quiz.
- 🔢 **Números**: conversor, ordinales, "escucha y escribe" y "di el número".
- 📅 **Fechas y hora**: días, meses, años, formato EE. UU. vs. Reino Unido, y práctica hablada.
- 💬 **Conversaciones cotidianas**: saludos, restaurante, direcciones, compras, aeropuerto, médico, teléfono y entrevista de trabajo. Bel dice su parte y tú la tuya.
- El progreso se guarda en el navegador (localStorage).

Funciona mejor en **Chrome o Edge** (el reconocimiento de voz usa la Web Speech API; Firefox no lo soporta).

## Usarlo localmente

No necesita compilación. Sirve la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

(El micrófono requiere `localhost` o HTTPS.)

## Publicación

Cada push a `main` se publica en GitHub Pages con `.github/workflows/pages.yml`.

## Añadir un idioma

1. Copia `js/languages/en.js` a `js/languages/<código>.js` y traduce el contenido: `levelTest`, `structure`, `grammar`, `conversations`, `pronunciation`, las guías y las funciones `numberToWords`, `dateToWords`, `timeToWords`, `normalizeSpoken`.
2. Cambia `speechLang` (por ejemplo `fr-FR`).
3. En `js/languages/index.js`, importa el archivo y sustituye la entrada "próximamente" por el módulo.

## Estructura

```
index.html
css/styles.css
js/app.js          vistas y navegación
js/speech.js       voz (TTS), reconocimiento y calificación de pronunciación
js/avatar.js       Bel, la compañera animada (render 3D por capas)
js/languages/      contenido por idioma
```
