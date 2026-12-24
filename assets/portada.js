/* Portada: sistema solar interactivo, galaxia de proyectos, esquemas que se mueven y pie con la Tierra y la Luna.
   Los textos están en index.html y el dibujo en ascii.js: aquí solo se les da vida. */
'use strict';
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const clamp = ASCII.clamp, hash = ASCII.hash, TAU = Math.PI * 2, EN = document.documentElement.lang === 'en', tx = (es, en) => EN ? en : es; // en.html usa este mismo archivo
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
const hero = $('#portada'), world = $('#mundo'), panel = $('#panel'), pista = $('#pista'), pausa = $('#pausa'), halo = $('#halo');

/* ====== SISTEMA SOLAR ====== */
/* Los planetas salen de la lista de habilidades, más el de contacto */
const HAB = $$('#lista-habilidades li');
const datos = HAB.map(li => ({ planeta: li.getAttribute('data-planeta'), n: li.getAttribute('data-nombre'), t: li.querySelector('h3').textContent, p: li.querySelector('p').textContent, tec: li.querySelector('.tec').textContent, id: li.id, ap: li.getAttribute('data-apuntes') }));
datos.push({ planeta: 'senal', n: tx('Contacto', 'Contact'), t: tx('Contacto', 'Contact'), p: $('#contacto p').textContent, a: '#contacto', links: $$('#contacto dd a').map(a => [a.textContent, a.href]) });
const D_SOL = { t: tx('Sobre mí', 'About me'), p: $('#sobre-mi .grande').textContent, a: '#sobre-mi' };
const ORDEN = ['oceano', 'red', 'maquina', 'anillos', 'gigante', 'escudo', 'datos', 'senal'], TAM = { oceano: 62, red: 50, gigante: 76, escudo: 47, anillos: 49, maquina: 50, datos: 54, senal: 50 }, ANCHO = { anillos: 2.2, red: 1.4, escudo: 1.24, maquina: 1.34, senal: 1.5 }, PIE = { red: 1.34, escudo: 1.42, maquina: 1.32, datos: 1.08 }; // hasta dónde baja cada silueta
const G = new ASCII.Grid($('#cielo'), 5, datos.map(d => d.planeta), true);
const button = (d, cls) => { const b = document.createElement('button'); b.className = 'sp ' + cls; b.type = 'button'; b.setAttribute('aria-label', d.t); world.appendChild(b); return b; };
const sun = button(D_SOL, 'sol');
const P = datos.map((d, i) => {
  const el = button(d, 'pl'), lb = document.createElement('span'); lb.className = 'et'; lb.textContent = d.n; el.appendChild(lb);
  return { d, b: d.planeta, el, lb, i, t: 0, v: 0, w: 0, x: 0, y: 0, R: 30, r: 30, path: [] };
});
/* Los de dentro giran más deprisa. Las posiciones de salida están elegidas para que no se tapen. En un
   móvil no hay sitio para adelantarse: van en fila, a la misma velocidad, y cada uno guarda su turno */
const SALIDA = [6.12, 1.84, 1.25, 5.19, .06, 3.04, 2.25, 5.44], TURNO = [4.75, .84, 6.28, 1.55, 3.13, 2.26, 5.51, 3.94]; let fila = false, fase = 0;
P.slice().sort((a, b) => ORDEN.indexOf(a.b) - ORDEN.indexOf(b.b)).forEach((p, k) => { p.k = k; p.t = SALIDA[k % 8]; p.v = .17 / (1 + k * .3); p.o = 0; });
/* Ángulo que toca según el camino recorrido, para que en fila la separación sea siempre igual */
function camino(p) { const N = 360, L = [0]; for (let i = 1; i <= N; i++) { const t = (i - .5) / N * TAU; L.push(L[i - 1] + Math.hypot(p.rx * Math.sin(t), p.ry * Math.cos(t))); } let i = 0; p.T = Float32Array.from({ length: N + 1 }, (_, j) => { const v = j / N * L[N]; while (i < N - 1 && L[i + 1] < v) i++; return (i + (v - L[i]) / (L[i + 1] - L[i])) / N * TAU; }); }
const turno = p => { const q = (fase + TURNO[p.k % 8]) % TAU / TAU * 360, i = Math.min(359, q | 0); return p.T[i] + (p.T[i + 1] - p.T[i]) * (q - i); };
let W, H, cx, cy, ct = 1, st = 0, sunR = 100, K = 1, gordo = 1, stars = [], holes = [], zona = null, heat, ajuste, tumbado = false, izq = 0;
const place = (p, t) => { const a = p.rx * Math.cos(t), b = p.ry * Math.sin(t); return [cx + a * ct - b * st, cy + a * st + b * ct]; };
/* k encoge el Sol y a cierra las órbitas. Se prueba de menos a más hasta que ningún planeta pise los textos */
function compose(k, a, alto, top, avH) {
  const z = 1 - k * .04, n = Math.max(1, P.length - 1); let tilt = 14 * Math.PI / 180, rx0, rx1, ry0, ry1;
  cx = W / 2; cy = alto ? top + avH / 2 - 6 : top + (H - top) * .39;
  const lado = (W - izq) / 2; if (tumbado) { cx = izq + lado; cy = H * .54; } // móvil tumbado: a la derecha del texto
  sunR = z * (alto ? Math.min(W * .25, avH * .235) : tumbado ? Math.min(lado * .38, (H - top) * .28) : Math.min(W * .146, (H - top) * .252));
  const u = sunR / (alto ? 156 : tumbado ? 165 : 190); P.forEach(p => { p.R = (TAM[p.b] || 34) * u * (alto && p.b === 'anillos' ? .82 : 1); });
  if (alto) { // en vertical se busca la inclinación que deja las órbitas más abiertas
    const m = 62 * u; rx1 = 0;
    for (let g = 10; g <= 60; g += 2) { const c = Math.cos(g * Math.PI / 180), e = Math.sin(g * Math.PI / 180), q = Math.min((W / 2 - m - 4) / Math.hypot(c, .72 * e), (avH / 2 - m - 30) / Math.hypot(e, .72 * c)); if (q > rx1) { rx1 = q; tilt = g * Math.PI / 180; } }
    rx1 = Math.min(rx1, sunR * 2.7); ry1 = rx1 * .72; rx0 = Math.min(sunR * 1.36, rx1 * .74); ry0 = Math.min(ry1 * .82, sunR);
  } else if (tumbado) {
    rx1 = Math.min((lado - Math.max(80 * u, 48)) / Math.cos(tilt), sunR * 3); rx0 = Math.min(sunR * 1.5, rx1 * .8); ry1 = rx1 * (.5 - a * .02); ry0 = Math.min(ry1 * .8, sunR * .94);
  } else {
    rx1 = Math.min((lado - 80 * u) / Math.cos(tilt), sunR * 3.5); rx0 = sunR * 1.55; ry1 = rx1 * (.44 - a * .02); ry0 = Math.min(ry1 * .7, sunR * .94);
  }
  ct = Math.cos(tilt); st = Math.sin(tilt); P.forEach(p => { const f = p.k / n; p.rx = rx0 + (rx1 - rx0) * f; p.ry = ry0 + (ry1 - ry0) * f; });
}
const talla = (p, sin) => p.R * (.94 + .18 * sin); // más grande cuanto más cerca
const bajo = (p, r) => r * (PIE[p.b] || 1) + 5; // a qué distancia del centro va el nombre
const pisa = p => { for (let t = 0; t < TAU; t += .08) { const q = place(p, t), r = talla(p, Math.sin(t)), ex = Math.max(r * (ANCHO[p.b] || 1.04), p.lb.offsetWidth / 2 + 6); if (holes.some(h => q[0] + ex > h[0] && q[0] - ex < h[2] && q[1] + bajo(p, r) + 17 > h[1] && q[1] - r * 1.05 < h[3])) return true; } return false; };
function cabe(alto, top, avH) { for (let k = 0; k < 14; k++) for (let a = 0; a < (alto ? 1 : 10); a++) { compose(k, a, alto, top, avH); ajuste = [k, a]; if (!P.some(pisa)) return; } }
/* Letras de lado a lado: cuantas más, más detalle. Con el ratón son siempre las mismas, sea cual sea el zoom (ver ASCII.letra) */
const letra = () => ASCII.letra(W, !tactil ? 480 : Math.min(W, H) > 600 ? 230 : W > H ? 280 : 146) * gordo;
function layout() {
  repinta = true;
  W = world.clientWidth; H = world.clientHeight;
  const alto = W < H * .95, pie = alto ? H - $('.bajo').offsetTop : 0, top = 64, avH = H - top - pie, hr = hero.getBoundingClientRect();
  G.resize(W, H, letra()); sombra.width = Math.ceil(W * SD); sombra.height = Math.ceil(H * SD); heat = new Float32Array(G.cols * G.rows); K = Math.min(W, H * 1.6) / 800;
  holes = []; $$('.marca, .barra nav a, .orbe, .intro > *, .acciones, .juego').filter(e => e.offsetWidth).forEach(e => { // un hueco por cada renglón de texto
    const g = document.createRange(), fijo = !!e.closest('.barra, .orbe'), y = fijo ? 0 : hr.top; g.selectNodeContents(e); let L = e.closest('.intro') ? Array.from(g.getClientRects()) : [g.getBoundingClientRect()];
    L.forEach(r => { if (r.width > 1) holes.push([r.left - 12, r.top - y - 8, r.right + 12, r.bottom - y + 8, fijo]); });
  });
  tumbado = matchMedia('(max-height:500px) and (min-aspect-ratio:3/2)').matches; izq = tumbado ? $('.bajo').getBoundingClientRect().right + 8 : 0;
  cabe(alto, top, avH); fila = alto || tumbado; if (fila) P.forEach(camino);
  P.forEach(p => { const paso = G.cw * 1.9, N = 720; p.path = []; let acc = paso, q = place(p, 0); for (let k = 1; k <= N; k++) { const t = k / N * TAU, z = place(p, t); acc += Math.hypot(z[0] - q[0], z[1] - q[1]); q = z; if (acc >= paso) { acc -= paso; p.path.push([z[0], z[1], t]); } } });
  stars = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6.28, sp: .3 + Math.random() * .8, m: Math.random() }));
  fitBtn(); sun.style.width = sun.style.height = sunR * 2 + 'px'; sun.style.transform = `translate(${cx - sunR}px,${cy - sunR}px)`;
}

/* Cámara: al acercarse, el planeta se redibuja con más letras en vez de ampliarse */
const cam = { q: 0, to: 0, o: null, s: 1, fx: 0, fy: 0 };
let view = { s: 1, tx: 0, ty: 0 };
function moveCam(dt) {
  cam.q = calm ? cam.to : clamp(cam.q + Math.sign(cam.to - cam.q) * dt / .95, 0, 1);
  if (!cam.o || cam.q === 0) { if (!cam.to) cam.o = null; view = { s: 1, tx: 0, ty: 0 }; return 0; }
  const e = cam.q < .5 ? 4 * cam.q ** 3 : 1 - (-2 * cam.q + 2) ** 3 / 2, s = Math.exp(Math.log(cam.s) * e);
  view = { s, tx: cam.o.x + (cam.fx - cam.o.x) * e - s * cam.o.x, ty: cam.o.y + (cam.fy - cam.o.y) * e - s * cam.o.y };
  return e;
}
const X = x => x * view.s + view.tx, Y = y => y * view.s + view.ty;

/* El puntero aparta y revuelve las letras, y los rayos del Sol van hacia él */
const lens = { x: 0, y: 0, k: 0, r: 90 }, tiro = { a: 0, k: 0, to: 0 };
let movido = 0; // cuándo se movió el puntero por última vez
hero.addEventListener('pointermove', e => {
  movido = performance.now(); if (calm || !heat) return;
  const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(x - cx, y - cy);
  lens.k = Math.min(1, lens.k + Math.hypot(x - lens.x, y - lens.y) / 130); lens.x = x; lens.y = y; lens.r = Math.max(60, sunR * .5);
  tiro.a = Math.atan2(y - cy, x - cx) / TAU + .5; tiro.to = d < sunR * 2.6 ? clamp((2.6 - d / sunR) / 1.2, 0, 1) : 0;
  G.box(x, y, 44, 44, (a, b, i) => { const f = 1 - Math.hypot((a + .5) * G.cw - x, (b + .5) * G.ch - y) / 44; if (f > 0) heat[i] = Math.min(1, heat[i] + f * .35); });
});
hero.addEventListener('pointerleave', () => { tiro.to = 0; });

/* Un planeta pasa deprisa por detrás del Sol, donde no se le ve, y despacio por delante */
const ritmo = p => { const h = clamp((1.2 - Math.hypot(p.x - cx, p.y - cy) / sunR) / .5, 0, 1); return p.sin < 0 ? 1 + 1.6 * h : 1 - .3 * h; };

/* Capa de sombras, entre el resplandor y las letras: da cuerpo a los planetas y no deja que el Sol se vea a través */
const sombra = $('#sombra'), sx = sombra.getContext('2d'), SD = .5, molde = document.createElement('canvas'); let tinte = {};
function tiñe() {
  const fondo = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), n = parseInt(fondo.slice(1), 16), c = a => `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`, x = molde.getContext('2d'), pal = ASCII.palette();
  molde.width = molde.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [.62, 1], [.72, .82], [.82, .5], [.92, .16], [1, 0]].forEach(q => g.addColorStop(q[0], c(q[1]))); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  tinte = { fondo }; P.forEach(p => { tinte[p.b] = pal['m_' + ASCII.BODIES[p.b].mats[0]][ASCII.isDark() ? 2 : 5]; });
}
/* Lo que ocupa cada planeta, en elipses: semiejes, inclinación y desvío del centro, medidos en radios */
const BOLA = [1.04, 1.04, 0, 0, 0], FORMA = { anillos: [[2.28, .86, -.38, 0, 0], [1.6, .56, 1.06, 0, 0], BOLA], red: [[1.46, 1.46, 0, 0, 0]], escudo: [[1.3, 1.42, 0, 0, .08]], maquina: [[1.36, 1.36, 0, 0, 0]], datos: [[1.1, 1.14, 0, 0, 0]], senal: [[.62, .62, 0, .78, -1.16], BOLA] }, forma = p => FORMA[p.b] || (FORMA[p.b] = [BOLA]);
/* v: qué parte de un planeta asoma por detrás del Sol (1 si está delante) */
const asoma = p => p.sin > 0 ? 1 : clamp((Math.hypot(p.x - cx, p.y - cy) - sunR + p.r) / (2 * p.r), 0, 1);
function cuerpo(p, z, fade) {
  const x = X(p.x) * SD, y = Y(p.y) * SD, r = p.r * z * SD, k = 1.62, v = asoma(p), op = 1 - fade; if (fade >= 1 || !v) return;
  sx.globalAlpha = op * v; forma(p).forEach(f => { sx.save(); sx.translate(x + f[3] * r, y + f[4] * r); sx.rotate(f[2]); sx.drawImage(molde, -r * f[0] * k, -r * f[1] * k, r * f[0] * k * 2, r * f[1] * k * 2); sx.restore(); });
  const dx = cx - p.x, dy = cy - p.y, m = Math.hypot(dx, dy) || 1, g = sx.createRadialGradient(x + dx / m * r * .5, y + dy / m * r * .5, r * .1, x, y, r); g.addColorStop(0, tinte[p.b]); g.addColorStop(1, tinte.fondo);
  sx.beginPath(); sx.arc(x, y, r * .97, 0, TAU); sx.globalAlpha = op; sx.fillStyle = tinte.fondo; sx.fill(); sx.globalAlpha = op * (ASCII.isDark() ? .5 : .16); sx.fillStyle = g; sx.fill(); sx.globalAlpha = 1;
}

/* ---- Animación ---- */
const MIX = '~ox+=*%$#@';
let last = performance.now(), born = 0, clock = 0, tick = 0, drawn = 0, speed = 1, paused = calm, hover = null, focus = null, drag = null, moved = false, heroVis = true, waves = [], coste = 0, espacio = 16, lentos = 0, repinta = true, visto = null, btnT = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); espacio += (Math.min(200, now - last) - espacio) * .04; last = now;
  if (heroVis && !document.hidden && !document.documentElement.classList.contains('sin-scroll')) {
    /* al señalar un planeta todo va más despacio, para poder pulsarlo. Si el puntero se queda quieto encima, vuelve a su ritmo */
    speed += ((paused ? 0 : hover && now - movido < 1600 ? .15 : 1) - speed) * Math.min(1, dt * 6);
    if (!paused) clock += dt;
    if (!cam.o) fase += .085 * speed * dt;
    P.forEach(p => {
      const suelto = !cam.o && !(drag && drag.moved && drag.p === p);
      if (fila) { if (suelto) p.o = (p.o + p.w * dt) * Math.exp(-dt / 6); p.t = turno(p) + p.o; } else if (suelto) p.t += p.v * speed * ritmo(p) * dt + p.w * dt;
      if (suelto) p.w *= Math.exp(-1.4 * dt);
      p.sin = Math.sin(p.t); p.dep = (p.sin + 1) / 2; const q = place(p, p.t); p.x = q[0]; p.y = q[1]; p.r = talla(p, p.sin);
    });
    const q = moveCam(dt); step(dt);
    waves.forEach(w => { w.r += dt * sunR * 1.6; w.k -= dt * .7; }); waves = waves.filter(w => w.k > 0);
    lens.k *= Math.exp(-2.6 * dt); tiro.k += (tiro.to - tiro.k) * Math.min(1, dt * 3);
    /* en pausa y sin nada que mover no se gasta batería */
    const quieto = paused && !repinta && now - born > 2600 && cam.q === cam.to && hover === visto && !drag && !aim && lens.k < .01 && tiro.k < .02 && !waves.length;
    /* 30 dibujos por segundo bastan para ver moverse los planetas; al arrastrar o acercarse, 60 si el equipo puede */
    const vivo = coste < 7 && !lentos && (drag || cam.q !== cam.to || lens.k > .08);
    if (!quieto && now - drawn > (coste > 24 ? 64 : coste > 14 ? 47 : vivo ? 14 : 31)) { drawn = now; repinta = false; visto = hover; const a = performance.now(); draw(q, now); coste += (performance.now() - a - coste) * .1; aligerar(now); }
  }
  requestAnimationFrame(frame);
}
/* En equipos lentos primero se calcula el Sol en más pasos y, si no basta, se usan letras algo más grandes */
function aligerar(now) {
  if (calm || lentos > 2 || now - born < 3500 || cam.o || drag || (coste < 17 && espacio < 45)) return;
  lentos++; coste = 9; espacio = 16; born = Math.max(born, now - 1000 - 2500 * (lentos < 2)); if (lentos > 1) { gordo *= 1.2; layout(); fitGalaxia(); }
}
/* Un punto dentro de la celda: arriba ', en medio - y abajo . Así las curvas salen suaves */
const dot = (g, x, y, c) => { const f = y / g.ch - Math.floor(y / g.ch); g.put(x, y, f < .36 ? "'" : f < .68 ? '-' : '.', c); };
function draw(q, now) {
  const I = G.idx, z = view.s; tick++; G.clear(); etiquetas();
  stars.forEach(s => { const b = calm ? .6 : .6 + .4 * Math.sin(clock * s.sp + s.ph); G.put(s.x, s.y, s.m > .93 ? '+' : s.m > .8 ? '*' : '.', I.ui + (s.m > .8 && b > .7 ? 2 : b > .5 ? 1 : 0)); });
  if (q < .5) P.forEach(p => {
    const hot = hover === p, back = p.v * speed + p.w < 0 ? -1 : 1;
    p.path.forEach((o, k) => { if (q && hash(k, p.i) < q * 2) return; const d = ((p.t - o[2]) * back % TAU + TAU) % TAU; dot(G, X(o[0]), Y(o[1]), hot ? I.ui + 3 : I.ui + (d < .45 ? 2 : d < 1.25 ? 1 : 0)); });
  });
  const oSol = cam.o && cam.o !== SUN, sf = oSol ? q * 1.5 : 0, SX0 = X(cx), SY0 = Y(cy), SR = sunR * z, SR2 = (SR + G.ch * .3) ** 2, fuera = (x, y) => { const a = (x + .5) * G.cw - SX0, b = (y + .5) * G.ch - SY0; return a * a + b * b > SR2; };
  const nivelDe = p => cam.o === p ? 0 : q * 1.4;
  const paint = p => {
    const me = cam.o === p, fade = nivelDe(p); if (fade >= 1) return;
    const dx = cx - p.x, dy = cy - p.y, m = Math.hypot(dx, dy) || 1, lz = .76 - .08 * p.sin, lh = Math.sqrt(1 - lz * lz), e = me ? q : 0, cerca = clamp(2.3 - m / sunR, 0, 1) * (1 - e);
    let L = [dx / m * lh * (1 - e) - .52 * e, dy / m * lh * (1 - e) - .4 * e, lz * (1 - e) + .75 * e]; const ln = Math.sqrt(L[0] ** 2 + L[1] ** 2 + L[2] ** 2); L = L.map(v => v / ln);
    const o = { L, rot: ASCII.spin(p.b, clock), tt: clock, dim: me ? 0 : .12 * (1 - p.dep), fade, amb: .1 + .1 * cerca, fuerza: cerca * (.45 + .55 * p.dep), keep: p.sin <= 0 && !me && sf < 1 ? fuera : null }, x = X(p.x), y = Y(p.y), r = p.r * z;
    ASCII.moons(G, x, y, r, p.b, clock, false, o); ASCII.planet(G, x, y, r, p.b, o); ASCII.moons(G, x, y, r, p.b, clock, true, o);
    if (q < .02 && p.on) G.wipe(p.x - p.lw / 2 - 5, p.y + bajo(p, p.r), p.lw + 10, 18);
  };
  /* El Sol, después los planetas de detrás, que solo tapa su disco, y por último los de delante */
  const orden = P.filter(p => cam.o !== p).sort((a, b) => a.sin - b.sin), detras = orden.filter(p => p.sin <= 0), delante = orden.filter(p => p.sin > 0);
  if (sf < 1) ASCII.sun(G, SX0, SY0, SR, clock, { fade: sf, lens, waves, tiro, corona: 1.25, paso: lentos ? 4 : 2, chispas: oSol ? 0 : W < 600 ? 50 : 100 });
  const apaga = (p, solo) => {
    const r = p.r * z, v = asoma(p); if (nivelDe(p) >= 1 || sf >= 1 || !v) return;
    forma(p).forEach(f => ASCII.eclipse(G, X(p.x) + f[3] * r, Y(p.y) + f[4] * r, r * f[0], r * f[1], f[2], v * Math.max(G.ch * 1.4, r * (solo ? .4 : .62)) + 1, solo));
    if (p.on && q < .02 && !solo) ASCII.eclipse(G, p.x, p.y + bajo(p, p.r) + 9, p.lw / 2 + 6, 9, 0, 14);
  };
  detras.forEach(p => { apaga(p, true); paint(p); }); delante.forEach(p => { apaga(p); paint(p); });
  if (oSol) paint(cam.o);
  sx.clearRect(0, 0, sombra.width, sombra.height); detras.forEach(p => cuerpo(p, z, nivelDe(p)));
  if (sf < 1) { sx.globalCompositeOperation = 'destination-out'; sx.beginPath(); sx.arc(SX0 * SD, SY0 * SD, SR * SD, 0, TAU); sx.fill(); sx.globalCompositeOperation = 'source-over'; }
  delante.forEach(p => cuerpo(p, z, nivelDe(p))); if (oSol) cuerpo(cam.o, z, 0);
  halo.style.opacity = oSol ? Math.max(0, 1 - q * 2) : 1; halo.style.transform = `translate(${SX0}px,${SY0}px) scale(${SR * 6.4 / 200})`;
  if (q < .3) drawFx();
  /* ninguna letra pasa por debajo de un texto */
  const quita = h => G.wipe(h[0], h[1], h[2] - h[0], h[3] - h[1]); holes.forEach(h => { if (q < .02 || h[4]) quita(h); }); if (q > .3 && zona) quita(zona);
  /* revoltijo bajo el puntero y montaje inicial letra a letra */
  const intro = calm ? 2 : (now - born) / 1500, D = Math.hypot(W, H) * .5, mix = i => MIX.charCodeAt(hash(i, tick >> 1, 3) * 10 | 0) - 32;
  for (let i = 0; i < heat.length; i++) {
    const h = heat[i]; if (h > .02) { if (G.g[i] && hash(i, tick >> 1) < h * .7) G.g[i] = mix(i); heat[i] = h * .9; }
    if (intro < 1.5 && G.g[i]) { const x = (i % G.cols + .5) * G.cw - cx, y = ((i / G.cols | 0) + .5) * G.ch - cy, a = intro * 1.5 - Math.sqrt(x * x + y * y) / D - hash(i, 5) * .45; if (a < 0) G.g[i] = 0; else if (a < .16) G.g[i] = mix(i); }
  }
  G.flush(); drawBtn(calm ? 0 : Math.min(.1, (now - btnT) / 1000)); btnT = now;
  hero.classList.toggle('vivo', intro > .8);
  P.forEach(p => {
    const s = p.el.style, R = p.r * 1.12; p.lb.style.top = R + bajo(p, p.r) + 'px'; s.width = s.height = R * 2 + 'px'; s.transform = `translate(${p.x - R}px,${p.y - R}px)`; s.zIndex = p.sin > 0 ? 3 : 1; p.lb.style.opacity = p.on ? 1 : 0;
  });
}
/* Una etiqueta se esconde mientras la tape el Sol, un planeta que pasa por delante u otra etiqueta */
function etiquetas() {
  const near = P.slice().sort((a, b) => b.sin - a.sin), used = [];
  near.forEach((p, k) => {
    const w = (p.lw || (p.lw = p.lb.offsetWidth)) / 2 + 5, y0 = p.y + bajo(p, p.r), y1 = y0 + 18;
    const tapa = o => { const r = o.r * (o.b === 'anillos' ? 1.5 : ANCHO[o.b] || 1.02), dx = Math.max(0, Math.abs(o.x - p.x) - w), dy = Math.max(y0 - o.y, 0, o.y - y1); return dx * dx + dy * dy < r * r; };
    p.on = (p.sin > 0 || Math.hypot(p.x - cx, y0 + 9 - cy) > sunR * 1.3) && !near.slice(0, k).some(tapa) && !used.some(u => Math.abs(u[0] - p.x) < u[1] + w && Math.abs(u[2] - y0) < 18);
    if (p.on) used.push([p.x, w, y0]);
  });
}

/* ---- Los botones de la portada son cápsulas de planeta: los ilumina el Sol, y al acercarte, el puntero ---- */
const BOTON = $$('.btn').map(el => {
  const planeta = el.classList.contains('otro') ? 'gigante' : 'oceano', B = new ASCII.Grid(el.insertBefore(document.createElement('canvas'), el.firstChild), 5, [planeta]), b = { el, planeta, B, L: [0, 0, 1], tt: 0, k: 0, to: 0, x: 0, y: 0, libre: null, golpe: null };
  el.addEventListener('pointerenter', () => { b.to = 1; }); el.addEventListener('pointerleave', () => { b.to = 0; }); el.addEventListener('focus', () => { b.to = 1; b.x = B.w * .8; b.y = 0; }); el.addEventListener('blur', () => { b.to = 0; });
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); b.x = e.clientX - r.left; b.y = e.clientY - r.top; });
  el.addEventListener('pointerdown', () => { b.golpe = [b.x, 0, 1]; }); return b;
});
function fitBtn() {
  const h = hero.getBoundingClientRect(); BOTON.forEach(b => {
    const r = b.el.getBoundingClientRect(), t = b.el.querySelector('span').getBoundingClientRect(); if (!r.width) return;
    b.B.resize(r.width, r.height, ASCII.letra(r.width, 90)); b.libre = [t.left - r.left - 3, t.right - r.left + 3, t.top - r.top + 3, t.bottom - r.top - 3]; b.sx = cx - (r.left - h.left + r.width / 2); b.sy = cy - (r.top - h.top + r.height / 2);
  });
}
function drawBtn(dt) {
  BOTON.forEach(b => {
    const B = b.B; if (!B.pal || !B.w) return; b.k += (b.to - b.k) * Math.min(1, dt * 7); b.tt += dt * (1 + b.k * 5);
    const m = Math.hypot(b.sx, b.sy) || 1, k = b.k, px = (b.x - B.w / 2) / B.w * 1.6, py = (b.y - B.h / 2) / B.h; let L = [b.sx / m * .8 * (1 - k) + px * k, b.sy / m * .8 * (1 - k) + py * k, .55]; const n = Math.hypot(L[0], L[1], L[2]); b.L = L.map(v => v / n);
    if (b.golpe) { b.golpe[1] += dt * 420; b.golpe[2] -= dt * 1.3; if (b.golpe[2] <= 0) b.golpe = null; }
    ASCII.capsula(B, b.planeta, b);
  });
}

/* ---- Acercarse y panel ---- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const enlace = (h, t) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`;
function show(d) {
  const li = [];
  if (d.links) d.links.forEach(l => li.push(enlace(l[1], l[0])));
  if (d.id) $$('#lista-proyectos > li').filter(p => (' ' + p.getAttribute('data-areas') + ' ').indexOf(' ' + d.id + ' ') >= 0).slice(0, 4).forEach(p => li.push(enlace('#' + p.id, p.querySelector('h3').textContent)));
  const as = (window.APUNTES || []).filter(a => a.id === d.ap)[0]; if (as) li.push(enlace('apuntes/index.html#' + as.id, tx('Apuntes de ', 'Notes on ') + as.corto));
  if (d.a) li.push(enlace(d.a, d === D_SOL ? tx('Más sobre mí', 'More about me') : tx('Ir a contacto', 'Go to contact')));
  panel.innerHTML = `<button class="x" type="button">${tx('Volver', 'Back')}</button><h2>${esc(d.t)}</h2><p>${esc(d.p)}</p>${d.tec ? `<p class="tec">${esc(d.tec)}</p>` : ''}<ul>${li.join('')}</ul>`;
  panel.classList.add('abierto');
  const r = panel.getBoundingClientRect(), y = hero.getBoundingClientRect().top; zona = [r.left - 14, r.top - y - 10, r.right + 14, r.bottom - y + 10];
}
const HUECO = { anillos: .52, red: .74, escudo: .76, maquina: .8, datos: .94, senal: .74, sol: .74 };
/* En Android, el gesto de atrás cierra el panel en vez de salir de la página */
let atras = null;
function vigila() { if (atras || !window.CloseWatcher) return; try { atras = new CloseWatcher(); atras.onclose = () => { atras = null; unfocus(); }; } catch (e) { } }
function focusOn(o) {
  const wide = W > 760 || tumbado, R = o === SUN ? sunR : o.r;
  if (cam.o && cam.o !== o) cam.q = 0;
  focus = o; cam.o = o; cam.to = 1; hover = null;
  cam.s = Math.max(o === SUN ? .7 : 1, (wide ? Math.min(W * .2, H * .35) : Math.min(W * .32, H * .18)) / R * (HUECO[o.b] || 1));
  cam.fx = wide ? W * .31 : W / 2; cam.fy = wide ? H * .5 : 64 + H * .19;
  hero.classList.add('cerca'); show(o.d); vigila();
}
function unfocus() {
  if (!focus) return;
  const el = focus.el; focus = null; cam.to = 0; if (atras) { atras.destroy(); atras = null; } if (panel.contains(document.activeElement)) el.focus({ preventScroll: true });
  panel.classList.remove('abierto'); hero.classList.remove('cerca');
}
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function bind(el, get) { el.addEventListener('click', e => { e.stopPropagation(); if (moved) { moved = false; return; } focus ? unfocus() : focusOn(get()); }); }
const SUN = { el: sun, get x() { return cx; }, get y() { return cy; }, d: D_SOL, b: 'sol' };
bind(sun, () => SUN);
sun.addEventListener('pointerdown', e => { moved = false; const r = world.getBoundingClientRect(); waves.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 0, k: 1 }); });
P.forEach(p => {
  bind(p.el, () => p);
  const on = () => { if (!focus) { hover = p; } }, off = () => { if (hover === p) hover = null; };
  p.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); p.el.addEventListener('pointerleave', off);
  p.el.addEventListener('focus', () => { let teclado = true; try { teclado = p.el.matches(':focus-visible'); } catch (e) { } if (teclado) { movido = performance.now(); on(); } }); p.el.addEventListener('blur', off);
  p.el.addEventListener('pointerdown', e => { if (focus) return; moved = false; p.w = 0; p.lt = e.timeStamp; drag = { p, sx: e.clientX, sy: e.clientY, moved: false }; p.el.setPointerCapture(e.pointerId); });
  p.el.addEventListener('pointermove', e => {
    if (!drag || drag.p !== p) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    drag.moved = moved = true;
    const r = world.getBoundingClientRect(), dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy, t = Math.atan2((-dx * st + dy * ct) / p.ry, (dx * ct + dy * st) / p.rx);
    const d = angDiff(t, p.t), dtm = Math.max(.008, (e.timeStamp - p.lt) / 1000); p.lt = e.timeStamp;
    if (d) p.w = clamp(p.w * .5 + .5 * d / dtm, -3, 3);
    p.t += d; p.o += d;
  });
  const end = e => { if (drag && e.timeStamp - p.lt > 160) p.w = 0; drag = null; };
  p.el.addEventListener('pointerup', end); p.el.addEventListener('pointercancel', end);
});
world.addEventListener('click', () => unfocus());
panel.addEventListener('click', e => { if (e.target.matches('.x,a')) unfocus(); });
addEventListener('keydown', e => { if (e.key === 'Escape') unfocus(); });
const pauseTxt = () => { pausa.textContent = paused ? tx('Reanudar', 'Resume') : tx('Pausar', 'Pause'); };
pausa.onclick = () => { paused = !paused; pauseTxt(); }; pauseTxt();
if (tactil) pista.textContent = tx('Toca un planeta o lanza un cometa al cielo.', 'Tap a planet or throw a comet into the sky.');

/* ====== COMETAS Y PAQUETES ====== */
/* Cometas con gravedad: el Sol, los planetas y los otros cometas tiran de cada cometa */
let comets = [], sparks = [], pkts = [], aim = null, nextPk = 3;
const GM = () => 2.43e6 * K ** 3;
function acc(x, y, self) {
  let ax = 0, ay = 0;
  const pull = (px, py, m, e) => { const dx = px - x, dy = py - y, d2 = dx * dx + dy * dy + e * e, f = m / (d2 * Math.sqrt(d2)); ax += dx * f; ay += dy * f; };
  pull(cx, cy, GM(), 24 * K);
  P.forEach(p => pull(p.x, p.y, GM() * .025, 18 * K));
  comets.forEach(c => { if (c !== self) pull(c.x, c.y, GM() * .01, 14 * K); });
  return [ax, ay];
}
function launch(x, y, vx, vy) { if (comets.length >= 6) comets.shift(); comets.push({ x, y, vx, vy, tr: [], age: 0 }); }
function tap(x, y) { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r < sunR) return; const v = Math.sqrt(GM() / r) * (.7 + Math.random() * .3) * (Math.random() < .5 ? 1 : -1); launch(x, y, -dy / r * v, dx / r * v); }
function burst(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (30 + Math.random() * 90) * K; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .7 + Math.random() * .5, ch: '*+.:x#'[i % 6] }); } }
function stepComets(dt) {
  for (const c of comets.slice()) {
    for (let i = 0; i < 4; i++) { const a = acc(c.x, c.y, c), h = dt / 4; c.vx += a[0] * h; c.vy += a[1] * h; c.x += c.vx * h; c.y += c.vy * h; }
    c.age += dt;
    if (!c.tr.length || Math.hypot(c.x - c.tr[0][0], c.y - c.tr[0][1]) > 6) { c.tr.unshift([c.x, c.y]); if (c.tr.length > 26) c.tr.pop(); }
    const gone = Math.hypot(c.x - cx, c.y - cy) < sunR * .85;
    if (gone) { burst(c.x, c.y, 28); waves.push({ x: c.x, y: c.y, r: 0, k: 1 }); }
    if (gone || c.x < -400 || c.x > W + 400 || c.y < -400 || c.y > H + 400 || c.age > 120) comets.splice(comets.indexOf(c), 1);
  }
}
function step(dt) {
  if (paused || cam.o) return;
  stepComets(dt);
  sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }); sparks = sparks.filter(s => s.life > 0);
  pkts.forEach(p => { p.u += (p.out ? 1 : -1) * dt / 1.6; if (p.out && p.u >= 1) { p.u = 1; p.out = false; } }); pkts = pkts.filter(p => p.u >= 0);
  if ((nextPk -= dt) < 0 && pkts.length < 2) { nextPk = 4 + Math.random() * 3; const i = Math.random() * P.length | 0, j = (i + 1 + (Math.random() * (P.length - 1) | 0)) % P.length; pkts.push({ a: P[i], b: P[j], u: 0, out: true }); }
}
function drawFx() {
  const I = G.idx;
  pkts.forEach(p => { const dx = p.b.x - p.a.x, dy = p.b.y - p.a.y, x = p.a.x + dx * p.u, y = p.a.y + dy * p.u, near = n => Math.hypot(x - n.x, y - n.y) < n.r * 1.2; if (Math.hypot(x - cx, y - cy) > sunR * 1.3 && !P.some(near)) G.text(x, y, (dx > 0) === p.out ? '[>]' : '[<]', I.cometa + 1); });
  comets.forEach(c => { c.tr.forEach((q, i) => { if (i) dot(G, q[0], q[1], I.cometa + (i < 9 ? 1 : 0)); }); G.put(c.x - G.cw, c.y, '(', I.cometa + 1); G.put(c.x, c.y, '@', I.cometa + 2); G.put(c.x + G.cw, c.y, ')', I.cometa + 1); });
  sparks.forEach(s => G.put(s.x, s.y, s.ch, I.sol + clamp(s.life * ASCII.NS | 0, 3, ASCII.NS - 1)));
  if (aim) { const dx = aim.x1 - aim.x, dy = aim.y1 - aim.y, n = Math.floor(Math.hypot(dx, dy) / 11); for (let k = 0; k <= n; k++) G.put(aim.x + dx * k / Math.max(1, n), aim.y + dy * k / Math.max(1, n), '+', I.cometa + 1); }
}
/* Lanzar cometas: toque = órbita, arrastre = lanzamiento */
world.addEventListener('pointerdown', e => {
  if (e.target !== world || focus) return;
  const r = world.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; aim = { x, y, x1: x, y1: y };
});
addEventListener('pointermove', e => { if (aim) { const r = world.getBoundingClientRect(); aim.x1 = e.clientX - r.left; aim.y1 = e.clientY - r.top; } });
addEventListener('pointerup', () => {
  if (!aim) return;
  if (Math.hypot(aim.x1 - aim.x, aim.y1 - aim.y) > 20) launch(aim.x, aim.y, (aim.x1 - aim.x) * 1.2, (aim.y1 - aim.y) * 1.2); else tap(aim.x, aim.y);
  aim = null;
});
addEventListener('pointercancel', () => { aim = null; });

/* ====== ESQUEMAS DE LOS PROYECTOS ====== */
/* Los datos recorren las líneas desde el primer nodo. El marco se dibuja con . y : para que no circulen por él */
const ESQ = $$('.esquema').map(pre => {
  const src = pre.textContent.replace(/^\n+|\s+$/g, '').split('\n'), cols = Math.max.apply(null, src.map(l => l.length)), at = (x, y) => (src[y] || '')[x] || ' ';
  const marco = c => c === '.' || c === ':', wire = (x, y) => '|-+'.indexOf(at(x, y)) >= 0 && !(at(x, y) === '-' && /\w/.test(at(x - 1, y)) && /\w/.test(at(x + 1, y)));
  const ok = (x, y) => { const c = at(x, y); return c !== ' ' ? !(marco(c) && (marco(at(x - 1, y)) || marco(at(x + 1, y)) || (c === ':' && !/\d/.test(at(x - 1, y))))) : at(x - 1, y) !== ' ' && at(x + 1, y) !== ' ' && !marco(at(x - 1, y)) && !marco(at(x + 1, y)); };
  const dist = {}, x0 = src[0].search(/\S/), q = [[x0, 0]]; dist[x0 + ',0'] = 0;
  while (q.length) { const o = q.shift(), x = o[0], y = o[1], d = dist[x + ',' + y]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(m => { const i = m[0], j = m[1]; if (j && !wire(x, y) && !wire(x, y + j)) return; const k = (x + i) + ',' + (y + j); if (!(k in dist) && ok(x + i, y + j)) { dist[k] = d + (j ? 2 : 1); q.push([x + i, y + j]); } }); }
  const caja = document.createElement('div'); caja.className = 'caja-esquema'; pre.parentNode.insertBefore(caja, pre); caja.appendChild(pre); pre.style.setProperty('--cols', cols); pre.textContent = ''; const cells = [];
  src.forEach((l, y) => { let run = null, cls = ''; for (let x = 0; x < l.length; x++) { const c = l[x], w = wire(x, y), k = w ? 'w' : ok(x, y) && c !== ' ' ? 'n' : 'm'; if (w) { const i = document.createElement('i'); i.textContent = c; pre.appendChild(i); run = null; const d = dist[x + ',' + y]; if (d !== undefined) cells.push({ i, c, d, on: 0 }); } else { if (!run || cls !== k) { run = document.createElement(k === 'n' ? 'b' : 's'); cls = k; pre.appendChild(run); } run.textContent += c; } } pre.appendChild(document.createTextNode('\n')); });
  return { pre, cells, vis: false };
});
let dLast = 0;
function stepDiag(now) {
  if (calm || now - dLast < 45) return; dLast = now; const head = now / 1000 * 17, gap = 26;
  ESQ.forEach(d => { if (!d.vis) return; d.cells.forEach(c => { const k = ((head - c.d) % gap + gap) % gap, on = k < 1 ? 2 : k < 4 ? 1 : 0; if (on !== c.on) { c.on = on; c.i.className = on === 2 ? 'p' : on ? 'q' : ''; c.i.textContent = on === 2 ? 'o' : c.c; } }); });
}

/* ====== LA GALAXIA DE LOS PROYECTOS ====== */
/* Cada proyecto de la lista es un sol de la galaxia, del mismo color que su nombre. Los planeados son soles más apagados.
   Gira sola; al bajar por la lista da la vuelta hasta poner delante el sol del proyecto que se está leyendo */
const gal = $('.galaxia'), PROY = $$('#lista-proyectos > li'), PLAN = $$('#lista-planes > li'), TINTA = ['campo', 'turquesa', 'oro', 'cobre'], GX = new Galaxia($('#galaxia'), TINTA.concat('malva'));
const SOLES = PROY.concat(PLAN).map((li, i) => {
  const plan = i >= PROY.length, q = plan ? Galaxia.sitios(PLAN.length, .5)[i - PROY.length] : Galaxia.sitios(PROY.length, 0)[i], el = document.createElement('a'), et = document.createElement('span');
  el.className = 'astro-p' + (plan ? ' plan' : ''); el.href = '#' + li.id; et.textContent = li.getAttribute('data-nombre') || li.querySelector('h3,h4').textContent; el.appendChild(et); gal.appendChild(el);
  const o = { li, el, plan, m: plan ? 'malva' : TINTA[i % TINTA.length], r: q.r, a: q.a, k: 0, to: 0, x: 0, y: 0 };
  el.addEventListener('pointerenter', () => { o.to = 1; }); el.addEventListener('pointerleave', () => { o.to = 0; }); el.addEventListener('focus', () => { o.to = 1; }); el.addEventListener('blur', () => { o.to = 0; }); return o;
});
const tiñeSoles = () => SOLES.forEach(s => s.el.style.setProperty('--c', getComputedStyle(s.li).getPropertyValue('--c')));
const g3 = { suelta: 1, giro: 0, meta: null, desde: 0, t0: 0, vel: 0, R: 1, px: 0, py: 0, mx: 0, my: 0, vis: false, t: 0, ultimo: 0, coste: 0, actual: null, tira: null };
const FRENTE = 1.75, DERIVA = .02; // ángulo en el que se deja el sol que toca, abajo y algo a la izquierda, y lo que gira sola por segundo
function fitGalaxia() { const w = gal.clientWidth, h = gal.clientHeight; if (!w) return; GX.resize(w, h, ASCII.letra(w, tactil ? 150 : 240) * gordo); g3.w = w; g3.h = h; g3.R = Math.min(w * .46, h * .82); gal.style.setProperty('--pie', Math.round(Math.min(h * .5 + g3.R * .77, h - 30)) + 'px'); if (GX.G.pal) drawGalaxia(performance.now()); }
/* Qué proyecto se está leyendo: el que pasa por el centro de la pantalla */
function eligeProyecto() {
  let o = null; if (gal.offsetParent) SOLES.slice(0, PROY.length).forEach(s => { if (s.li.getBoundingClientRect().top < innerHeight * .55) o = s; }); o = o || SOLES[0]; if (o === g3.actual) return;
  const primero = !g3.actual; g3.actual = o; PROY.forEach(li => li.classList.toggle('on', li === o.li)); SOLES.forEach(s => s.el.classList.toggle('on', s === o));
  let d = (o.a - FRENTE - g3.giro) % TAU; if (d < -Math.PI) d += TAU; if (d > Math.PI) d -= TAU; if (primero || calm) { g3.giro += d; g3.meta = null; if (calm) drawGalaxia(0); return; } g3.desde = g3.giro; g3.meta = g3.giro + d; g3.t0 = performance.now(); g3.vel = 0;
}
function drawGalaxia(now) {
  if (!GX.listo || !GX.G.pal || !g3.w) return; const dt = calm ? 0 : Math.min(.1, (now - g3.ultimo) / 1000), tt = calm ? 3 : now / 1000, tirando = g3.tira && g3.tira.mueve; g3.ultimo = now;
  if (g3.meta !== null) { const f = clamp((now - g3.t0) / 1500, 0, 1), e = f < .5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2; g3.giro = g3.desde + (g3.meta - g3.desde) * e; if (f === 1) g3.meta = null; }
  else if (!tirando) { g3.suelta += ((SOLES.some(s => s.to) ? 0 : 1) - g3.suelta) * Math.min(1, dt * 9); g3.giro += (DERIVA + g3.vel) * g3.suelta * dt; g3.vel *= Math.exp(-1.6 * dt); } // con un sol señalado se queda quieta, para poder pulsarlo
  g3.px += (g3.mx - g3.px) * Math.min(1, dt * 4); g3.py += (g3.my - g3.py) * Math.min(1, dt * 4);
  const w = g3.w, h = g3.h; GX.mira({ cx: w * .5, cy: h * .5, R: g3.R, inc: 1.03 + .035 * Math.sin(tt * .11) - g3.py * .16, pa: -.3 + .03 * Math.sin(tt * .083) + g3.px * .1, giro: g3.giro }); GX.draw(tt);
  const R0 = Math.max(5.5, Math.min(w, h) * .0125);
  SOLES.forEach(s => {
    const on = s === g3.actual ? 1 : 0; s.k += (Math.max(on, s.to * .8) - s.k) * (calm ? 1 : Math.min(1, dt * 6)); const p = GX.punto(s.r, s.a); s.x = p[0]; s.y = p[1]; GX.sol(p[0], p[1], R0 * p[2] * (s.plan ? .8 + .3 * s.k : 1.15 + .45 * s.k), s.m, s.k, tt);
    s.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; s.el.classList.toggle('izq', p[0] > w * .62);
  });
  GX.G.flush();
}
gal.addEventListener('pointermove', e => {
  const r = gal.getBoundingClientRect(), T = g3.tira; if (e.pointerType === 'mouse') { g3.mx = (e.clientX - r.left) / r.width - .5; g3.my = (e.clientY - r.top) / r.height - .5; }
  if (!T) return; const dx = e.clientX - T.x; if (!T.mueve && Math.abs(dx) < 6) return; if (!T.mueve) { T.mueve = true; g3.meta = null; try { gal.setPointerCapture(e.pointerId); } catch (x) { } }
  const d = (T.y > r.top + r.height / 2 ? -1 : 1) * dx / (g3.w * .3), s = Math.max(.008, (e.timeStamp - T.t) / 1000); g3.giro += d; g3.vel = clamp(g3.vel * .5 + .5 * d / s, -3, 3); T.x = e.clientX; T.t = e.timeStamp;
});
gal.addEventListener('pointerleave', () => { g3.mx = g3.my = 0; });
gal.addEventListener('pointerdown', e => { if (!calm) g3.tira = { x: e.clientX, y: e.clientY, t: e.timeStamp, mueve: false }; });
const sueltaGal = e => { const T = g3.tira; if (T && T.mueve) { if (e.timeStamp - T.t > 90) g3.vel = 0; setTimeout(() => { g3.tira = null; }, 0); } else g3.tira = null; }; gal.addEventListener('pointerup', sueltaGal); gal.addEventListener('pointercancel', sueltaGal);
gal.addEventListener('click', e => { if (g3.tira && g3.tira.mueve) e.preventDefault(); }, true); gal.addEventListener('dragstart', e => e.preventDefault());

/* ====== HABILIDADES Y APUNTES ====== */
/* El planeta grande gira con el scroll y se transforma letra a letra en el de la siguiente habilidad. Todas tienen el mismo
   recorrido, y la última algo más. En pantallas grandes la sección se queda fija mientras tanto (ver portada.css) */
const V = ASCII.visor($('#visor'), datos[0].planeta, 150, { cuerpos: datos.map(d => d.planeta) });
const hab = $('#habilidades'), escena = $('.escena'), ASTROS = datos.map(d => d.planeta), NH = HAB.length, MAS = .6, CAMBIO = .19, tramos = document.createElement('div'); tramos.className = 'tramos'; escena.appendChild(tramos);
const LINEAS = HAB.map(() => tramos.appendChild(document.createElement('i')));
const fijada = () => getComputedStyle(hab.firstElementChild).position === 'sticky', centro = li => { const q = li.getBoundingClientRect(); return q.top + q.height / 2; };
const irA = i => scrollY + (fijada() ? hab.getBoundingClientRect().top + (i + .4) / (NH + MAS) * (hab.offsetHeight - innerHeight) : centro(HAB[i]) - innerHeight * .66);
HAB.forEach((li, i) => {
  const mas = document.createElement('div'), dentro = document.createElement('div'), h = li.querySelector('h3'), a = document.createElement('a');
  mas.className = 'mas'; mas.appendChild(dentro); Array.from(li.querySelectorAll('p')).forEach(p => dentro.appendChild(p)); li.appendChild(mas);
  a.href = '#' + li.id; a.textContent = h.textContent; h.textContent = ''; h.appendChild(a); a.onclick = e => { e.preventDefault(); scrollTo(0, irA(i)); };
});
let quieta = 0;
function elige() {
  const r = hab.getBoundingClientRect(); if (r.bottom < -300 || r.top > innerHeight + 300) return; let t = 0; // t: 2.5 es ir por la mitad de la tercera
  if (fijada()) t = -r.top / (r.height - innerHeight) * (NH + MAS);
  else { const y = HAB.map(centro), l = innerHeight * .66; let i = 0; while (i < NH - 2 && y[i + 1] < l) i++; t = i + .5 + (l - y[i]) / (y[i + 1] - y[i]); }
  t = clamp(t, 0, NH + MAS - .001); const i = Math.min(NH - 1, Math.floor(t)), f = Math.min(1, (t - i) / (i === NH - 1 ? 1 + MAS : 1)), k = Math.round(t); let p = i;
  if (k > 0 && k < NH && Math.abs(t - k) < CAMBIO) { const x = (t - k + CAMBIO) / CAMBIO / 2; p = k - 1 + x * x * (3 - 2 * x); }
  HAB.forEach((li, j) => { const v = j < i ? 1 : j > i ? 0 : f; li.classList.toggle('on', j === i); li.style.setProperty('--k', v); LINEAS[j].style.setProperty('--k', v); });
  V.hacia(calm ? i : p, t, ASTROS); clearTimeout(quieta); if (p !== i) quieta = setTimeout(() => V.hacia(i, t, ASTROS), 170); // si se para a medias, termina de transformarse
}
/* Un planeta pequeño por asignatura, primero las de segundo y debajo las de primero. La lista está en apuntes/lista.js */
const AP = window.APUNTES || [], CURSOS = AP.map(a => a.curso).filter((c, i, l) => l.indexOf(c) === i).sort((a, b) => b - a);
$('#asignaturas').innerHTML = CURSOS.map(c => {
  const as = AP.filter(a => a.curso === c), hay = as.some(a => a.temas.some(t => t.url));
  return `<h3${EN ? ' lang="en"' : ''}>${c === 1 ? tx('Primero', 'First year') : tx('Segundo', 'Second year')}${hay ? '' : `<small>${tx('En preparación', 'In preparation')}</small>`}</h3><ul${hay ? '' : ' class="pronto"'}>${as.map(a => `<li data-asignatura="${esc(a.id)}"><a href="apuntes/index.html#${esc(a.id)}"><div class="mini" data-planeta="${esc(a.planeta)}"><canvas aria-hidden="true"></canvas></div><span>${esc(a.nombre)}</span></a></li>`).join('')}</ul>`;
}).join('');
const MINI = $$('#asignaturas .mini').map(c => ASCII.visor(c.firstChild, c.getAttribute('data-planeta'), 64, { fps: 14 }));

/* ====== CONTACTO: LA TIERRA Y LA LUNA ====== */
const con = $('#contacto'), globo = $('.globo'), hora = $('#hora'), dato = k => con.getAttribute('data-' + k), LUGAR = { n: dato('lugar'), lat: +dato('lat'), lon: +dato('lon'), z: dato('zona') };
const CIUDADES = [[38.7, -9.1], [41.4, 2.2], [37.4, -6], [39.5, -.4], [43.3, -2.9], [48.9, 2.4], [45.8, 4.8], [43.3, 5.4], [51.5, -.1], [53.5, -2.2], [53.3, -6.3], [50.8, 4.4], [52.4, 4.9], [50.1, 8.7], [52.5, 13.4], [48.1, 11.6], [53.5, 10], [45.5, 9.2], [41.9, 12.5], [40.8, 14.3], [48.2, 16.4], [50.1, 14.4], [52.2, 21], [47.5, 19], [44.4, 26.1], [38, 23.7], [41, 29], [39.9, 32.9], [50.5, 30.5], [55.8, 37.6], [59.9, 30.3], [59.3, 18.1], [59.9, 10.8], [55.7, 12.6], [33.6, -7.6], [36.8, 3.1], [36.8, 10.2], [32.9, 13.2], [30, 31.2], [31.2, 29.9], [32.1, 34.8], [33.3, 44.4], [24.7, 46.7], [25.2, 55.3], [35.7, 51.4], [6.5, 3.4], [5.6, -.2], [5.3, -4], [14.7, -17.4], [9.1, 7.4], [12, 8.5], [15.6, 32.5], [9, 38.7], [-1.3, 36.8], [-4.3, 15.3], [-8.8, 13.2], [-26.2, 28], [-33.9, 18.4], [-29.9, 31], [-6.8, 39.3], [-23.5, -46.6], [-22.9, -43.2], [-8.1, -34.9]];
const E = new ASCII.Grid($('#noche'), 6.6, ['tierra'], true); let suelo = null, eVis = false, eLast = 0, eCoste = 0, eStars = [], golpes = [], polvo = [], tierra = {}, lado = 0, eHoles = [], eTexto = [];
function fitContacto() {
  const w = con.clientWidth, alto = Math.round(clamp(w * .23, 160, 400)); con.style.setProperty('--luna', alto + 'px');
  const h = con.clientHeight, a = con.getBoundingClientRect(), g = globo.getBoundingClientRect(); E.resize(w, h, ASCII.letra(w, tactil && w < 700 ? 125 : 480) * gordo);
  tierra = { x: g.left - a.left + g.width / 2, y: g.top - a.top + g.height / 2, R: Math.min(g.width, g.height) * .46, x0: g.left - a.left, y0: g.top - a.top };
  suelo = new ASCII.Suelo(E, alto, h - alto); lado = 0;
  eStars = Array.from({ length: Math.round(w * h / 11000) }, () => ({ x: Math.random() * w, y: Math.random() * (h - alto * .4), ph: Math.random() * 6.28, m: Math.random() }));
  const caja = q => $$(q).map(e => { const r = e.getBoundingClientRect(); return [r.left - a.left - 10, r.top - a.top - 4, r.right - a.left + 10, r.bottom - a.top + 4]; });
  eHoles = caja('#contacto h2, #contacto .dos p, #contacto dl'); eTexto = caja('footer span');
}
function drawContacto(now) {
  if (!E.pal || !E.w || !suelo) return;
  const d = new Date(), day = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, hrs = d.getUTCHours() + d.getUTCMinutes() / 60, t = calm ? 0 : now / 1000, I = E.idx, giro = t * .006, X0 = tierra.x, Y0 = tierra.y, R = tierra.R;
  E.clear(); eStars.forEach(s => { if (eHoles.some(h => s.x > h[0] && s.y > h[1] && s.x < h[2] && s.y < h[3])) return; const b = calm ? .6 : .6 + .4 * Math.sin(t * .6 + s.ph); E.put(s.x, s.y, s.m > .93 ? '+' : s.m > .8 ? '*' : '.', I.ui + (s.m > .8 && b > .7 ? 2 : b > .5 ? 1 : 0)); });
  /* la Tierra ahora mismo: el día y la noche son los reales */
  const rot = (LUGAR.lon + 180 + 9 + Math.sin(t * .12) * 13) / 360, L = ASCII.project('tierra', -23.44 * Math.cos(TAU * (day + 10) / 365.25), (12 - hrs) * 15, rot);
  ASCII.planet(E, X0, Y0, R, 'tierra', { rot, L, amb: .27, gap: 0, tt: t });
  /* donde es de noche se encienden las ciudades */
  CIUDADES.forEach((c, k) => { const p = ASCII.project('tierra', c[0], c[1], rot), n = -(p[0] * L[0] + p[1] * L[1] + p[2] * L[2]); if (p[2] > .16 && n > .03) E.put(X0 + p[0] * R, Y0 + p[1] * R, hash(k, t * 1.5 | 0) < .08 ? '+' : k % 3 ? '.' : ':', I.sol + ASCII.NS - (n > .16 ? 3 : 6)); });
  const p = ASCII.project('tierra', LUGAR.lat, LUGAR.lon, rot); if (p[2] > 0) {
    const x = X0 + p[0] * R, y = Y0 + p[1] * R, col = I.sol + (E.dark ? ASCII.NS - 1 : 0), k = calm ? .5 : (t * .5) % 1, r = 8 + k * 34; if (k < .85) for (let a = 0; a < 26; a++) { const q = a / 26 * TAU; dot(E, x + Math.cos(q) * r, y + Math.sin(q) * r, col); }
    E.text(x, y, '@', col); const hw = hora.offsetWidth, hx = Math.min(x + 44, E.w - hw - 8); hora.style.transform = `translate(${hx - tierra.x0}px,${y - 11 - tierra.y0}px)`; E.wipe(hx - 5, y - 11, hw + 10, 22);
  }
  /* la Luna recibe el sol por el mismo lado que la Tierra */
  const s = L[0] < 0 ? -1 : 1; if (s !== lado) { lado = s; suelo.luz([.79 * s, -.4, .46]); }
  suelo.draw(giro);
  golpes = golpes.filter(g => {
    const f = (now - g.t0) / 520; if (f < 1) { for (let i = 0; i < 9; i++) { const q = f - i * .035; if (q > 0) E.put(g.x + g.dx * (1 - q), g.y - g.dy * (1 - q), i ? i < 4 ? '*' : '.' : '@', I.cometa + (i ? i < 4 ? 1 : 0 : 2)); } return true; }
    if (suelo.impacto(g.x, g.y, giro, g.r)) for (let i = 0; i < 46; i++) { const a = -Math.PI * Math.random(), v = 40 + Math.random() * 190; polvo.push({ x: g.x, y: g.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .6 + Math.random() * .9, c: '*+:.o'[i % 5] }); } return false;
  });
  const dt = Math.min(.1, (now - eLast) / 1000); polvo = polvo.filter(q => { q.l -= dt; q.vy += 150 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.l > 0) E.put(q.x, q.y, q.c, I.m_polvo + clamp(q.l * ASCII.NT | 0, 3, ASCII.NT - 1)); return q.l > 0; });
  eTexto.forEach(h => E.wipe(h[0], h[1], h[2] - h[0], h[3] - h[1]));
  E.flush();
}
/* Al pulsar la Luna cae un meteorito y deja su cráter */
con.addEventListener('click', e => {
  if (e.target.closest('a') || !suelo || String(getSelection())) return; const r = con.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, u = (x - suelo.cx) / suelo.R, v = (y - suelo.cy) / suelo.R; if (u * u + v * v > .995) return;
  const dir = Math.random() < .5 ? -1 : 1; golpes.push({ x, y, dx: dir * (120 + Math.random() * 220), dy: 260 + Math.random() * 160, r: 16 + Math.random() * 26, t0: calm ? 0 : performance.now() }); if (calm) { drawContacto(1000); drawContacto(1001); }
});
try {
  const reloj = new Intl.DateTimeFormat(tx('es-ES', 'en-GB'), { hour: '2-digit', minute: '2-digit', timeZone: LUGAR.z }), pon = () => { const t = `${LUGAR.n}, ${reloj.format(new Date())}`; if (hora.textContent !== t) hora.textContent = t; };
  pon(); setInterval(pon, 1000);
} catch (e) { } // una zona horaria mal escrita solo deja la Tierra sin hora
$('#luna-pista').textContent = tactil ? tx('Toca la Luna', 'Tap the Moon') : tx('Haz clic en la Luna', 'Click the Moon');

/* ====== PARA CURIOSOS ====== */
/* Al escribir «vaca» en la portada, o al soltarla desde el panel secreto (#vaca), pasa el ovni con la vaca al volante */
let tecleado = '';
function sueltaVaca() { const va = () => { scrollTo(0, 0); OVNI.vuela(hero, { calm, en: EN }); }; if (window.OVNI) return va(); const s = document.createElement('script'); s.src = 'assets/ovni.js'; s.onload = va; document.head.appendChild(s); }
addEventListener('keydown', e => { if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return; tecleado = (tecleado + e.key.toLowerCase()).slice(-4); if (tecleado === 'vaca' || tecleado === 'ovni') sueltaVaca(); });
if (location.hash === '#vaca') { try { history.replaceState(null, '', location.pathname); } catch (e) { } setTimeout(sueltaVaca, 1500); }
if (window.console) console.log('%c' + `
              _         _
  __   ___.--'_\`.     .'_\`--.___   __
 ( _\`.'. -   'o\` )   ( 'o\`   - .\`.'_ )
 _\\.'_'      _.-'     \`-._      \`_\`./_
( \\\`. )    //\\\`         '/\\\\    ( .'/ )
 \\_\`-'\`---'\\\\__,       ,__//\`---'\`-'_/
  \\\`        \`-\\         /-'        '/
   \`                               '` + '\n\n%c' + tx(`Croac. ¿Qué haces aquí?

Si has venido a ver cómo está hecha la web, adelante: HTML, CSS y JavaScript, sin librerías.
Si buscas lo que no se ve, empieza por /robots.txt.
Y guárdate esto para luego: el segundo planeta tiene dientes y no muerde.`, `Ribbit. What are you doing here?

If you came to see how this site is made, go ahead: HTML, CSS and JavaScript, no libraries.
If you are after what does not show, start with /robots.txt (it is in Spanish, but the robots do not mind).
And keep this for later: the second planet has teeth and does not bite.`), 'font:12px/1.15 monospace;color:#3fa866', 'font:14px/1.6 system-ui,sans-serif');

/* ====== ARRANQUE ====== */
const barra = $('#barra'), links = $$('.barra nav a[href^="#"]');
function navUpd() {
  const fija = scrollY > hero.offsetHeight - 90, orbe = $('.orbe'); barra.classList.toggle('fija', fija); if (orbe) orbe.classList.toggle('fija', fija); let c = null;
  links.forEach(a => { if ($(a.getAttribute('href')).getBoundingClientRect().top < innerHeight * .3) c = a; });
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 8) c = links[links.length - 1];
  links.forEach(a => a === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); elige(); eligeProyecto();
}
/* Al cambiar de idioma se sigue en la misma sección, y los apuntes recuerdan a qué portada volver */
try { localStorage.setItem('idioma', EN ? 'en' : 'es'); } catch (e) { }
document.addEventListener('click', e => { const l = e.target.closest && e.target.closest('.idioma'), c = links.filter(a => a.hasAttribute('aria-current'))[0]; if (l) l.hash = c && scrollY > 40 ? c.hash : ''; }, true);
function recolor() { repinta = true; tiñe(); tiñeSoles(); const p = ASCII.palette(); [G, V, E, GX.G].concat(MINI).forEach(g => g.colors(p)); drawContacto(performance.now()); drawGalaxia(performance.now()); }
function fitTodo() { V.fit(); MINI.forEach(v => v.fit()); fitGalaxia(); fitContacto(); }
function loop(now) { if (!document.hidden) { stepDiag(now); if (eVis && !calm && now - eLast > Math.max(60, eCoste * 3)) { const a = performance.now(); drawContacto(now); eLast = now; eCoste += (performance.now() - a - eCoste) * .2; }
  if (g3.vis && !calm && now - g3.ultimo > Math.max(31, g3.coste * 3)) { const a = performance.now(); drawGalaxia(now); g3.coste += (performance.now() - a - g3.coste) * .1; } } requestAnimationFrame(loop); }
addEventListener('scroll', navUpd, { passive: true });
new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-modo'] });
const mira = (el, fn) => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting)).observe(el);
mira(hero, v => { heroVis = v; }); mira(con, v => { eVis = v; }); mira(gal, v => { g3.vis = v; }); ESQ.forEach(d => mira(d.pre, v => { d.vis = v; }));
let rw = innerWidth, espera = 0;
addEventListener('resize', () => { if (innerWidth === rw && tactil) return; rw = innerWidth; clearTimeout(espera); espera = setTimeout(() => { unfocus(); cam.o = null; cam.q = 0; P.forEach(p => { p.lw = 0; }); layout(); fitTodo(); drawContacto(performance.now()); }, 120); });
ASCII.ready.then(() => {
  layout(); tiñe(); tiñeSoles(); G.colors(ASCII.palette()); BOTON.forEach(b => b.B.colors(ASCII.palette(true))); navUpd(); hero.classList.add('lista'); born = last = performance.now(); requestAnimationFrame(frame);
  /* lo que queda más abajo se prepara por partes, cuando el navegador está libre */
  const monta = v => () => { v.colors(ASCII.palette()); v.fit(); }, partes = [() => { fitGalaxia(); GX.G.colors(ASCII.palette()); GX.prepara(pronto, () => { gal.classList.add('lista'); drawGalaxia(performance.now()); }); }, monta(V)].concat(MINI.map(monta), () => { fitContacto(); E.colors(ASCII.palette()); drawContacto(performance.now()); }, () => requestAnimationFrame(loop));
  const pronto = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 50 }) : f => setTimeout(f, 12);
  const libre = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 700 }) : f => setTimeout(f, 80), sigue = () => { const f = partes.shift(); if (f) { f(); libre(sigue); } }; libre(sigue);
});
