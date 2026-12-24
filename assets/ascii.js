/* Motor ASCII: dibuja el Sol, los planetas y la Luna con los 95 caracteres imprimibles de ASCII.
   Cada celda se mide en 6 puntos y se elige el carácter cuya forma más se parece, así que los
   bordes y los anillos salen definidos aunque el planeta sea pequeño.
   Las superficies se calculan una sola vez y se guardan como mapas; en cada fotograma solo se
   leen, y en pantalla solo se repintan las celdas que cambian. */
window.ASCII = (() => {
  'use strict';
  const PESO = 700, ALTO = 1.6, NT = 11, NS = 14, BASE_Y = .53, TAU = Math.PI * 2, RAD = Math.PI / 180, FUENTE = '"B612 Mono",ui-monospace,Menlo,Consolas,monospace';
  const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
  const code = c => { const i = c.charCodeAt(0) - 32; return i > 0 && i < 95 ? i : 0; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, frac = v => v - Math.floor(v), or = (v, d) => v === undefined ? d : v;

  /* ---- Ruido suave, periódico en x para que no haya costura al dar la vuelta ---- */
  const T = new Float32Array(65536); { let s = 7; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; T[i] = s / 2147483647; } }
  function noise(x, y, per) {
    per = per || 256; const xi = Math.floor(x), yf = Math.floor(y), yi = yf & 255, yj = (yi + 1) & 255; let u = x - xi, v = y - yf; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = ((xi % per) + per) % per & 255, b = (((xi + 1) % per) + per) % per & 255;
    const p = T[a + yi * 256], q = T[b + yi * 256], r = T[a + yj * 256], s = T[b + yj * 256];
    return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
  }
  /* El mismo ruido sin repetición a medida: más rápido, para lo que se calcula en cada fotograma */
  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), a = xi & 255, b = xi + 1 & 255, c = (yi & 255) << 8, d = (yi + 1 & 255) << 8; let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const p = T[a + c], q = T[b + c], r = T[a + d], s = T[b + d]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
  }
  const hash = (x, y, z) => T[(x * 73 + y * 1571 + (z || 0) * 9973) & 65535];
  /* Dos octavas de ruido: l es la longitud (0 a 1), y la latitud, p cuántas manchas caben alrededor */
  const fbm = (l, y, p, s) => noise(l * p + s, y * p * .32 + s, p) * .62 + noise(l * p * 2.6 + s, y * p * .8 + s, Math.round(p * 2.6)) * .38;

  /* ---- Elección del carácter por su forma ---- */
  const SET = ' .,:;\'"`^~-_=+*<>/\\|()!iclvrjxzsuoLJTYVPdbqp7F$%#@', TONO = ' .:-~=+*oxz%#$&@';
  let shapes = null; const lut = new Uint8Array(1 << 18), flat = new Uint8Array(64), peso = new Uint8Array(95);
  let advance = 0;
  const fontPx = cw => { if (!advance) { const x = document.createElement('canvas').getContext('2d'); x.font = `${PESO} 100px ${FUENTE}`; advance = x.measureText('M').width / 100 || .6; } return cw / advance; };
  function measure() {
    advance = 0; const w = 30, h = Math.round(w * ALTO), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `${PESO} ${fontPx(w)}px ${FUENTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000';
    const top = new Float32Array(6), tinta = {};
    const lee = ch => {
      x.clearRect(0, 0, w, h); x.fillText(ch, w / 2, h * BASE_Y); const d = x.getImageData(0, 0, w, h).data, v = new Float32Array(6); let n = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = d[(j * w + i) * 4 + 3]; v[(j * 3 / h | 0) * 2 + (i * 2 / w | 0)] += a; n += a; } tinta[ch] = n; return v;
    };
    shapes = SET.split('').map(ch => { const v = lee(ch); v.forEach((n, i) => { if (n > top[i]) top[i] = n; }); return { i: code(ch), v }; });
    shapes.forEach(s => s.v.forEach((n, i) => { s.v[i] = n / (top[i] || 1); })); lut.fill(255);
    /* Escala de tonos para zonas lisas, ordenada por la tinta real de cada carácter */
    TONO.split('').forEach(ch => { if (!(ch in tinta)) lee(ch); });
    const ink = TONO.split('').map(ch => [code(ch), tinta[ch]]).sort((a, b) => a[1] - b[1]), mx = ink[ink.length - 1][1];
    for (let i = 0; i < 64; i++) { const q = i / 63 * mx; let b = ink[0], bd = 1e12; for (const e of ink) { const d = Math.abs(e[1] - q); if (d < bd) { bd = d; b = e; } } flat[i] = b[0]; }
    for (const ch in tinta) peso[code(ch)] = Math.min(63, tinta[ch] / mx * 63);
  }
  const q8 = v => v <= 0 ? 0 : v >= 1 ? 7 : (v * 7.5 + .25) | 0;
  const pick = v => glifo(q8(v[0]) | q8(v[1]) << 3 | q8(v[2]) << 6 | q8(v[3]) << 9 | q8(v[4]) << 12 | q8(v[5]) << 15);
  /* k: los seis puntos de la celda, con 8 niveles de tinta cada uno */
  function glifo(k) {
    if (!k) return 0; if (lut[k] !== 255) return lut[k];
    let lo = 9, hi = 0, av = 0; for (let i = 0; i < 6; i++) { const e = k >> i * 3 & 7; if (e < lo) lo = e; if (e > hi) hi = e; av += e; }
    if (hi - lo <= 2 && lo > 0) return lut[k] = flat[Math.round(av / 42 * 63)] || code('.');
    let best = 0, bd = 1e9;
    for (const s of shapes) { let d = 0, m = 0; for (let i = 0; i < 6; i++) { const e = (k >> i * 3 & 7) / 7 - s.v[i]; d += e * e; m += e; } d += m * m * .12; if (d < bd) { bd = d; best = s.i; } }
    return lut[k] = best;
  }

  /* ---- Color: cada material tiene sombra, medio y luz; se mezclan en OKLab ---- */
  const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, gam = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
  function lab(h) { const n = parseInt(h.slice(1), 16), r = lin((n >> 16) / 255), g = lin((n >> 8 & 255) / 255), b = lin((n & 255) / 255), l = Math.cbrt(.4122 * r + .5363 * g + .0514 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; }
  function rgb(c) { const L = c[0], a = c[1], b = c[2], l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3, f = v => Math.round(clamp(gam(Math.max(0, v)), 0, 1) * 255); return `rgb(${f(4.0767 * l - 3.3077 * m + .231 * s)},${f(-1.2684 * l + 2.6098 * m - .3413 * s)},${f(-.0042 * l - .7034 * m + 1.7076 * s)})`; }
  const mezcla = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const ramp = (S, n) => { S = S.map(c => typeof c === 'string' ? lab(c) : c); return Array.from({ length: n }, (_, i) => { const p = i / (n - 1) * (S.length - 1), k = Math.min(S.length - 2, p | 0); return rgb(mezcla(S[k], S[k + 1], p - k)); }); };
  const MATS = {
    /* Planetas inventados */
    oceano: ['#07143a', '#2467d6', '#a5d6ff'], isla: ['#08282f', '#2aa39a', '#d2fbe9'], nube: ['#27324d', '#a9bcdc', '#ffffff'],
    cobre: ['#2b0d08', '#c9542a', '#ffbe92'], cobre2: ['#1c090a', '#82341f', '#e08d60'], chispa: ['#d8631e', '#ffb258', '#fff3dc'],
    violeta: ['#160a36', '#7145d8', '#d3bcff'], violeta2: ['#12072b', '#4b2a9c', '#a07ff0'], malva: ['#2b0d3d', '#b85bd0', '#fbd3ff'],
    carmesi: ['#2c0512', '#cc2a4e', '#ffa9b6'], carmesi2: ['#1c040f', '#821a38', '#e2627e'], brasa: ['#e2421c', '#ff8f42', '#ffe9b8'], campo: ['#6d1c40', '#ff6f92', '#ffe2ea'],
    oro: ['#2c1803', '#d08d12', '#ffe58c'], oro2: ['#211104', '#96590f', '#eab64c'], anillo: ['#111827', '#7487ab', '#e9f1ff'],
    turquesa: ['#032320', '#17a08e', '#a8fbe6'], turquesa2: ['#031718', '#13635c', '#5cd3bd'], acero: ['#0f1622', '#61728c', '#e3edfa'], piloto: ['#1fd598', '#8dffd3', '#effff8'],
    plata: ['#141b29', '#8795ae', '#ffffff'], plata2: ['#0f1521', '#5a6985', '#c6d3e8'], neon: ['#1873ff', '#68bcff', '#e6f6ff'],
    indigo: ['#0a0c36', '#444fe0', '#bcc5ff'], escarcha: ['#1b2447', '#98a8e2', '#ffffff'], aurora: ['#19c98f', '#6dfbc8', '#edfff8'],
    marino: ['#050d22', '#2f6bd0', '#b7dcff'], marino2: ['#040a19', '#1d448f', '#7fb1f2'],
    /* La Tierra y la Luna, con sus colores */
    mar: ['#081627', '#1f5480', '#86bbe0'], tierra: ['#171d10', '#66783f', '#c6cc94'], arena: ['#251a0e', '#a47f4a', '#f0d8a6'], hielo: ['#24292e', '#a3adb4', '#ffffff'],
    polvo: ['#12161f', '#78828f', '#f3f7fd'],
    /* La galaxia de los proyectos: el centro, los brazos, lo que hay entre ellos y las nubes donde nacen estrellas */
    nucleo: ['#3d1c0a', '#d98b3a', '#fff0cf'], brazo: ['#0a1636', '#3f7be0', '#e2f0ff'], bruma: ['#120e2e', '#5a4bb0', '#c3b8f7'], nebula: ['#3b0c2f', '#e2589f', '#ffd9ec']
  };
  const isDark = () => document.documentElement.getAttribute('data-modo') !== 'light';
  const PAL = {};
  function palette(dark) {
    if (dark === undefined) dark = isDark(); const key = dark ? 'd' : 'l'; if (PAL[key]) return PAL[key];
    const p = dark
      ? { sol: ramp(['#6e1f07', '#b0430c', '#e97a17', '#ffa92c', '#ffd069', '#fff3c9'], NS), cor: ramp(['#4a1507', '#a83a0b', '#ee7417', '#ffae3f', '#ffecbe'], NT), ui: ['#202b3d', '#46556e', '#93a3bd', '#eef4fd'], cometa: ['#2c4a78', '#7fb2f5', '#ffffff'] }
      : { sol: ramp(['#7a2405', '#b8460a', '#dd7410', '#ee9518', '#f5ad2f', '#f8bf4e'], NS), cor: ramp(['#f8d9ae', '#f0ad5c', '#e08328', '#c65f10', '#a34408'], NT), ui: ['#d3dbe8', '#97a5ba', '#56657e', '#0c1526'], cometa: ['#a9bfe2', '#3b74c9', '#0c2a5c'] };
    for (const k in MATS) { const S = MATS[k].map(lab); p['m_' + k] = ramp(dark ? S : [S[0], S[1], mezcla(S[1], S[2], .45)], NT); }
    return PAL[key] = p;
  }

  /* ---- Pintores: pasan la rejilla a la pantalla ----
     El de WebGL sube las letras como una imagen diminuta (un punto por celda) y la tarjeta gráfica las
     escribe todas a la vez. Si no hay tarjeta o el navegador no puede, el de lienzo repinta solo lo que cambia. */
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FRAG = `precision highp float;uniform sampler2D C,A,P;uniform vec4 m;
void main(){vec2 p=vec2(gl_FragCoord.x,m.y*m.w-gl_FragCoord.y),c=floor(p/m.xy);vec4 t=floor(texture2D(C,(c+.5)/m.zw)*255.+.5);
if(t.r<.5){gl_FragColor=vec4(0.);return;}
vec2 q=vec2(mod(t.r,16.),floor(t.r/16.))*m.xy+p-c*m.xy;gl_FragColor=vec4(texture2D(P,(t.gb+.5)/vec2(256.,4.)).rgb,1.)*texture2D(A,q/(m.xy*vec2(16.,6.))).a;}`;
  const abreGL = cv => { try { return cv.getContext('webgl', { antialias: false, depth: false, stencil: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: ASCII_GL !== 'si' }); } catch (e) { return null; } };
  const ASCII_GL = window.ASCII_GL || ''; let conGL = ASCII_GL === 'no' ? false : null;
  /* Se prueba una vez en un lienzo aparte: uno que ya ha abierto WebGL no puede volver atrás */
  function hayGL() {
    if (conGL !== null) return conGL; const gl = abreGL(document.createElement('canvas')); conGL = false; if (!gl) return false;
    const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); conGL = !!f && f.precision >= 23 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
    const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return conGL;
  }
  function pintorGL(G) {
    const gl = abreGL(G.cv); if (!gl) return null; let tex, m, buf, bytes;
    const arma = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    function inicia() {
      const p = gl.createProgram(); gl.attachShader(p, arma(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, arma(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex = ['C', 'A', 'P'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE)); gl.uniform1i(gl.getUniformLocation(p, n), i); return t; });
      m = gl.getUniformLocation(p, 'm'); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); return true;
    }
    if (!inicia()) return null;
    const P = {
      gl: true,
      medida() { buf = new Uint32Array(G.cols * G.rows); bytes = new Uint8Array(buf.buffer); gl.viewport(0, 0, G.cv.width, G.cv.height); gl.uniform4f(m, G.gw, G.gh, G.cols, G.rows); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, G.cols, G.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); },
      colores(lista) {
        const gw = G.gw, gh = G.gh, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = gw * 16; c.height = gh * 6; letras(x, gw, gh, i => [i % 16 * gw, (i >> 4) * gh]);
        gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        const p = new Uint8Array(4096); lista.forEach((k, i) => { const v = k[0] === '#' ? [1, 3, 5].map(q => parseInt(k.substr(q, 2), 16)) : k.match(/\d+/g); p[i * 4] = v[0]; p[i * 4 + 1] = v[1]; p[i * 4 + 2] = v[2]; p[i * 4 + 3] = 255; });
        gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, p);
      },
      pinta() {
        const g = G.g, c = G.c; for (let i = 0; i < g.length; i++) buf[i] = g[i] | c[i] << 8;
        gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, G.cols, G.rows, gl.RGBA, gl.UNSIGNED_BYTE, bytes); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    /* Si la tarjeta gráfica se reinicia se vuelve a montar; si no vuelve, se sigue con el lienzo normal */
    let espera = 0;
    G.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); clearTimeout(espera); espera = setTimeout(() => { conGL = false; G.pintor = null; const n = G.cv.cloneNode(false); G.cv.parentNode.replaceChild(n, G.cv); G.cv = n; G.monta(); }, 1500); });
    G.cv.addEventListener('webglcontextrestored', () => { clearTimeout(espera); if (inicia()) G.monta(); });
    return P;
  }
  /* Escribe los 95 caracteres, cada uno recortado en su hueco */
  function letras(x, gw, gh, sitio) {
    x.font = `${PESO} ${fontPx(gw)}px ${FUENTE}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i < 95; i++) { const p = sitio(i); x.save(); x.beginPath(); x.rect(p[0], p[1], gw, gh); x.clip(); x.fillText(CHARS[i], p[0] + gw / 2, p[1] + BASE_Y * gh); x.restore(); }
  }
  function pintor2D(G) {
    const x = G.cv.getContext('2d'); let pg, pc, atlas, alto;
    return {
      medida() { pg = new Uint8Array(G.cols * G.rows); pc = new Uint16Array(G.cols * G.rows); },
      /* Atlas: cada carácter en cada color. Se escribe una vez y se tiñe por filas, en varios bloques */
      colores(lista) {
        const gw = G.gw, gh = G.gh, W = 95 * gw, m = document.createElement('canvas'); m.width = W; m.height = gh; letras(m.getContext('2d'), gw, gh, i => [i * gw, 0]);
        const b = Math.max(1, Math.ceil(lista.length * gh / 4000)); alto = Math.ceil(lista.length / b); atlas = document.createElement('canvas'); atlas.width = W * b; atlas.height = alto * gh; const y = atlas.getContext('2d');
        lista.forEach((c, r) => y.drawImage(m, (r / alto | 0) * W, r % alto * gh)); y.globalCompositeOperation = 'source-atop'; lista.forEach((c, r) => { y.fillStyle = c; y.fillRect((r / alto | 0) * W, r % alto * gh, W, gh); });
        pg.fill(255);
      },
      /* Primero se borra todo lo que cambia y luego se escribe: así el navegador lo agrupa y va más deprisa */
      pinta() {
        const g = G.g, c = G.c, cols = G.cols, gw = G.gw, gh = G.gh, W = 95 * gw;
        for (let y = 0, i = 0; y < G.rows; y++) { let a = -1; for (let k = 0; k <= cols; k++) { const q = k < cols && pg[i + k] && (g[i + k] !== pg[i + k] || c[i + k] !== pc[i + k]); if (q) { if (a < 0) a = k; } else if (a >= 0) { x.clearRect(a * gw, y * gh, (k - a) * gw, gh); a = -1; } } i += cols; }
        for (let i = 0; i < g.length; i++) { const q = g[i], t = c[i]; if (q === pg[i] && (t === pc[i] || !q)) continue; if (q) x.drawImage(atlas, q * gw + (t / alto | 0) * W, t % alto * gh, gw, gh, i % cols * gw, (i / cols | 0) * gh, gw, gh); pg[i] = q; pc[i] = t; }
      }
    };
  }

  /* Ancho de cada letra para un dibujo de w píxeles con n letras de lado a lado como mucho. Se cuenta en píxeles de la
     pantalla y no de la página: así, al ampliar o reducir con el navegador, el dibujo conserva el mismo detalle */
  const letra = (w, n, min) => Math.max((min || 4) / (window.devicePixelRatio || 1), w / n);

  /* ---- Rejilla ---- */
  const BASE = ['sol', 'cor', 'ui', 'cometa'];
  class Grid {
    /* cuerpos: qué astros se van a dibujar aquí, para preparar solo sus colores. gl: si es grande, que la pinte la tarjeta gráfica */
    constructor(canvas, cw, cuerpos, gl) { this.cv = canvas; this.gl = !!gl; this.pintor = null; this.cwCss = cw; this.idx = {}; this.cols = this.rows = 0; this.need(cuerpos || []); }
    need(cuerpos) { const s = {}; cuerpos.concat('luna').forEach(k => { const b = BODIES[k]; (b ? b.mats : MATS[k] ? [k] : []).forEach(m => { s['m_' + m] = 1; }); }); this.keys = BASE.concat(Object.keys(s)); }
    resize(w, h, cw) {
      const d = Math.min(window.devicePixelRatio || 1, Math.max(1, Math.sqrt((this.gl && hayGL() ? 9e6 : 45e5) / (w * h || 1)))); cw = cw || this.cwCss; // en pantallas enormes, el lienzo no crece sin fin
      this.gw = Math.max(4, Math.round(cw * d)); this.gh = Math.round(this.gw * ALTO); this.cw = this.gw / d; this.ch = this.gh / d;
      this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / this.ch); this.w = w; this.h = h; const n = this.cols * this.rows; this.g = new Uint8Array(n); this.c = new Uint16Array(n); this.monta();
    }
    /* Prepara el lienzo y su pintor. También se usa si hay que cambiar de pintor */
    monta() {
      if (!this.pintor) this.pintor = this.gl && hayGL() && pintorGL(this) || pintor2D(this); const s = this.cv.style;
      this.cv.width = this.cols * this.gw; this.cv.height = this.rows * this.gh; s.width = this.cols * this.cw + 'px'; s.height = this.rows * this.ch + 'px'; this.pintor.medida(); if (this.pal) this.colors(this.pal);
    }
    colors(pal) {
      this.pal = pal; this.dark = pal === PAL.d; if (!this.gw) return; if (!shapes) measure();
      const lista = []; this.idx = {}; for (const k of this.keys) { this.idx[k] = lista.length; lista.push.apply(lista, pal[k]); } this.pintor.colores(lista);
    }
    clear() { this.g.fill(0); }
    put(px, py, ch, c) { const x = Math.floor(px / this.cw), y = Math.floor(py / this.ch); if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) { const i = y * this.cols + x; this.g[i] = code(ch); this.c[i] = c; } }
    text(px, py, s, c) { const x0 = Math.round(px / this.cw - s.length / 2), y = Math.floor(py / this.ch); for (let i = -1; i <= s.length; i++) { const x = x0 + i; if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue; this.g[y * this.cols + x] = i < 0 || i === s.length ? 0 : code(s[i]); this.c[y * this.cols + x] = c; } }
    wipe(x, y, w, h) { const a = Math.max(0, Math.floor(x / this.cw)), b = Math.min(this.cols, Math.ceil((x + w) / this.cw)); for (let r = Math.max(0, Math.floor(y / this.ch)); r < Math.min(this.rows, Math.ceil((y + h) / this.ch)); r++) for (let c = a; c < b; c++) this.g[r * this.cols + c] = 0; }
    flush() { this.pintor.pinta(); }
    box(cx, cy, rx, ry, fn) {
      const x0 = Math.max(0, Math.floor((cx - rx) / this.cw)), x1 = Math.min(this.cols - 1, Math.floor((cx + rx) / this.cw)), y0 = Math.max(0, Math.floor((cy - ry) / this.ch)), y1 = Math.min(this.rows - 1, Math.floor((cy + ry) / this.ch));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y, y * this.cols + x);
    }
  }
  const SX = [.25, .75, .25, .75, .25, .75], SY = [1 / 6, 1 / 6, .5, .5, 5 / 6, 5 / 6], V = new Float32Array(6);

  /* ---- Superficies. Cada astro rellena su mapa punto a punto:
     A = claridad, M = material, E = luz propia (0 a 1), F = fase de esa luz, para que parpadee o corra ---- */
  let A = 0, M = 0, E = 0, F = 0;
  const vec = (la, lo) => [Math.cos(la) * Math.sin(lo * TAU), Math.sin(la), Math.cos(la) * Math.cos(lo * TAU)];
  const wrap = d => d - Math.round(d);
  /* Remolino de brazos en espiral: 0 fuera, hasta 1 dentro */
  function ciclon(la, lo, c) {
    const dx = wrap(lo - c[1]) * TAU * Math.cos(c[0]), dy = la - c[0], r = Math.sqrt(dx * dx + dy * dy) / c[2]; if (r > 1) return 0; if (r < .1) return 0;
    return (1 - r * r) * (.42 + .58 * Math.cos((Math.atan2(dy, dx) + c[3] * Math.log(r + .06) * 2.3) * 2));
  }
  /* Marca un disco de radio r (radianes) alrededor de un punto del mapa */
  function sello(m, la, lo, r, fn) {
    const j0 = Math.max(0, Math.floor((.5 - (la + r) / Math.PI) * m.h)), j1 = Math.min(m.h - 1, Math.ceil((.5 - (la - r) / Math.PI) * m.h)), k = Math.max(.12, Math.cos(la));
    const w = Math.ceil(r / k / TAU * m.w) + 1, i0 = Math.floor(frac(lo) * m.w);
    for (let j = j0; j <= j1; j++) { const y = (.5 - (j + .5) / m.h) * Math.PI - la; for (let i = -w; i <= w; i++) { const x = (i0 + i + .5) / m.w - frac(lo), d = Math.sqrt((x * TAU * k) ** 2 + y * y) / r; if (d < 1) fn(j * m.w + ((i0 + i) % m.w + m.w) % m.w, d); } }
  }
  const MAPA = Uint8Array.from(atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+3/4/AAAAAAAAAAAAAAAAAAAA4P38//8AoAUAAAAOAAAAAAAAAAAgHv//fwDAAAAAAGAAAAAAAAAA8KgPwP9/AAAAAA4A/wNgAAAAAAAeeT+A/z8AAAAAAfD/n8EAAAAEAPBj/wD/PwAAGADB/v///38AgP//H/PNA/4PAID/gfj////////P/////4cP/wAAwP///////////wD/////jQc+wAHw/f////////9/wP///3/gABwAAPz8/////////z4AD/z/P+AJAAAA/OT///////+fAQAE4P9/wB8AAGBg+P//////P8AAAADA///nPwAAQAD+//////8f4AAAAID//+9/AADQ/P////////9gAAAAgP///38AAED+////////vwAAAAAA////xwAAwP////////8/AAAAAAD+//8PAACA//8+/////x8AAAAAAP7//wEAAIC/H57/////jwAAAAAA/v//AAAA8GHePP////9DAAAAAAD+/38AAADwgPI/////n0EAAAAAAPz/PwAAAHBQ8D////8/YQAAAAAA/P8/AAAA4B8A/////x85AAAAAADw/w8AAADwPwL/////PwQAAAAAAND/DQAAAPD//v////8/AAAAAAAA4B8IAAAA+P//v////z8AAAAAAADAHwAAAAD+/39//P//HwAAAAAAAAAeAAAAAP7///7D//8vAAAAAAAAAB4hAAAA/////oN//gAAAAAAAAAAngEBAAD+///9AT98AQAAAAAAAADwAQAAAP7///kAHvwgAAAAAAAAAIAHAAAA////OwAO+CAAAAAAAAAAAAYAAAD+//8HAA7gAQAAAAAAAAAAxB8AAPz//38ABMBAAAAAAAAAAADgPwAA/P//PwAIEMAAAAAAAAAAAMD/AADw/P8/AAAgGAAAAAAAAAAAwP8BAADw/x8AACgMAAAAAAAAAADg/wMAAPD/DwAAMB8AAAAAAAAAAPD/DwAA8P8HAAAgLgQAAAAAAAAA8P9/AADg/wMAAGAI+AAAAAAAAADw//8AAOD/AQAAQADgAQAAAAAAAOD//wEAwP8BAAAAAsACAAAAAAAA4P//AADA/wMAAAAAAAAAAAAAAADA/38AAMD/AwAAAACMAAAAAAAAAMD/fwAA4P8jAAAAAI8AAAAAAAAAAP9/AADg/zEAAACAvwEAAAAAAAAA/j8AAMD/MAAAAMD/AQAAAAAAAAD+PwAAwP8YAAAA+P8DAgAAAAAAAP4PAADA/xgAAAD4/wcAAAAAAAAA/gMAAIA/AAAAAPz/DwAAAAAAAAD/AwAAgD8AAAAA+P8PAAAAAAAAAP8DAAAAPwAAAAD4/w8AAAAAAAAA/wEAAAAfAAAAAPjwDwAAAAAAAAD/AAAAAAAAAAAAEOAHAAAAAAAAgH8AAAAAAAAAAAAAwAcAAAAAAACAHwAAAAAAAAAAAAAAAGAAAAAAAIAHAAAAAAAAAAAAAAADMAAAAAAAgAcAAAAAAAAAAAAAAAAYAAAAAACAAwAAAAAAAAAAAAAAAAwAAAAAAMADAAAAAAAAAAAAAAAAAAAAAAAAgAEAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAgAEAYAYYAAAAAAAAAAAEAAAAAAD4f/j///8HAAAAAAAAAB8AAAD8//8///////8HAAAAAAwBHgAA/v///////////w8AgP////8HAAD/////////////AQD8////PwAA/P////////////8BAID///8/AA74/////////////wAA8P////8f/v//////////////ABvA//////////////////////9//////////////////////////////////////////////////////w=='), c => c.charCodeAt(0)), bit = (x, y) => { x = (x % 160 + 160) % 160; y = clamp(y, 0, 79); const i = y * 160 + x; return MAPA[i >> 3] >> (i & 7) & 1; };
  /* Nodos repartidos por la esfera y sus enlaces más cortos, para el planeta de las redes */
  const NODOS = Array.from({ length: 15 }, (_, i) => [Math.asin(clamp(1 - 2 * (i + .5) / 15 + (hash(i, 4) - .5) * .08, -.93, .93)), frac(i * .381966 + hash(i, 8) * .04)]);
  const PLACAS = Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996 + hash(i, 6) * .7; return [r * Math.sin(a), y, r * Math.cos(a), hash(i, 21)]; });
  const PILA = [[.82, .4], [.25, -.17], [-.32, -.74]], FRANJAS = [-52, -18, 18, 52].map(d => d * RAD);
  const EQUIPOS = new Float32Array(24); // dónde están ahora los seis nodos de fuera y la mitad de cada enlace
  /* Silueta de un escudo: ancho a cada altura, y cuánto queda por dentro del borde (negativo si está fuera) */
  const bordeEscudo = (x, y) => { x = Math.abs(x); const arriba = y + 1.2 + .1 * Math.cos(x * 2.5); if (arriba < 0 || y > 1.52) return -1; if (y < .2) return Math.min(arriba, 1.2 - x); const t = (y - .2) / 1.32, w = 1.2 * (1 - t * Math.sqrt(t * Math.sqrt(t))); return (w - x) * .8; };
  const DX = Math.cos(-.98), DY = Math.sin(-.98); // hacia dónde salen las ondas de Contacto

  /* Cada uno cuenta de qué trata con la silueta y con lo que lleva encima */
  const BODIES = {
    /* Sistemas: el mundo habitado. Continentes, nubes y, en el lado de noche, las luces encendidas */
    oceano: {
      mats: ['oceano', 'isla', 'chispa', 'nube'], roll: 16, pitch: 12, spin: 1, r0: .16, rim: .5, noche: 2, lunas: [[1.62, .2, .42, .26, 'luna'], [2.05, .13, .27, .2, 'luna']],
      tex(la, lo) {
        const w = fbm(lo, la * 2.2, 4, 31), h = fbm(lo + (w - .5) * .2, la * 2.1 + w, 5, 5) + (noise(lo * 34, la * 14 + 3, 34) - .5) * .13;
        if (Math.abs(la) > 1.18 + (w - .5) * .5) { A = 1; M = 3; }
        else if (h > .555) { const t = h - .555; A = t < .018 ? .98 : .5 + t * 1.9 + (noise(lo * 52, la * 26, 52) - .5) * .2; M = 1; if (t > .02 && noise(lo * 64 + 5, la * 30, 64) > .66) E = .95; }
        else { A = h > .53 ? .62 : .3 + Math.max(0, h - .42) * 1.1; M = 0; }
      },
      nubes(la, lo) { let c = fbm(lo, la * 3.4 + 7, 8, 40) * 1.05 - .19 + (noise(lo * 40, la * 17, 40) - .5) * .14; for (const k of [[.52, .2, .46, 1], [-.46, .66, .5, -1]]) c = Math.max(c, ciclon(la, lo, k)); return c; }, corte: .6, deriva: .0032
    },
    /* Redes: una malla de nodos encendidos sobre cobre y, alrededor, el anillo de equipos con sus enlaces */
    red: {
      mats: ['cobre', 'cobre2', 'chispa'], roll: 24, pitch: 14, spin: .8, r0: .4, rim: .3, ext: 1.47, luz: (f, tt) => f > .99 ? 1 : frac(f - tt * .4) < .16 ? 1 : .5,
      tex(la, lo) { const n = fbm(lo, la * 2.4, 5, 11), g = noise(lo * 30, la * 12, 30); A = .2 + n * .5 + (g - .5) * .14; M = n < .5 ? 1 : 0; },
      post(m) {
        const V3 = NODOS.map(n => vec(n[0], n[1])), hecho = {};
        const raya = (k, d, fase) => { const e = d < .6 ? 1 : .4; if (m.e[k] < e * 255) { m.e[k] = e * 255; m.m[k] = 2; m.f[k] = frac(fase) * 254; m.a[k] = 60; } };
        V3.forEach((p, i) => {
          V3.map((q, j) => [p[0] * q[0] + p[1] * q[1] + p[2] * q[2], j]).filter(d => d[1] !== i).sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(d => {
            const j = d[1], id = Math.min(i, j) + '-' + Math.max(i, j); if (hecho[id]) return; hecho[id] = 1; const q = V3[j], ang = Math.acos(d[0]), N = Math.ceil(ang / .016);
            for (let k = 0; k <= N; k++) { const f = k / N, a = Math.sin((1 - f) * ang) / Math.sin(ang), b = Math.sin(f * ang) / Math.sin(ang), x = a * p[0] + b * q[0], y = a * p[1] + b * q[1], z = a * p[2] + b * q[2]; sello(m, Math.asin(clamp(y, -1, 1)), Math.atan2(x, z) / TAU, .033, (n, dd) => raya(n, dd, f * ang * .8 + i * .37)); }
          });
        });
        NODOS.forEach(n => sello(m, n[0], n[1], .17, (k, d) => { const c = d < .62; m.e[k] = c ? 255 : 0; m.m[k] = c ? 2 : 1; m.a[k] = c ? 200 : 20; m.f[k] = 255; }));
      },
      fuera(x, y, r, tt) {
        if (r < 1.07) return 0; if (this.t !== tt) { this.t = tt; this.g = tt * .045; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + this.g; EQUIPOS[i * 2] = Math.cos(a); EQUIPOS[i * 2 + 1] = Math.sin(a); } }
        const a = (giro2(y, x) - this.g / TAU) * 6, i = Math.floor(a), f = a - i, n = i * 2 + 12000, c = (f < .5 ? n : n + 2) % 12 * 2, u = x - EQUIPOS[c] * 1.33, v = y - EQUIPOS[c + 1] * 1.33, d = u * u + v * v;
        if (d < .0165) return 1; if (d < .026) return 0; const m = (n + 1) % 12 * 2, p = x * EQUIPOS[m] + y * EQUIPOS[m + 1] - 1.152; return p < .036 && p > -.036 ? (frac(f + tt * .3 + i * .37) < .2 ? 1 : .4) : 0;
      }, matFuera: 2
    },
    /* Virtualización: un gigante de gas con un gran ojo y, girando a su alrededor, copias suyas en miniatura */
    gigante: {
      mats: ['violeta', 'violeta2', 'malva'], roll: 12, pitch: 8, spin: 2.1, r0: .1, rim: .35, lunas: [[1.36, .2, .8, .13, 'gigante'], [1.76, .16, .56, .1, 'gigante'], [2.12, .125, .4, .13, 'gigante']],
      tex(la, lo) {
        const w = (noise(lo * 9, la * 5, 9) - .5) * 13 + (noise(lo * 26, la * 14 + 7, 26) - .5) * 7, d = la / RAD, b = d + w, s = Math.sin(b * .155 + .4) * .72 + Math.sin(b * .39 + 1.3) * .28;
        const ex = wrap(lo - .3) * 360 / 31, ey = (d + 17) / 16, r = Math.sqrt(ex * ex + ey * ey);
        if (r < 1) { const a = Math.atan2(ey, ex) + r * 5.5; A = .56 + .32 * Math.cos(a * 2) * r + (r < .26 ? -.4 : 0) + r * .16; M = r < .26 ? 1 : 2; return; }
        if (r < 1.26) { A = .1; M = 1; return; }
        A = .52 + s * .42 + (noise(lo * 48, la * 30, 48) - .5) * .16; M = s > .45 ? 2 : s < -.25 ? 1 : 0;
      }
    },
    /* Seguridad: un mundo blindado con ojos de cerradura encendidos, dentro de un escudo por el que corre la luz */
    escudo: {
      mats: ['carmesi', 'carmesi2', 'brasa', 'campo'], roll: 0, pitch: 4, spin: .8, r0: .5, rim: .3, ext: 1.72, luz: (f, tt) => .84 + .16 * Math.sin(tt * 1.7),
      tex(la, lo) {
        const x = wrap(lo * 3 - .5) / 3 * TAU * Math.cos(la), y = la - .13, d = Math.sqrt(x * x + y * y), pie = la < .06 && la > -.42 ? .075 + (.06 - la) * .2 : 0;
        if (d < .2 || (pie && Math.abs(x) < pie)) { A = .5; E = 1; M = 2; return; }
        if (d < .33 || (la < .06 && la > -.54 && Math.abs(x) < .1 + pie)) { A = .1; M = 1; return; }
        const p = vec(la, lo); let a = -2, b = -2, id = 0; for (const q of PLACAS) { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; if (d > a) { b = a; a = d; id = q[3]; } else if (d > b) b = d; }
        const g = Math.acos(clamp(b, -1, 1)) - Math.acos(clamp(a, -1, 1)), n = noise(lo * 26, la * 12, 26);
        if (g < .05) { A = .07; M = 1; } else { A = (g < .11 ? .86 : .42 + id * .34) + (n - .5) * .14; M = id < .42 ? 1 : 0; }
      },
      fuera(x, y, r, tt) { if (r < 1.02) return 0; const d = bordeEscudo(x, y); if (d < 0 || d > .125) return 0; const k = Math.max(0, Math.cos(giro2(y, x) * TAU - tt * .8)); return .46 + .54 * k * k * k; }, matFuera: 3
    },
    /* Servicios: mundo dorado con un anillo de piezas que no deja de dar vueltas */
    anillos: {
      mats: ['oro', 'oro2', 'anillo'], roll: -17, pitch: 0, spin: 1.9, r0: 0, rim: .3, ext: 2.3,
      rings: [{ n: [.08, .93, -.36], r: [1.3, 2.28], gaps: [[1.58, 1.7]], pieza: (q, x, y, tt) => q < 1.6 ? .5 + .4 * noise(q * 30, 5) : frac(giro2(y, x) * 20 + tt * .11) < .74 ? 1 : 0 }],
      vacio: (x, y, r2) => { const z = (.08 * x + .93 * y) / .36; return r2 + z * z > 6.5; },
      tex(la, lo) { const d = la / RAD + (noise(lo * 12, la * 8, 12) - .5) * 9 + (noise(lo * 30, la * 16, 30) - .5) * 4, n = Math.sin(d * .17) * .65 + Math.sin(d * .47 + 1) * .35; A = .56 + n * .42 + (noise(lo * 44, la * 26, 44) - .5) * .1; M = n < -.12 ? 1 : 0; }
    },
    /* Automatización: una rueda dentada con un mundo de maquinaria en el eje */
    maquina: {
      mats: ['turquesa', 'turquesa2', 'acero', 'piloto'], roll: 20, pitch: 10, spin: .5, r0: 0, rim: .3, ext: 1.36, luz: (f, tt) => frac(f + tt * .07) < .72 ? 1 : .12,
      fila: la => { let k = 0; while (k < 4 && la > FRANJAS[k]) k++; return k; },
      tex(la, lo) {
        const k = this.fila(la), a = k ? FRANJAS[k - 1] : -Math.PI / 2, b = k < 4 ? FRANJAS[k] : Math.PI / 2, n = [5, 10, 14, 10, 5][k], x = lo * n, i = Math.floor(x), fx = x - i, h = hash(i, k, 2), y = (la - a) / (b - a), d = Math.min(k ? la - a : 9, k < 4 ? b - la : 9);
        if (d < .045) { A = .06; M = 1; return; }
        if (k % 2) { if (d < .16 && fx < .46) { A = .06; M = 1; return; } A = .95 - Math.abs(y - .5) * .5; if (Math.abs(y - .5) < .13 && fx > .58 && fx < .86) A = .2; M = 2; return; }
        if (h > .55 && Math.abs(y - .5) < .24 && Math.abs(fx - .5) < .3) { A = .3; E = 1; M = 3; F = hash(i, k, 9); return; }
        A = fx < .1 ? .12 : .42 + h * .4; M = h < .42 ? 1 : 0;
      },
      flujo: (la, k) => [.018, -.024, .016, -.024, .018][k],
      fuera(x, y, r, tt) { if (r < 1.17) return r < 1.05 ? 0 : r < 1.09 ? .5 : .95; const f = Math.abs(frac(giro2(y, x) * 12 + tt * .1) - .5); return r < 1.17 + .18 * clamp((.29 - f) * 9 + .5, 0, 1) ? .95 : 0; }, matFuera: 2, solido: 1
    },
    /* Web y datos: tres discos apilados, como el símbolo de una base de datos, con el núcleo encendido */
    datos: {
      mats: ['plata', 'plata2', 'neon'], roll: -9, pitch: 24, spin: .6, r0: 0, rim: .25, ext: 1.14, pila: 1, luz: (f, tt) => frac(f * 7 + tt * (.1 + f * .25)) < .62 ? 1 : .12,
      fila: la => { const s = Math.sin(la); return s > .325 ? 0 : s > -.245 ? 1 : 2; },
      tex(la, lo) {
        const k = this.fila(la), s = Math.sin(la), y = clamp((PILA[k][0] - s) / (PILA[k][0] - PILA[k][1]), 0, 1), n = 13, x = lo * n + k * .5, i = Math.floor(x) % n, fx = x - Math.floor(x), h = hash(i, k * 5, 4);
        if (h > .52 && Math.abs(fx - .5) < .32 && Math.abs(y - .56) < .2) { A = .2; E = 1; M = 2; F = hash(i, k * 5, 7); return; }
        A = y < .16 ? 1 : fx < .09 ? .3 : .66 + h * .3; M = 0;
      },
      flujo: (la, k) => [.014, -.02, .016][k]
    },
    /* Contacto: mundo helado con auroras que emite una señal, tres ondas pegadas a él */
    senal: {
      mats: ['indigo', 'escarcha', 'aurora', 'campo'], roll: 14, pitch: -10, spin: .9, r0: .7, rim: .55, ext: 1.74, luz: (f, tt) => .7 + .3 * Math.sin((f - tt * .12) * TAU),
      tex(la, lo) {
        const w = noise(lo * 5, la * 2.4, 5) - .5, r = Math.abs(noise(lo * 6 + w * 2.6, la * 3 + 9, 6) - .5) * 2, r2 = Math.abs(noise(lo * 13 - w * 2, la * 6 + 30, 13) - .5) * 2, d = Math.abs(la) / RAD + w * 16, c = noise(lo * 30, 5, 30);
        if (d > 48 && d < 66 && c > .3) { E = (.6 + c * .5) * (1 - Math.abs(d - 57) / 10); A = .3; M = 2; F = lo * 3 + c * .4; if (E > .2) return; E = 0; }
        A = .3 + noise(lo * 9, la * 5, 9) * .4; M = 0; if (r < .11) { A = 1 - r * 2; M = 1; } else if (r2 < .06) { A = .8; M = 0; } else if (d > 70) { A = .96; M = 1; }
      },
      fuera(x, y, r, tt) {
        const k = (r - 1.13) / .23, i = Math.floor(k); if (k < 0 || i > 2 || k - i > .48 || x * DX + y * DY < r * (.9 - i * .012)) return 0;
        return .32 + .68 * Math.max(0, Math.cos((tt * .55 - i * .17) * TAU)) ** 2;
      }, matFuera: 1, vacio: (x, y) => x * DX + y * DY < .8
    },
    /* El planeta del menú: anillos y azul de noche */
    marca: { mats: ['marino', 'marino2', 'anillo'], roll: -20, pitch: 0, spin: 1.9, r0: 0, rim: .45, ext: 2.05, rings: [{ n: [0, .93, -.37], r: [1.38, 2.05], gaps: [[1.68, 1.76]] }], tex(la, lo) { BODIES.anillos.tex(la, lo); } },
    luna: {
      mats: ['polvo'], roll: 0, pitch: 0, spin: .3, r0: 0, rim: .1, tex(la, lo) {
        A = .8 - (fbm(lo, la * 2, 5, 21) > .54 ? .26 : 0); M = 0; const x = lo * 22, y = la * 7, xi = Math.floor(x), yi = Math.floor(y);
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = ((xi + i) % 22 + 22) % 22, h = hash(a, yi + j, 3); if (h < .45) continue; const dx = x - xi - i - hash(a, yi + j, 1), dy = y - yi - j - hash(a, yi + j, 2), d = Math.sqrt(dx * dx + dy * dy) / (.2 + h * .32); if (d < .75) A *= .72; else if (d < 1.05) A = Math.min(1, A * 1.3); }
      }
    },
    /* La única de verdad: la Tierra, con la costa real y nubes que se mueven */
    tierra: {
      mats: ['mar', 'tierra', 'arena', 'hielo'], roll: 18, pitch: 12, spin: 1, r0: .53, w: 512, tex(la, lo) {
        const x = frac(lo) * 160 - .5, y = (.5 - la / Math.PI) * 80 - .5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
        const land = (bit(xi, yi) * (1 - fx) + bit(xi + 1, yi) * fx) * (1 - fy) + (bit(xi, yi + 1) * (1 - fx) + bit(xi + 1, yi + 1) * fx) * fy > .5, d = la / RAD, g = frac(lo) * 360 - 180;
        if (d < -66 || d > 80 || (land && (d > 72 || (g > -56 && g < -20 && d > 61)))) { A = .95; M = 3; }
        else if (land) { const dry = (d > 13 && d < 33 && g > -18 && g < 73) || (d > 34 && d < 47 && g > 55 && g < 110) || (d < -18 && d > -31 && g > 114 && g < 144) || (d < -17 && d > -29 && g > 12 && g < 26) || (d > 24 && d < 40 && g > -118 && g < -101); A = dry ? .84 : .6 + noise(lo * 40, la * 16, 40) * .12; M = dry ? 2 : 1; }
        else { A = .4; M = 0; }
      },
      nubes: (la, lo) => noise(lo * 13, la * 5.4 + 9, 13) * .6 + noise(lo * 31, la * 12 + 4, 31) * .4, corte: .7, deriva: .0015
    }
  };
  /* Las asignaturas reutilizan estas superficies con otros nombres o colores: ver apuntes/lista.js */
  const pinta = (base, mats) => { const o = {}; for (const k in BODIES[base]) o[k] = BODIES[base][k]; o.mats = mats; return o; };
  BODIES.base = pinta('datos', ['turquesa', 'turquesa2', 'piloto']);
  for (const k in BODIES) { const b = BODIES[k]; (b.rings || []).forEach(g => { const n = g.n, m = Math.sqrt(1 - n[0] * n[0]); g.e = [m, -n[0] * n[1] / m, -n[0] * n[2] / m]; g.f = [0, n[2] / m, -n[1] / m]; }); // dos ejes dentro del anillo
    b.cr = Math.cos(-b.roll * RAD); b.sr = Math.sin(-b.roll * RAD); b.cp = Math.cos(b.pitch * RAD); b.sp = Math.sin(b.pitch * RAD); b.ext = b.ext || 1; b.rim = b.rim || 0; }

  /* Calcula el mapa de un astro la primera vez que hace falta */
  function lienzo(b, w) { const h = w / 2, n = w * h; return { w, h, a: new Uint8Array(n), m: new Uint8Array(n), e: new Uint8Array(n), f: new Uint8Array(n), n: b.nubes ? new Uint8Array(n) : null, v: new Float32Array(h) }; }
  function fila(b, m, j) {
    const w = m.w, la = (.5 - (j + .5) / m.h) * Math.PI; if (b.flujo) m.v[j] = b.flujo(la, b.fila(la));
    for (let i = 0; i < w; i++) { const lo = (i + .5) / w, k = j * w + i; A = .8; M = E = F = 0; b.tex(la, lo); m.a[k] = clamp(A, 0, 1) * 255; m.m[k] = M; m.e[k] = clamp(E, 0, 1) * 255; m.f[k] = frac(F) * 255; if (m.n) m.n[k] = clamp(b.nubes(la, lo), 0, 1) * 255; }
  }
  function mapa(b) { if (!b.map) { const m = lienzo(b, b.w || 256); for (let j = 0; j < m.h; j++) fila(b, m, j); if (b.post) b.post(m); b.map = m; } return b.map; }
  /* De cerca hace falta el doble de detalle. Ese mapa se prepara a ratos, sin parar la animación */
  function afina(b) {
    if (b.fino !== undefined) return b.fino; b.fino = null; if (b.w) return null; const m = lienzo(b, 512); let j = 0;
    const libre = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 120 }) : f => setTimeout(f, 20), sigue = () => { const t = performance.now(); while (j < m.h && performance.now() - t < 6) fila(b, m, j++); if (j < m.h) libre(sigue); else { if (b.post) b.post(m); b.fino = m; } }; libre(sigue); return null;
  }

  /* Copia a mitad de tamaño para verlo de lejos: evita que las líneas finas parpadeen */
  function reduce(m) {
    const w = m.w / 2, h = m.h / 2, n = w * h, r = { w, h, a: new Uint8Array(n), m: new Uint8Array(n), e: new Uint8Array(n), f: new Uint8Array(n), n: m.n ? new Uint8Array(n) : null, v: new Float32Array(h) };
    for (let j = 0; j < h; j++) {
      r.v[j] = m.v[j * 2];
      for (let i = 0; i < w; i++) {
        const k = j * w + i, q = [j * 2 * m.w + i * 2, j * 2 * m.w + i * 2 + 1, (j * 2 + 1) * m.w + i * 2, (j * 2 + 1) * m.w + i * 2 + 1]; let a = 0, e = 0, c = 0, t = q[0]; const v = [0, 0, 0, 0, 0, 0];
        for (const p of q) { a += m.a[p]; e += m.e[p]; if (m.n) c += m.n[p]; if (m.e[p] > m.e[t]) t = p; v[m.m[p]] += 1 + m.e[p] / 64; }
        let b = 0; for (let z = 1; z < 6; z++) if (v[z] > v[b]) b = z;
        r.a[k] = a / 4; r.e[k] = Math.min(255, e / 4 * 1.35); r.m[k] = b; r.f[k] = m.f[t]; if (r.n) r.n[k] = c / 4;
      }
    }
    return r;
  }
  function nivel(b, R) { let m = Math.PI * R / mapa(b).h > 2.7 && afina(b) || mapa(b); while (m.h > 32 && Math.PI * R / m.h < 1.9) m = m.sig || (m.sig = reduce(m)); return m; }

  const spin = (name, tt) => { const b = BODIES[name] || BODIES.luna; return b.r0 - tt * .016 * b.spin; };
  /* Dónde cae una latitud y longitud sobre el disco: [u, v, profundidad] */
  function project(name, lat, lon, rot) {
    const b = BODIES[name], la = lat * RAD, f = ((lon + 180) / 360 - rot) * TAU, a = Math.sin(f) * Math.cos(la), y = -Math.sin(la), z = Math.cos(f) * Math.cos(la), c = y * b.cp + z * b.sp;
    return [a * b.cr + c * b.sr, -a * b.sr + c * b.cr, -y * b.sp + z * b.cp];
  }

  /* Tablas para no repetir raíces ni potencias en cada punto */
  const NACOS = 2048, ACOS = Float32Array.from({ length: NACOS + 2 }, (_, i) => Math.acos(clamp(1 - i / NACOS * 2, -1, 1)) / Math.PI), LUZ = Float32Array.from({ length: 258 }, (_, i) => Math.min(1, i / 256 * 1.1 + .02) ** .85);
  /* Ángulo en vueltas (-0,5 a 0,5), con un error menor que una milésima de vuelta */
  function giro2(y, x) { const a = x < 0 ? -x : x, b = y < 0 ? -y : y, m = a > b ? a : b, q = m ? (a > b ? b : a) / m : 0, s = q * q; let r = ((-.0464964749 * s + .15931422) * s - .327622764) * s * q + q; r *= .159154943; if (b > a) r = .25 - r; if (x < 0) r = .5 - r; return y < 0 ? -r : r; }
  /* Tono y tinta según la luz: una tabla por cada nivel de realce */
  const CURVAS = {};
  function curva(fz, dk) {
    const n = Math.round(fz * 8), k = n + (dk ? 'd' : 'l'); if (CURVAS[k]) return CURVAS[k]; const f = n / 8, exp = .8 - .28 * f, gan = 1.1 + .1 * f, v = new Float32Array(258), t = new Float32Array(258);
    for (let i = 0; i < 258; i++) { const l = Math.min(1, i / 256); v[i] = dk ? Math.min(1, l ** exp * gan) : clamp(1.04 + .1 * f - l * .95, .1, 1); t[i] = l ** exp * (NT - 1); } return CURVAS[k] = { v, t };
  }

  /* ---- Qué se ve en un punto del disco, medido en radios y ya girado (a, c). Deja el resultado en M y luz ---- */
  let luz = 0, LX = 0, LY = 0, LZ = 1, CLARO = false; // CLARO: sobre fondo claro, lo que brilla se escribe con más tinta en vez de con menos
  function anillo(b, a, c, r2, dentro, tt) {
    let mejor = -9, w = 0, pz = 0;
    for (const g of b.rings) {
      const z = -(g.n[0] * a + g.n[1] * c) / g.n[2]; if ((dentro && z < 0) || z < mejor) continue;
      const q = Math.sqrt(r2 + z * z); if (q < g.r[0] || q > g.r[1] || g.gaps.some(h => q > h[0] && q < h[1])) continue;
      const v = g.pieza ? g.pieza(q, a * g.e[0] + c * g.e[1] + z * g.e[2], a * g.f[0] + c * g.f[1] + z * g.f[2], tt) : .6 + .4 * noise(q * 30, 5); if (v) { mejor = z; pz = z; w = v; }
    }
    if (!w) return false; const k = a * LX + c * LY + pz * LZ; let l = .94;
    if (k < 0) { const x = a - k * LX, y = c - k * LY, z = pz - k * LZ; if (x * x + y * y + z * z < 1) l = .1; } // sombra del planeta sobre el anillo
    M = 2; luz = CLARO ? .6 - .34 * w : w * l; return true;
  }
  /* Discos apilados: el rayo da en el canto de un disco, se cuela por un hueco hasta la tapa del siguiente o choca con el núcleo */
  function pila(b, m, a, c, rot, tt, amb) {
    const K = .52, cp = b.cp, sp = b.sp, A = cp * cp + K * sp * sp, B = c * sp * cp * (1 - K), D = B * B - A * (a * a + c * c * (sp * sp + K * cp * cp) - 1); if (D < 0) return false;
    let z = (Math.sqrt(D) - B) / A; const h = z * sp - c * cp; let k = 0; while (k < 3 && h < PILA[k][1]) k++; if (k > 2) return false;
    if (h > PILA[k][0]) { // tapa del disco, o el núcleo antes de llegar a ella
      const t = PILA[k][0]; z = (t + c * cp) / sp; const z2 = c * sp + z * cp, r2 = a * a + z2 * z2, n = .1 - a * a, zn = n > 0 ? (Math.sqrt(n) - c * sp) / cp : -9, hn = zn * sp - c * cp;
      if (k && n > 0 && hn > t && hn < PILA[k - 1][1]) { M = 2; luz = .62 + .38 * Math.sqrt(n * 10); return true; }
      if (r2 > 1 - K * t * t) return false; const nl = sp * LZ - cp * LY; M = 0; luz = r2 < .1 ? 1 : (r2 > .62 || (r2 > .24 && r2 < .34) ? .95 : .62) * (.3 + .7 * clamp(nl * 1.2 + .15, 0, 1)); if (r2 < .1) M = 2; if (k) luz *= .16; return true; // la de los de abajo queda en sombra
    }
    const z2 = c * sp + z * cp, w = Math.sqrt(a * a + z2 * z2) || 1, nx = a / w, nz = z2 / w, nl = nx * LX + nz * (LZ * cp + LY * sp), l = nl <= 0 ? 0 : LUZ[nl * 256 | 0];
    let j = ACOS[(1 - h) * .5 * NACOS + .5 | 0] * m.h | 0; const x = giro2(a, z2) + rot + m.v[j] * tt, q = j * m.w + ((x - Math.floor(x)) * m.w | 0); let e = m.e[q] / 255; M = m.m[q]; if (e) e *= b.luz(m.f[q] / 255, tt);
    luz = CLARO && e > .15 ? .55 - .42 * e : Math.min(1, m.a[q] / 255 * (amb + (1 - amb) * l) + e); return true;
  }
  function punto(b, m, a, c, rot, tt, amb) {
    if (b.pila) return pila(b, m, a, c, rot, tt, amb);
    const r2 = a * a + c * c, dentro = r2 < 1; if (b.rings && anillo(b, a, c, r2, dentro, tt)) return true;
    if (!dentro) {
      if (!b.fuera) return false; const r = Math.sqrt(r2); if (r > b.ext) return false;
      const f = b.fuera(a, c, r, tt); if (!f) return false; M = b.matFuera; luz = b.solido ? Math.min(CLARO ? .6 : 1, f * clamp(.56 + a * LX + c * LY, .3, 1)) : CLARO ? .62 - .5 * f : f; return true;
    }
    const nz = Math.sqrt(1 - r2), y2 = c * b.cp - nz * b.sp, z2 = c * b.sp + nz * b.cp, nl = a * LX + c * LY + nz * LZ;
    let l = nl <= 0 ? 0 : LUZ[nl * 256 | 0];
    if (b.rings && l > 0) { const g = b.rings[0], n = g.n, k = -(a * n[0] + c * n[1] + nz * n[2]) / (LX * n[0] + LY * n[1] + LZ * n[2]); if (k > 0) { const x = a + k * LX, y = c + k * LY, z = nz + k * LZ, q = Math.sqrt(x * x + y * y + z * z); if (q > g.r[0] && q < g.r[1]) l *= .42; } }
    let j = ACOS[(1 + y2) * .5 * NACOS + .5 | 0] * m.h | 0; if (j >= m.h) j = m.h - 1; const lo = giro2(a, z2) + rot, x = lo + m.v[j] * tt, k = j * m.w + ((x - Math.floor(x)) * m.w | 0);
    let al = m.a[k] / 255, e = m.e[k]; M = m.m[k];
    if (m.n) { const y = lo + b.deriva * tt, n = m.n[j * m.w + ((y - Math.floor(y)) * m.w | 0)] / 255; if (n > b.corte) { M = b.mats.length - 1; al = Math.min(1, .74 + (n - b.corte) * 2.4); e = 0; } }
    if (e) { e = e / 255 * clamp(b.luz ? b.luz(m.f[k] / 255, tt) : 1, 0, 1); if (b.noche) { e *= clamp(.5 - nl * 2.6, 0, 1); if (e > .12) M = b.noche; } }
    const q = 1 - nz; luz = al * (amb + (1 - amb) * l) + e + b.rim * q * q * q * (.16 + .84 * clamp(.35 + nl * .65, 0, 1)); if (CLARO && e > .15 && !b.noche) luz = .55 - .42 * e; else if (luz > 1) luz = 1;
    return true;
  }
  const cnt = new Float32Array(8);
  /* o: L luz, rot giro, tt tiempo, dim atenuar, fuerza realzar las letras, fade disolver, keep(x, y), gap hueco alrededor */
  function planet(G, cx, cy, R, name, o) {
    o = o || {}; const b = BODIES[name] || BODIES.luna, L = o.L || [-.52, -.4, .75], ext = R > G.cw * 4 ? b.ext : Math.min(b.ext, 1), gap = or(o.gap, G.cw * .9), base = b.mats.map(m => G.idx['m_' + m]), rot = o.rot || 0, amb = or(o.amb, .035), tt = o.tt || 0, m = nivel(b, R), fz = o.fuerza || 0, T = curva(fz, G.dark), keep = o.keep, fade = o.fade, cw = G.cw, ch = G.ch, cols = G.cols;
    const lim = ext + gap / R, medio = Math.sqrt(cw * cw + ch * ch) / 2 / R, l3 = (lim + medio) ** 2, h2 = (1 + gap / R) ** 2, h3 = (1 + gap / R + medio) ** 2, e2 = ext * ext, k0 = 1 - (o.dim || 0) + .08 * fz, dx = cw * .5 / R, dy = ch / 3 / R, cr = b.cr, sr = b.sr, x0 = Math.max(0, Math.floor((cx - lim * R) / cw)), x1 = Math.min(cols - 1, Math.floor((cx + lim * R) / cw)), y0 = Math.max(0, Math.floor((cy - lim * R) / ch)), y1 = Math.min(G.rows - 1, Math.floor((cy + lim * R) / ch));
    LX = L[0] * cr - L[1] * sr; LY = L[0] * sr + L[1] * cr; LZ = L[2]; CLARO = !G.dark;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u0 = ((x + .25) * cw - cx) / R, v0 = ((y + 1 / 6) * ch - cy) / R; let n = 0, sum = 0, near = false, key = 0;
      { const u = u0 + dx * .5, v = v0 + dy, q = u * u + v * v; if (q > l3 || q > h3 && b.vacio && b.vacio(u * cr - v * sr, u * sr + v * cr, q)) continue; }
      if (keep && !keep(x, y) || fade && hash(x, y) < fade) continue;
      for (let q = 0; q < 6; q++) cnt[q] = 0;
      for (let s = 0; s < 6; s++) {
        const u = u0 + (s & 1) * dx, v = v0 + (s >> 1) * dy, r2 = u * u + v * v;
        if (r2 < e2 && punto(b, m, u * cr - v * sr, u * sr + v * cr, rot, tt, amb)) { const l = luz; key |= q8(T.v[l * 256 | 0]) << 3 * s; cnt[M] += .02 + l; sum += l; n++; }
        else if (r2 < h2) near = true;
      }
      const i = y * cols + x; if (!n) { if (near) G.g[i] = 0; continue; }
      const g = glifo(key); if (!g && !near && ext > 1) continue;
      let k = 0; for (let q = 1; q < 6; q++) if (cnt[q] > cnt[k]) k = q; const t = T.t[sum / n * 256 | 0] * k0 + .5 | 0; G.g[i] = g; G.c[i] = base[k] + (t > NT - 1 ? NT - 1 : t < 0 ? 0 : t);
    }
  }
  /* Lunas que giran alrededor de un planeta; front elige las de delante o las de detrás */
  function moons(G, cx, cy, R, name, tt, front, o) {
    o = o || {}; const b = BODIES[name]; if (!b || !b.lunas) return;
    b.lunas.forEach((q, k) => {
      const d = q[0], r = q[1] * R, a = tt * q[2] + k * 2.1, z = Math.sin(a); if (z > 0 !== front) return; const p = Math.cos(a) * d * R, w = z * d * R * q[3], x = cx + p * b.cr + w * b.sr, y = cy - p * b.sr + w * b.cr, I = G.idx['m_' + BODIES[q[4]].mats[0]];
      if (!front && Math.hypot(x - cx, y - cy) < R + r * .4) return; if (o.fade && hash(k, 9) < o.fade) return; if (o.keep && !o.keep(x / G.cw | 0, y / G.ch | 0)) return;
      if (r > G.cw * 1.9) planet(G, x, y, r, q[4], { L: o.L, gap: G.cw * .6, rot: spin(q[4], tt) + k * .3, tt, keep: o.keep, fuerza: o.fuerza }); else G.put(x, y, r > G.cw * 1.1 ? 'O' : r > G.cw * .55 ? 'o' : '.', I + NT - 3);
    });
  }

  /* ---- Sol: superficie que hierve, corona de rayos y chispas que salen despedidas ---- */
  const SPOTS = [[.3, .12, .085], [.27, .165, .05], [-.24, .62, .1], [-.2, .69, .045], [.16, .84, .06]], LOOPS = [[-2.25, .19, .36, 0], [.45, .13, .28, 2.4], [2.5, .16, .26, 4.1]];
  const NA = 900, RAYO = new Float32Array(NA), INV = new Float32Array(NA), HEBRA = new Float32Array(NA), TIRO0 = new Float32Array(NA), TIRO1 = new Float32Array(NA), BRILLO = new Float32Array(NA), LAZO = new Float32Array(NA * 2), POT = Float32Array.from({ length: 257 }, (_, i) => (i / 256) ** 1.6);
  /* Lo que se mueve hacia fuera dentro de cada rayo: un dibujo que se calcula una vez y se desplaza */
  let FLUJO = null;
  function flujo() {
    FLUJO = new Uint8Array(NA * 256); const sv = v => v * v * (3 - 2 * v);
    for (let r = 0; r < 256; r++) { const y = r / 16, yi = y | 0, v = sv(y - yi), c = (yi & 15) << 8, d = (yi + 1 & 15) << 8; for (let j = 0; j < NA; j++) { const x = j / NA * 44, xi = x | 0, u = sv(x - xi), a = xi, b = (xi + 1) % 44, p = T[a + c], q = T[a + d]; FLUJO[r * NA + j] = 210 * (.35 + .85 * ((p + (T[b + c] - p) * u) * (1 - v) + (q + (T[b + d] - q) * u) * v)); } }
  }
  /* Corona: velos anchos que cambian despacio (RAYO, HEBRA) y destellos finos que nacen en el borde,
     se estiran, se sueltan y se apagan (de TIRO0 a TIRO1). El puntero (tiro) los atrae */
  function rayos(tt, tiro, n) {
    const cerca = a => { if (!tiro || tiro.k < .01) return 0; let d = Math.abs(a - tiro.a); if (d > .5) d = 1 - d; return tiro.k * Math.exp(-((d / .06) ** 2)); };
    for (let i = 0; i < NA; i++) {
      const a = i / NA, p = noise(a * 6 + tt * .02, tt * .11, 6), q = noise(a * 17 - tt * .03, 30 + tt * .16, 17), f = noise(a * 58 + tt * .05, 60 + tt * .32, 58);
      RAYO[i] = .16 + 1.05 * (p * .5 + q * .5) ** 2 + cerca(a) * .5; INV[i] = 1 / RAYO[i]; HEBRA[i] = .3 + f * .6; BRILLO[i] = 0;
    }
    for (let k = 0; k < n; k++) {
      const T0 = 4 + hash(k, 1) * 5, q = tt / T0 + hash(k, 2), z = Math.floor(q), f = q - z, a = hash(k, z, 3), c = cerca(a), L = (.3 + .85 * hash(k, z, 4) ** 1.6) * (1 + c * .7), s = Math.min(1, (1 - f) * 1.7) * (.55 + .45 * hash(k, z, 6)) + c * .3;
      const i0 = Math.round(a * NA), w = hash(k, z, 5) > .6 ? 2 : 1, e1 = L * (1 - (1 - Math.min(1, f / .55)) ** 2), e0 = f < .4 ? 0 : L * ((f - .4) / .6) ** 1.4;
      for (let d = -w; d <= w; d++) { const i = (i0 + d + NA) % NA, v = d ? s * (w === 2 && Math.abs(d) === 1 ? .8 : .38) : s; if (v > BRILLO[i]) { BRILLO[i] = v; TIRO0[i] = e0; TIRO1[i] = Math.max(e1, .02); } }
    }
    LAZO.fill(9); for (const p of LOOPS) { const c = (.5 + (p[0] + tt * .004) / TAU) * NA, w = 1.2 * p[1] / TAU * NA, h = 1 / (p[2] * (.75 + .35 * Math.sin(tt * .13 + p[3]))); for (let i = Math.ceil(c - w); i <= c + w; i++) { const j = (i % NA + NA) % NA; LAZO[j * 2] = (i - c) / NA * TAU / p[1]; LAZO[j * 2 + 1] = h; } }
  }
  /* Las celdas del Sol no se mueven: el ángulo, la distancia y el sitio en la esfera de sus seis puntos se
     calculan una vez. J: ángulo del rayo, -2 si el punto es de la superficie y -1 si queda fuera */
  function celdasSol(G, cx, cy, R, lim) {
    const k = [G.cols, G.rows, G.cw, cx, cy, R, lim].join(); if (G.sol && G.sol.k === k) return G.sol;
    const id = []; G.box(cx, cy, lim, lim, (x, y, i) => { const mx = (x + .5) * G.cw - cx, my = (y + .5) * G.ch - cy; if (mx * mx + my * my <= lim * lim) id.push(i); });
    const n = id.length, c = G.sol = { k, id: Int32Array.from(id), tipo: new Uint8Array(n), man: new Uint8Array(n), J: new Int16Array(n * 6), H: new Float32Array(n * 6), LA: new Float32Array(n * 6), MB: new Float32Array(n * 6), g: new Uint8Array(n), c: new Uint16Array(n), par: 0, listo: 0 };
    for (let q = 0; q < n; q++) {
      const x = id[q] % G.cols, y = id[q] / G.cols | 0; let den = 0, man = 0;
      for (let s = 0; s < 6; s++) {
        const k = q * 6 + s, dx = (x + SX[s]) * G.cw - cx, dy = (y + SY[s]) * G.ch - cy, r = Math.sqrt(dx * dx + dy * dy) / R;
        if (r < 1) { const u = dx / R, v = dy / R, mu = Math.sqrt(1 - r * r); c.J[k] = -2; c.H[k] = Math.atan2(u, mu) / TAU; c.LA[k] = Math.asin(v); c.MB[k] = .16 + .62 * mu ** .7; den++; SPOTS.forEach((p, i) => { if (Math.abs(c.LA[k] - p[0]) < p[2]) man |= 1 << i; }); }
        else { c.J[k] = r * R > lim ? -1 : Math.round((Math.atan2(dy, dx) / TAU + .5) * NA) % NA; c.H[k] = r - 1; }
      }
      c.tipo[q] = den === 6 ? 1 : den ? 0 : 2; c.man[q] = man;
    }
    return c;
  }
  let fq = 5, W1 = 0, W2 = 0, fase = 0;
  /* plasma: ruido estirado en horizontal y deformado por otro ruido, para que salgan manchas largas. W1 y W2, la
     deformación, valen para toda la celda; encima van los granos finos y las manchas oscuras (man) */
  function dobla(X, Y, tt) { W1 = ruido(X * .3 + tt * .05, Y * .4 - tt * .07); W2 = ruido(X * .3 + 40 - tt * .06, Y * .4 + 20 + tt * .04); }
  function plasma(lo, la, base, tt, man) {
    const X = lo * TAU * fq + 300, Y = la * fq + 60, g = ruido(X * .4 + W1 * 3.4 + tt * .1, Y * .8 + W2 * 2.8 - tt * .05), f = ruido(X * 1.5 + W2 * 2 - tt * .12, Y * 2.3 + W1 * 2 + tt * .16), h = ruido(X * 3.7 - W1 * 3 + tt * .21, Y * 5.2 + W2 * 3 - tt * .19);
    let l = base + (g - .5) * .95 + (f - .5) * .42 + (h - .5) * .2;
    if (man) for (let i = 0; i < 5; i++) if (man >> i & 1) { const p = SPOTS[i], b = la - p[0], a = (frac(lo - p[1] + .5) - .5) * TAU * Math.cos(la), d = Math.sqrt(a * a + b * b) / p[2]; if (d < 1) l *= d < .52 ? .2 : .58; }
    return l < .05 ? .05 : l > 1 ? 1 : l;
  }
  /* j = ángulo, h = altura sobre el borde en radios, e = lo mismo menos el hueco oscuro */
  function corona(j, h, e) {
    let l = e < .143 ? (1 - e * 7) * .55 : 0; const k = 1 - e * INV[j], b = BRILLO[j];
    if (k > 0) l += POT[k * 256 | 0] * HEBRA[j] * FLUJO[((e * 96 + fase | 0) & 255) * NA + j] / 210;
    if (b && e > TIRO0[j] && e < TIRO1[j]) { const q = b * (1 - .5 * e / TIRO1[j]); if (q > l) l = q; }
    if (h < .33 && LAZO[j * 2] < 9) { const da = LAZO[j * 2], q = h * LAZO[j * 2 + 1], z = Math.sqrt(da * da + q * q); if (z < 1.12) { const arco = Math.max(0, 1 - Math.abs(z - .9) / .17); l = Math.max(l * (z < .8 ? .6 : 1), arco * (.78 + .4 * HEBRA[j])); } }
    return l;
  }
  /* o.paso: en cuántos fotogramas se reparte el cálculo (2 o 4). Las letras que no tocan repiten la anterior */
  function sun(G, cx, cy, R, tt, o) {
    o = o || {}; if (!FLUJO) flujo(); const S = G.idx.sol, C = G.idx.cor, lim = R * (1 + or(o.corona, 1.15)), hueco = G.cw * 1.3 / R, dk = G.dark, cols = G.cols, cw = G.cw, ch = G.ch, c = celdasSol(G, cx, cy, R, lim), J = c.J, H = c.H, LA = c.LA, MB = c.MB, giro = tt * .006, lens = o.lens && o.lens.k > .01 ? o.lens : null, waves = o.waves && o.waves.length ? o.waves : null, l2 = lens ? (lens.r + ch) ** 2 : 0;
    fq = 5.2 * Math.max(1, R / 250); fase = 256 - tt * 11.2 % 256; rayos(tt, o.tiro, or(o.destellos, 90));
    /* si el puntero tira de los rayos o hay ondas se calculan todas */
    const paso = o.paso === 4 ? 4 : 2, todo = waves || o.keep || o.fade || (o.tiro && o.tiro.k > .03) || c.listo < paso; c.par = (c.par + 1) % paso; c.listo = o.keep || o.fade ? 0 : c.listo + 1;
    for (let n = 0; n < c.id.length; n++) {
      const i = c.id[n], y = i / cols | 0, x = i - y * cols; if (o.keep && !o.keep(x, y) || o.fade && hash(x, y) < o.fade) continue;
      const mx = (x + .5) * cw - cx, my = (y + .5) * ch - cy, dl = lens && (cx + mx - lens.x) ** 2 + (cy + my - lens.y) ** 2 < l2;
      if (!todo && !dl && (paso === 4 ? (x & 1) << 1 | x + y & 1 : x + y & 1) !== c.par) { if (c.g[n]) { G.g[i] = c.g[n]; G.c[i] = c.c[n]; } continue; }
      let cu = 0, co = 0, lum = 0, key = 0, on = 0; const q0 = n * 6;
      if (dl) for (let s = 0; s < 6; s++) {
        let dx = (x + SX[s]) * cw - cx, dy = (y + SY[s]) * ch - cy, l = 0; const p = cx + dx - lens.x, z = cy + dy - lens.y, d = Math.sqrt(p * p + z * z); if (d < lens.r) { const f = 1 - d / lens.r, k = f * f * lens.k; dx -= p * k * 1.4 - z * k; dy -= z * k * 1.4 + p * k; }
        const r = Math.sqrt(dx * dx + dy * dy) / R; if (r * R > lim) continue;
        if (r < 1) { const mu = Math.sqrt(1 - r * r), lo = Math.atan2(dx / R, mu) / TAU - giro, la = Math.asin(dy / R); if (!cu) dobla(lo * TAU * fq + 300, la * fq + 60, tt); l = plasma(lo, la, .16 + .62 * mu ** .7, tt, 31); lum += l; cu++; key |= q8(dk ? .3 + l * .74 : clamp(1.12 - l * .62, .3, 1)) << 3 * s; }
        else if (r - 1 > hueco) { l = corona(Math.round((giro2(dy, dx) + .5) * NA) % NA, r - 1, r - 1 - hueco); if (l > .045) { co++; lum += l; key |= q8(l * 1.15) << 3 * s; } }
      }
      else {
        if (c.tipo[n] < 2) {
          for (let s = 0; s < 6; s++) if (J[q0 + s] === -2) { dobla((H[q0 + s] - giro) * TAU * fq + 300, LA[q0 + s] * fq + 60, tt); break; }
          if (waves) for (const k of waves) { const e = Math.abs(Math.hypot(cx + mx - k.x, cy + my - k.y) - k.r); if (e < 24) on += (1 - e / 24) * .5 * k.k; }
        }
        for (let s = 0; s < 6; s++) {
          const q = q0 + s, j = J[q]; if (j === -1) continue;
          if (j < 0) { let l = plasma(H[q] - giro, LA[q], MB[q], tt, c.man[n]) + on; if (l > 1) l = 1; lum += l; cu++; key |= q8(dk ? .3 + l * .74 : clamp(1.12 - l * .62, .3, 1)) << 3 * s; }
          else { const h = H[q]; if (h <= hueco) continue; const l = corona(j, h, h - hueco); if (l > .045) { co++; lum += l; key |= q8(l * 1.15) << 3 * s; } }
        }
      }
      const g = key ? glifo(key) : 0; c.g[n] = g; if (!g) continue;
      G.g[i] = g; c.c[n] = G.c[i] = cu ? S + clamp(lum / (cu + co) * (NS - 1) + .5 | 0, 0, NS - 1) : C + clamp((lum / co) ** .8 * (NT - .1) | 0, 0, NT - 1);
    }
    /* chispas: cada una nace en el borde, se aleja y se apaga. No guardan estado: salen del reloj */
    const N = o.chispas || 0;
    for (let i = 0; i < N; i++) {
      const T0 = 2.6 + hash(i, 1) * 4.5, q = tt / T0 + hash(i, 2), z = Math.floor(q), f = q - z, a = (hash(i, z, 3) + (hash(i, z, 5) - .5) * .05 * f) * TAU, r = R * (1.05 + (1 - (1 - f) ** 1.7) * (.35 + 1.05 * hash(i, z, 8)));
      if (o.fade && hash(i, 7) < o.fade) continue; const b = (1 - f) * (.75 + .45 * Math.sin(tt * (5 + hash(i, 6) * 5) + i)); if (b < .1) continue;
      G.put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, b > .72 ? '*' : b > .42 ? '+' : b > .22 ? ':' : '.', C + clamp(Math.round((NT - 1) * (.4 + b * .77)), 0, NT - 1));
    }
  }

  /* Alrededor de un planeta las letras del Sol se van apagando, para que se vea entero. a y b son los
     semiejes de la zona apagada, giro su inclinación y ancho lo que tarda el Sol en recuperarse */
  function eclipse(G, cx, cy, a, b, giro, ancho, soloRayos) {
    const S = G.idx.sol, C = G.idx.cor, min = soloRayos ? C : S, max = C + NT - 1, m = Math.max(a, b) + ancho, co = Math.cos(giro), se = Math.sin(giro);
    G.box(cx, cy, m, m, (x, y, i) => {
      const c = G.c[i]; if (!G.g[i] || c < min || c > max) return;
      const px = (x + .5) * G.cw - cx, py = (y + .5) * G.ch - cy, u = px * co + py * se, v = py * co - px * se, r = Math.sqrt(u * u / (a * a) + v * v / (b * b)) || 1e-6, d = Math.sqrt(px * px + py * py) * (1 - 1 / r) / ancho;
      if (d >= 1) return; const f = d <= 0 ? 0 : d * d * (3 - 2 * d), t = peso[G.g[i]] * f; if (t < 3) { G.g[i] = 0; return; }
      const base = c >= C ? C : S; G.g[i] = flat[t | 0]; G.c[i] = base + Math.round((c - base) * (.25 + .75 * f));
    });
  }

  /* ---- Suelo de la Luna: el borde de una esfera enorme, con cráteres en relieve ---- */
  class Suelo {
    /* alto: cuánto cae el horizonte en los lados. aire: espacio libre sobre el horizonte */
    constructor(G, alto, aire) {
      this.G = G; const W = G.w, cx = W / 2, R = this.R = (cx * cx + alto * alto) / (2 * alto), cy = this.cy = aire + R; this.cx = cx; this.aire = aire;
      const P = this.P = TAU / 3, la1 = Math.asin(Math.min(.98, cx / R)) + .03, paso = this.paso = Math.max(2.2, Math.sqrt(P * R * 2 * la1 * R / 620000)), w = this.w = Math.round(P * R / paso), h = this.h = Math.round(2 * la1 * R / paso); this.la1 = la1;
      const H = this.H = new Float32Array(w * h); this.gx = new Int8Array(w * h); this.gy = new Int8Array(w * h); this.al = new Uint8Array(w * h);
      const e = 1 / 240, px = Math.max(4, Math.round(P * R * e)), k = w / px;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = noise(i / k, j / k + 9, px), b = noise(i / k * 4, j / k * 4 + 40, px * 4 > 256 ? 256 : px * 4), q = j * w + i; H[q] = a * 26 + b * 5; this.al[q] = 255 * (.76 - (a > .6 ? .26 : a > .55 ? .13 : 0) + (b - .5) * .16); }
      const esc = Math.min(1.25, Math.max(.62, W / 1440)), area = P * R * 2 * la1 * R / (1440 * 1440) / (esc * esc); let s = 3; const az = () => hash(++s, 77, 5);
      [[6, 78, 74], [26, 36, 34], [52, 17, 16], [80, 8, 8]].forEach(c => { for (let i = 0; i < c[0] * area; i++) this.crater(az() * w, az() * h, (c[1] + az() * c[2]) * esc / paso, 1); });
      this.pendiente(0, 0, w, h); this.geometria();
    }
    crater(x, y, r, f) {
      const w = this.w, h = this.h, H = this.H, m = r * 1.5, hondo = f * r * this.paso * .5;
      for (let j = Math.max(0, Math.floor(y - m)); j <= Math.min(h - 1, y + m); j++) for (let i = Math.floor(x - m); i <= x + m; i++) {
        const d = Math.hypot(i - x, j - y) / r; if (d > 1.5) continue; const q = j * w + ((i % w) + w) % w;
        let v = d < 1 ? (d * d * d - 1) * hondo * .9 : 0; v += Math.exp(-(((d - 1) / .16) ** 2)) * hondo * .5; if (r * this.paso > 40 && d < .3) v += (1 - d / .3) * hondo * .4;
        H[q] += v; if (d < .9) this.al[q] *= .93; else if (d < 1.2) this.al[q] = Math.min(255, this.al[q] * 1.1);
      }
    }
    /* Inclinación del terreno en cada punto: es lo que recoge la luz */
    pendiente(x0, y0, x1, y1) {
      const w = this.w, h = this.h, H = this.H, k = 64 / (2 * this.paso);
      for (let j = Math.max(1, y0 | 0); j < Math.min(h - 1, y1); j++) for (let i = x0 | 0; i < x1; i++) { const a = ((i % w) + w) % w, q = j * w + a, r = j * w + (a + 1) % w, l = j * w + (a + w - 1) % w; this.gx[q] = clamp((H[r] - H[l]) * k, -127, 127); this.gy[q] = clamp((H[q + w] - H[q - w]) * k, -127, 127); }
    }
    /* Lo que no cambia de cada muestra se calcula una vez: posición en el mapa y ejes de la superficie */
    geometria() {
      const G = this.G, n = G.g.length, R = this.R; this.tipo = new Uint8Array(n); this.fi = new Float32Array(n * 6); this.br = new Float32Array(n * 6); this.jj = new Int32Array(n * 6); this.N = new Float32Array(n * 18);
      for (let i = 0; i < n; i++) {
        let d = 0; const x = i % G.cols, y = i / G.cols | 0;
        for (let s = 0; s < 6; s++) {
          const u = ((x + SX[s]) * G.cw - this.cx) / R, v = ((y + SY[s]) * G.ch - this.cy) / R, r2 = u * u + v * v, q = i * 6 + s; if (r2 >= 1 || v > 0) { this.jj[q] = -1; continue; }
          d++; const z = Math.sqrt(1 - r2); this.fi[q] = Math.atan2(v, z) / this.P; this.jj[q] = clamp(((Math.asin(u) + this.la1) * R / this.paso) | 0, 0, this.h - 1) * this.w; const k = q * 3; this.N[k] = u; this.N[k + 1] = v; this.N[k + 2] = z; this.br[q] = (1 - z) ** 2;
        }
        this.tipo[i] = d;
      }
    }
    luz(L) { // cuánto mira a la luz cada muestra y cada eje
      const n = this.jj.length, N = this.N; this.nl = this.nl || new Float32Array(n); this.tx = this.tx || new Float32Array(n); this.ty = this.ty || new Float32Array(n);
      for (let q = 0; q < n; q++) { if (this.jj[q] < 0) continue; const k = q * 3, x = N[k], y = N[k + 1], z = N[k + 2], c = Math.sqrt(1 - x * x) || 1e-3; this.nl[q] = x * L[0] + y * L[1] + z * L[2]; this.ty[q] = c * L[0] - x / c * (y * L[1] + z * L[2]); this.tx[q] = (z * L[1] - y * L[2]) / c; }
    }
    draw(giro, hueco) {
      const G = this.G, I = G.idx.m_polvo, w = this.w, dk = G.dark;
      for (let i = 0; i < this.tipo.length; i++) {
        const d = this.tipo[i]; if (!d) continue; let sum = 0; const b = i * 6;
        for (let s = 0; s < 6; s++) {
          const q = b + s, j = this.jj[q]; if (j < 0) { V[s] = 0; continue; }
          const f = this.fi[q] - giro, k = j + ((f - Math.floor(f)) * w | 0), gx = this.gx[k] / 64, gy = this.gy[k] / 64;
          /* la luz general cae hacia el lado en sombra; el relieve se suma aparte para que los cráteres se lean en toda la superficie */
          const z = this.nl[q], b0 = z <= -.25 ? 0 : z >= .85 ? 1 : (z + .25) / 1.1; let l = (.05 + .5 * b0 * b0 - (gx * this.tx[q] + gy * this.ty[q]) / Math.sqrt(1 + gx * gx + gy * gy) * (.22 + .85 * b0)) * this.al[k] / 165 + this.br[q] * (.05 + .3 * b0); if (l < .012) l = .012; if (l > 1) l = 1;
          V[s] = dk ? Math.min(1, l ** .75 * 1.15) : clamp(1.04 - l * .95, .1, 1); sum += l;
        }
        if (hueco) sum *= hueco(i); G.g[i] = pick(V); G.c[i] = I + clamp(Math.round((sum / d) ** .85 * (NT - 1)), 0, NT - 1);
      }
    }
    /* Un meteorito deja su cráter donde caiga */
    impacto(px, py, giro, r) {
      const u = (px - this.cx) / this.R, v = (py - this.cy) / this.R, r2 = u * u + v * v; if (r2 >= 1) return false;
      const f = Math.atan2(v, Math.sqrt(1 - r2)) / this.P - giro, x = (f - Math.floor(f)) * this.w, y = (Math.asin(u) + this.la1) * this.R / this.paso, q = r / this.paso;
      this.crater(x, y, q, 1.15); this.pendiente(x - q * 1.7, y - q * 1.7, x + q * 1.7, y + q * 1.7); return true;
    }
  }

  /* ---- Un astro que se transforma en otro letra a letra (habilidades, menú y apuntes) ---- */
  const MIX = '~ox+=*%$#@', CAJA = { sol: [1.6, 1.6], anillos: [2.25, 1.3], marca: [1.95, 1.06], senal: [1.28, 1.4, -.23, .35], escudo: [1.24, 1.42, 0, -.13], maquina: [1.36, 1.36], red: [1.47, 1.47], datos: [1.1, 1.14], base: [1.1, 1.14], oceano: [1.18, 1.18], gigante: [1.18, 1.18] }; // cuánto ocupa cada uno, en radios, y cuánto se descentra
  /* n: cuántas letras de ancho como mucho */
  function visor(canvas, name, n, o) {
    o = o || {}; const G = new Grid(canvas, 5, o.cuerpos || [name]), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, paso = 1000 / (o.fps || 25); let prev = name, cur = name, mix = 1, vis = false, last = 0, serie = null, pos = 0, meta = 0, giro = 0, vuelta = 0;
    function draw(now) {
      if (!G.pal || !G.w) return; const w = G.w / 2, h = G.h / 2, tt = calm ? 2 : now / 1000, m = mix * 1.3 - .15, n = (x, y) => noise(x * .16, y * .32 + 70); G.clear();
      const one = (b, keep) => { const c = CAJA[b] || [1.04, 1.04], R = Math.min(w / c[0], h / c[1]) * .97, x = w + (c[2] || 0) * R, y = h + (c[3] || 0) * R, q = { rot: spin(b, tt) + (serie ? (giro - serie.indexOf(b) - .45) * .34 : 0), keep, gap: 0, tt }; if (b === 'sol') return sun(G, x, y, R, tt, { corona: .62, keep, chispas: keep ? 0 : 30 }); if (!keep) moons(G, x, y, R, b, tt, false); planet(G, x, y, R, b, q); if (!keep) moons(G, x, y, R, b, tt, true); };
      if (mix < 1) { one(prev, (x, y) => n(x, y) >= m); one(cur, (x, y) => n(x, y) < m); for (let i = 0; i < G.g.length; i++) if (G.g[i] && Math.abs(n(i % G.cols, i / G.cols | 0) - m) < .05) G.g[i] = code(MIX[hash(i, now >> 5) * 10 | 0]); } else one(cur);
      G.flush();
    }
    /* pos 2.4 es estar pasando del tercer astro al cuarto. Va hacia la meta con suavidad, para que la rueda del ratón no dé saltos */
    const sigue = dt => { const k = calm ? 1 : 1 - Math.exp(-dt / 110); pos += (meta - pos) * k; giro += (vuelta - giro) * k; if (Math.abs(meta - pos) < .004) pos = meta; const i = Math.floor(pos), f = pos - i; prev = serie[i]; cur = f ? serie[i + 1] : prev; mix = f || 1; };
    if (window.IntersectionObserver) new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; }).observe(canvas); else vis = true;
    const loop = now => { if (vis && !calm && !document.hidden && now - last > paso) { if (serie) sigue(Math.min(200, now - last)); else mix = Math.min(1, mix + Math.min(.05, (now - last) / 750)); last = now; draw(now); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    return { G, hacia(p, v, astros) { const igual = serie && p === meta; serie = astros; meta = p; vuelta = calm ? p + .45 : v; if (calm && !igual) { sigue(0); draw(0); } }, set(b) { if (b === cur) return; prev = cur; cur = b; mix = calm ? 1 : 0; if (calm) draw(0); }, fit() { const b = canvas.parentElement; if (!b.clientWidth) return; G.resize(b.clientWidth, b.clientHeight, letra(b.clientWidth, n, o.min)); draw(last || performance.now()); }, colors(p) { G.colors(p); draw(last || performance.now()); } };
  }

  /* ---- Botón con cuerpo de planeta: una cápsula de letras que gira iluminada desde donde se le diga ----
     s: { L luz, tt giro, k de 0 a 1 cuánto se enciende, libre [x0, x1, y0, y1] sitio del texto, golpe [x, radio, fuerza] } */
  function capsula(G, name, s) {
    const b = BODIES[name], m = mapa(b), w = G.w, h = G.h, r = h / 2, L = s.L, I = b.mats.map(q => G.idx['m_' + q]), t = s.libre, suave = G.cw * 5; G.clear();
    for (let i = 0; i < G.g.length; i++) {
      const x = i % G.cols, y = i / G.cols | 0; let n = 0, sum = 0; cnt.fill(0);
      for (let q = 0; q < 6; q++) {
        const px = (x + SX[q]) * G.cw, py = (y + SY[q]) * G.ch, ex = px - clamp(px, r, w - r), u = ex / r, v = (py - r) / r, r2 = u * u + v * v; V[q] = 0; if (r2 >= .97) continue;
        const z = Math.sqrt(1 - r2), nl = u * L[0] + v * L[1] + z * L[2], lo = (px / r + Math.asin(u) * .6) / TAU * .62 + s.tt * .02, j = clamp((.5 + Math.asin(v) / Math.PI * .62) * m.h | 0, 0, m.h - 1), k = j * m.w + (frac(lo) * m.w | 0);
        let al = m.a[k] / 255, M = m.m[k]; if (m.n) { const c = m.n[j * m.w + (frac(lo + s.tt * .004) * m.w | 0)] / 255; if (c > b.corte) { M = b.mats.length - 1; al = Math.min(1, .7 + (c - b.corte) * 2.4); } }
        let l = al * (.14 + .1 * s.k + .86 * Math.max(0, nl)) + (1 - z) ** 2 * (.22 + .5 * s.k) * clamp(.4 + nl, 0, 1);
        if (s.golpe) { const e = Math.abs(Math.hypot(px - s.golpe[0], py - r) - s.golpe[1]); if (e < 16) l += (1 - e / 16) * s.golpe[2]; }
        if (t) { const dx = Math.max(t[0] - px, px - t[1], 0), dy = Math.max(t[2] - py, py - t[3], 0), d = Math.sqrt(dx * dx + dy * dy * 3) / suave; if (d < 1) l *= d * d; }
        if (l <= .02) continue; if (l > 1) l = 1; V[q] = Math.min(1, l ** .72 * 1.12); cnt[M] += .02 + l; sum += l; n++;
      }
      if (!n) continue; let k = 0; for (let q = 1; q < 6; q++) if (cnt[q] > cnt[k]) k = q;
      G.g[i] = pick(V); G.c[i] = I[k] + clamp(Math.round((sum / n) ** .7 * (NT - 1)), 0, NT - 1);
    }
    G.flush();
  }

  const lista = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 12px "B612 Mono"'), document.fonts.load('500 12px "SUSE"')]).catch(() => { }), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  const ready = lista.then(() => { measure(); });
  return { Grid, NT, NS, sun, eclipse, planet, moons, capsula, Suelo, visor, spin, project, palette, isDark, noise, hash, ready, clamp, letra, q8, glifo, giro2, BODIES };
})();
