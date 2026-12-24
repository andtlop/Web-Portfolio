/* La página 404: dos cuatros en relieve hechos de letras y, de cero, el planeta con anillos. La luz sigue al puntero */
(() => {
  'use strict';
  const { clamp, noise, hash, q8, glifo, NT } = ASCII, SX = [.25, .75, .25, .75, .25, .75], SY = [1 / 6, 1 / 6, .5, .5, 5 / 6, 5 / 6];
  const caja = document.getElementById('cuatro'), G = new ASCII.Grid(caja.querySelector('canvas'), 5, ['marca'], true), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches;
  let alto = 1, cx = 0, cy = 0, R = 1, celdas = [], estrellas = [], raton = null, luz = null, coste = 0, ultimo = 0, nace = 0;

  /* Los cuatros se escriben con la letra del nombre y se difuminan: la pendiente que queda en los bordes hace el relieve */
  function relieve() {
    const w = G.cols * 2, h = G.rows * 3, ex = 2 / G.cw, ey = 3 / G.ch, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(ex, 0, 0, ey, 0, 0); x.font = "600 100px Anybody,'Arial Black',sans-serif"; const m = x.measureText('4'), sube = m.actualBoundingBoxAscent || 72, px = 100 * alto / sube, ancho = m.width * px / 100;
    const hueco = Math.min(R * 2.1, G.w / 2 - ancho) + ancho / 2; x.font = x.font.replace('100px', px + 'px'); x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = alto * .035;
    [-1, 1].forEach(s => { x.fillText('4', cx + s * hueco, cy + alto / 2); x.strokeText('4', cx + s * hueco, cy + alto / 2); });
    const d = x.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    let b = a, o = new Float32Array(w * h); const borra = (paso, lado, r) => { const n = 2 * r + 1; for (let i = 0; i < b.length; i++) { const p = lado === 1 ? i % w : i / w | 0, max = lado === 1 ? w : h; let s = 0; for (let k = -r; k <= r; k++) { const q = p + k; if (q >= 0 && q < max) s += b[i + k * paso]; } o[i] = s / n; } b = o; o = new Float32Array(w * h); };
    const rx = Math.max(1, Math.round(alto * .035 * ex)), ry = Math.max(1, Math.round(alto * .035 * ey)); for (let k = 0; k < 2; k++) { borra(1, 1, rx); borra(w, 0, ry); }
    celdas = []; const k = alto * .1;
    for (let y = 1; y < G.rows - 1; y++) for (let X = 1; X < G.cols - 1; X++) {
      const s = []; for (let q = 0; q < 6; q++) { const i = (y * 3 + (q >> 1)) * w + X * 2 + (q & 1); if (a[i] < .5) { s.push(null); continue; } const nx = -(b[i + 1] - b[i - 1]) / 2 * ex * k, ny = -(b[i + w] - b[i - w]) / 2 * ey * k, l = Math.sqrt(nx * nx + ny * ny + 1), u = (X + SX[q]) * G.cw / alto, v = (y + SY[q]) * G.ch / alto; s.push([nx / l, ny / l, 1 / l, .62 + .5 * noise(u * 4, v * 4 + 9) + .26 * (noise(u * 13, v * 13) - .5)]); }
      if (s.some(Boolean)) celdas.push({ i: y * G.cols + X, x: (X + .5) * G.cw, y: (y + .5) * G.ch, s, h: hash(X, y, 3) });
    }
  }
  function coloca() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w) return; G.resize(w, h, ASCII.letra(w, tactil ? 200 : 320)); cx = w / 2; cy = h / 2; alto = Math.min(h * .82, w * .262); R = alto * .41; relieve();
    estrellas = Array.from({ length: Math.round(w * h / 5200) }, (_, i) => ({ x: hash(i, 1) * w, y: hash(i, 2) * h, m: hash(i, 3), f: hash(i, 4) * 6.28 })); pinta(performance.now());
  }
  const hacia = (x, y) => { const a = luz.x - x, b = luz.y - y, c = alto * 1.1, n = Math.sqrt(a * a + b * b + c * c); return [a / n, b / n, c / n]; };
  function pinta(now) {
    if (!G.pal || !G.w) return; const t = calm ? 20 : now / 1000, dk = G.dark, U = G.idx.ui, M = G.idx.m_anillo, f = calm ? 1 : (now - nace) / 900, dt = Math.min(.1, (now - ultimo) / 1000); ultimo = now;
    const quiere = raton || { x: cx + Math.cos(t * .3 - 2.4) * G.w * .5, y: cy - alto * (.35 + .3 * Math.sin(t * .21)) }; if (!luz || calm) luz = { x: quiere.x, y: quiere.y }; else { const k = 1 - Math.exp(-dt * 5); luz.x += (quiere.x - luz.x) * k; luz.y += (quiere.y - luz.y) * k; }
    G.clear(); estrellas.forEach(s => { const b = calm ? .6 : .6 + .4 * Math.sin(t * .8 + s.f); G.put(s.x, s.y, s.m > .94 ? '+' : s.m > .8 ? '*' : '.', U + (s.m > .8 && b > .7 ? 2 : b > .5 ? 1 : 0)); });
    for (let n = 0; n < celdas.length; n++) {
      const c = celdas[n]; if (f < 1 && c.h > f) continue; const L = hacia(c.x, c.y); let key = 0, sum = 0, van = 0;
      for (let q = 0; q < 6; q++) { const p = c.s[q]; if (!p) continue; let l = Math.min(1, p[3] * (.13 + .95 * Math.max(0, p[0] * L[0] + p[1] * L[1] + p[2] * L[2]))); van++; sum += l; key |= q8(dk ? Math.min(1, l ** .8 * 1.1) : 1 - l * .72) << 3 * q; }
      const cerca = raton && !tactil ? 1 - Math.hypot(c.x - raton.x, c.y - raton.y) / 64 : 0, l = sum / van; G.g[c.i] = cerca > 0 && hash(c.i, now >> 6) < cerca * .55 ? 1 + (hash(c.i, now >> 6, 5) * 94 | 0) : glifo(key) || 0; G.c[c.i] = M + clamp(Math.round((dk ? .06 + .94 * l ** .8 : .16 + .8 * l) * (NT - 1)), 0, NT - 1);
    }
    ASCII.planet(G, cx, cy, R, 'marca', { L: hacia(cx, cy), rot: ASCII.spin('marca', t), tt: t, amb: .06, gap: G.cw * 1.3, fade: f < 1 ? 1 - f : 0 }); G.flush();
  }
  function bucle(now) { if (!document.hidden && now - ultimo > Math.max(28, coste * 3)) { const a = performance.now(); pinta(now); coste += (performance.now() - a - coste) * .1; } requestAnimationFrame(bucle); }
  addEventListener('pointermove', e => { const r = caja.getBoundingClientRect(); raton = { x: e.clientX - r.left, y: e.clientY - r.top }; if (calm) pinta(0); }); document.documentElement.addEventListener('pointerleave', () => { raton = null; });
  let espera = 0; addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(coloca, 120); });
  Promise.all([ASCII.ready, document.fonts && document.fonts.load ? Promise.race([document.fonts.load('600 20px Anybody', '4'), new Promise(r => setTimeout(r, 1500))]).catch(() => { }) : 0]).then(() => { nace = performance.now(); G.colors(ASCII.palette()); coloca(); if (!calm) requestAnimationFrame(bucle); });

  /* Sale en español, salvo para quien venía viendo la portada en inglés */
  let EN = false; try { EN = localStorage.getItem('idioma') === 'en'; } catch (e) { } const tx = (es, en) => EN ? en : es, texto = document.getElementById('adonde');
  if (EN) {
    const [inicio, apuntes] = Array.from(document.querySelectorAll('.btn')); document.documentElement.lang = 'en'; document.title = 'This page does not exist'; document.querySelector('h1').textContent = 'This page does not exist. Check what you typed.';
    texto.textContent = 'Where were you trying to get in?'; inicio.textContent = 'Go home'; inicio.href = 'en.html'; apuntes.textContent = 'See the notes';
  }

  /* Quien va probando puertas se lleva una respuesta. Solo cambia el texto: aquí no hay nada detrás */
  const RUTAS = [
    [/wp-(admin|login|content|includes)|xmlrpc|wordpress/i, 'Aquí no hay WordPress. Ni lo ha habido.', 'There is no WordPress here. There never was.'],
    [/\.env|config\.(php|ya?ml|json|bak)|credentials/i, 'El archivo de las claves no se sube nunca. Eso se aprende el primer día.', 'You never upload the file with the keys. That is day one.'],
    [/\.git|\.svn/i, 'El repositorio tampoco está aquí. Buen intento.', 'The repository is not here either. Nice try.'],
    [/phpmyadmin|adminer|\bpma\b|\.sql|dump|backup/i, 'No hay base de datos que descargar. Esto es una web estática.', 'There is no database to download. This is a static site.'],
    [/etc\/(passwd|shadow)|\.\.(\/|%2f)|%2e%2e|proc\/self/i, 'No hay ningún /etc/passwd que leer. Pero se agradece el intento.', 'There is no /etc/passwd to read. Thanks for trying, though.'],
    [/<|%3c|union.+select|'|%27|\bor\b.*=/i, 'Eso aquí no se ejecuta: solo se escribe.', 'That does not run here: it only gets printed.'],
    [/\.(php|aspx?|jsp|cgi)$/i, 'Aquí no hay nada que se ejecute en el servidor.', 'Nothing runs on the server here.'],
    [/administrator|administrador|login|cpanel|dashboard|panel|root/i, 'Frío, frío. Lee lo que leen los robots.', 'Cold, very cold. Read what robots read.'],
    [/vaca|cow|muu/i, 'La vaca no está. Se la ha llevado un ovni.', 'The cow is not here. A UFO took her.'],
    [/ovni|ufo|alien|extraterrestre|marcian|area-?51|roswell/i, 'Aquí no ha aterrizado nada. Circula.', 'Nothing has landed here. Move along.', 1]
  ];
  const ruta = location.protocol === 'file:' ? '' : location.pathname + location.search; if (!ruta || /^\/404(\.html)?$/.test(ruta)) return;
  let legible = ruta; try { legible = decodeURIComponent(ruta); } catch (e) { } if (legible.length > 60) legible = legible.slice(0, 57) + '...';
  const da = RUTAS.filter(r => r[0].test(legible) || r[0].test(ruta))[0], pre = document.createElement('code'); pre.textContent = legible; if (da) texto.textContent = tx(da[1], da[2]);
  if (da && da[3]) { const s = document.createElement('script'); s.src = 'assets/ovni.js'; s.onload = () => OVNI.asoma(document.body, { calm, en: EN, fijo: true, texto: tx('Yo no estoy aquí', 'I am not here') }); document.head.appendChild(s); }
  const p = document.createElement('p'); p.append(tx('Has pedido ', 'You asked for '), pre); texto.after(p);
})();
