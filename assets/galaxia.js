/* La galaxia de los proyectos: una espiral vista de lado, hecha con letras. Cada proyecto es un sol en uno de sus brazos.
   Usa el motor de ascii.js. Lo que se ve de cada proyecto y lo que pasa al señalarlo está en portada.js. */
window.Galaxia = (() => {
  'use strict';
  const { noise, hash, clamp, q8, glifo, giro2, NT } = ASCII, TAU = Math.PI * 2, SX = [.25, .75, .25, .75, .25, .75], SY = [1 / 6, 1 / 6, .5, .5, 5 / 6, 5 / 6];
  /* NR x NA: tamaño del mapa, en radios y en ángulos. ABRE: cuánto se abren los brazos. LEJOS: distancia de la cámara */
  const NR = 128, NA = 1024, BORDE = 1.14, ABRE = .36, LEJOS = 3.3, NUCLEO = 0, BRAZO = 1, BRUMA = 2, NEBULA = 3, MATS = ['nucleo', 'brazo', 'bruma', 'nebula'];
  const luz = new Uint8Array(NR * NA), mat = new Uint8Array(NR * NA), giro = r => Math.log(r / .5) / ABRE, cae = (v, a, b) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* Una vuelta entera del mapa a la distancia r del centro */
  function vuelta(j) {
    const r = (j + .5) / NR * BORDE, g = giro(r), sale = cae(r, .1, .26) * (1 - cae(r, .72, 1.1)) * (1 - .3 * r), disco = Math.exp(-r * 3) * .5 + .1 * (1 - cae(r, .5, 1));
    for (let i = 0; i < NA; i++) {
      const u = i / NA, a = u * TAU, x = r * Math.cos(a - .5), y = r * Math.sin(a - .5);
      const p = 2 * (a - g) + (noise(u * 5, r * 6, 5) - .5) * 1.5 + (noise(u * 14, r * 15 + 30, 14) - .5) * .8, c = .5 + .5 * Math.cos(p), b = c ** 2.4, b2 = (1 - c) ** 4.5 * .55 * cae(r, .36, .5);
      const grumo = noise(u * 34, r * 26 + 9, 34) * .6 + noise(u * 80, r * 52 + 50, 80) * .4, brazo = Math.max(b, b2), polvo = (.5 + .5 * Math.cos(p - 1.05)) ** 7;
      const barra = Math.exp(-((x / .19) ** 2) - (y / .06) ** 2) * .75, centro = Math.exp(-((r / .13) ** 1.5)) * 1.15;
      let l = (brazo * sale * (.42 + 1.15 * grumo) + disco * (.6 + .8 * grumo)) * (1 - .8 * polvo * cae(r, .1, .2)) + barra + centro; const k = j * NA + i, t = r + (hash(i, j, 4) - .5) * .13;
      mat[k] = t < .2 ? NUCLEO : t < .31 && brazo < .5 ? NUCLEO : brazo * sale > .16 ? BRAZO : BRUMA; luz[k] = clamp(l, 0, 1) * 255;
    }
  }
  /* Las nubes rosas, repartidas a lo largo de los brazos */
  function nubes() {
    for (let n = 0; n < 58; n++) {
      const r = .3 + .62 * hash(n, 3), a = giro(r) + (n % 2) * Math.PI + (n % 5 === 4 ? Math.PI / 2 : 0) + (hash(n, 5) - .5) * .5, w = .012 + .022 * hash(n, 7), j0 = Math.floor((r - w * 2) / BORDE * NR), j1 = Math.ceil((r + w * 2) / BORDE * NR);
      for (let j = Math.max(0, j0); j <= Math.min(NR - 1, j1); j++) { const q = (j + .5) / NR * BORDE, m = Math.ceil(w * 2 / q / TAU * NA), c = Math.floor((a / TAU % 1 + 1) % 1 * NA); for (let i = -m; i <= m; i++) { const d = Math.hypot(q - r, i / NA * TAU * q) / w, k = j * NA + ((c + i) % NA + NA) % NA; if (d < 2) { const e = Math.exp(-d * d) * (.55 + .4 * hash(n, 9)); if (e > .14) mat[k] = NEBULA; luz[k] = Math.min(255, luz[k] + e * 190); } } }
    }
  }
  const ESTRELLAS = Array.from({ length: 240 }, (_, n) => { const r = .1 + .98 * Math.sqrt(hash(n, 11)), s = hash(n, 13) < .7; return { r, a: s ? giro(r) + (n % 2) * Math.PI + (hash(n, 15) - .5) * .7 : hash(n, 17) * TAU, m: hash(n, 19), f: hash(n, 21) * TAU }; });

  class Galaxia {
    constructor(canvas, soles) { this.G = new ASCII.Grid(canvas, 5, MATS.concat(soles), true); this.listo = false; }
    /* El mapa se calcula a ratos, sin parar la página */
    prepara(libre, fin) { let j = 0; const sigue = () => { const t = performance.now(); while (j < NR && performance.now() - t < 7) vuelta(j++); if (j < NR) return libre(sigue); nubes(); this.listo = true; fin(); }; libre(sigue); }
    resize(w, h, cw) { this.G.resize(w, h, cw); }
    /* e: { cx, cy, R sitio y tamaño, inc inclinación, pa giro en el papel, giro vuelta de la galaxia } */
    mira(e) { this.e = e; e.ci = Math.cos(e.inc); e.si = Math.sin(e.inc); e.cp = Math.cos(e.pa); e.sp = Math.sin(e.pa); }
    /* Dónde cae en la pantalla un punto del disco. El tercer valor es lo cerca que está */
    punto(r, a) { const e = this.e, x = r * Math.cos(a - e.giro), y = r * Math.sin(a - e.giro), s = LEJOS / (LEJOS - y * e.si), u = x * s, v = y * e.ci * s; return [e.cx + (u * e.cp - v * e.sp) * e.R, e.cy + (u * e.sp + v * e.cp) * e.R, s]; }
    draw(tt) {
      const G = this.G, e = this.e, dk = G.dark, I = MATS.map(m => G.idx['m_' + m]), cw = G.cw, ch = G.ch, R = e.R, mx = R * 1.24, cnt = [0, 0, 0, 0], vuelve = e.giro / TAU * NA; G.clear();
      G.box(e.cx, e.cy, mx, mx * .8, (cx, cy, i) => {
        let key = 0, sum = 0; cnt[0] = cnt[1] = cnt[2] = cnt[3] = 0;
        for (let s = 0; s < 6; s++) {
          const px = ((cx + SX[s]) * cw - e.cx) / R, py = ((cy + SY[s]) * ch - e.cy) / R, u = px * e.cp + py * e.sp, v = py * e.cp - px * e.sp, y = v * LEJOS / (e.ci * LEJOS + v * e.si), x = u * (LEJOS - y * e.si) / LEJOS, r = Math.sqrt(x * x + y * y);
          const q = u * u + v * v * 1.9; let l = q < .16 ? Math.exp(-q * 46) * .85 : 0, m = NUCLEO; // el bulbo central, que abulta por encima del disco
          if (r < BORDE) { const j = r / BORDE * NR | 0, k = j * NA + ((giro2(y, x) * NA + vuelve + 4096 * NA | 0) & NA - 1), d = luz[k] / 255; if (d > l) m = mat[k]; l = Math.min(1, l + d); }
          if (l < .045) continue; key |= q8(dk ? Math.min(1, l ** .78 * 1.12) : Math.min(1, l ** .7 * 1.05)) << 3 * s; cnt[m] += l; sum += l;
        }
        const g = key ? glifo(key) : 0; if (!g) return; let k = 0; for (let n = 1; n < 4; n++) if (cnt[n] > cnt[k]) k = n;
        const l = Math.min(1, sum / 6); G.g[i] = g; G.c[i] = I[k] + Math.round((dk ? .1 + .9 * l ** .7 : 1 - .8 * l ** .7) * (NT - 1));
      });
      const U = G.idx.ui; ESTRELLAS.forEach(s => { const p = this.punto(s.r, s.a), b = .55 + .45 * Math.sin(tt * (.5 + s.m) + s.f); const i = Math.floor(p[1] / ch) * G.cols + Math.floor(p[0] / cw), q = (G.c[i] - I[0]) % NT; if (b > .35 && !(G.g[i] && (dk ? q > 4 : q < 6))) G.put(p[0], p[1], s.m > .93 && b > .7 ? '+' : s.m > .72 ? '*' : '.', U + (b > .8 ? 3 : 2)); }); // sobre lo que ya brilla no se pone nada: parecería un agujero
    }
    /* Un sol: disco, halo y cuatro destellos en cruz. k: de 0 a 1, cuánto se enciende. A su alrededor se apaga la galaxia, para que destaque */
    sol(x, y, R, m, k, tt) {
      const G = this.G, I = G.idx['m_' + m], dk = G.dark, lim = 2.6 + 2.4 * k, foso = 1.8 + .6 * k;
      G.box(x, y, R * lim, R * lim, (cx, cy, i) => {
        let key = 0, sum = 0, cerca = 99;
        for (let s = 0; s < 6; s++) {
          const dx = ((cx + SX[s]) * G.cw - x) / R, dy = ((cy + SY[s]) * G.ch - y) / R, d = Math.sqrt(dx * dx + dy * dy), ax = Math.abs(dx), ay = Math.abs(dy); if (d < cerca) cerca = d;
          const late = .86 + .14 * Math.sin(tt * 2.1 + x), cruz = Math.max(Math.exp(-ay * 5.5) * Math.exp(-ax * (1.5 - .85 * k)), Math.exp(-ax * 5.5) * Math.exp(-ay * (1.5 - .85 * k))) * 1.5 * late, aspa = Math.exp(-Math.abs(ax - ay) * 5) * Math.exp(-d * 1.35) * 1.1 * k;
          const l = d < .8 ? 1 : Math.max(Math.exp(-(d - .8) * (2.6 - k)) * .7, cruz, aspa); if (l < .13) continue; key |= q8(Math.min(1, l ** .8 * 1.1)) << 3 * s; sum += Math.min(1, l);
        }
        const g = key ? glifo(key) : 0; if (g) { const l = sum / 6; G.g[i] = g; G.c[i] = I + Math.round((dk ? .32 + .68 * l ** .6 : .95 - .85 * l) * (NT - 1)); }
        else if (cerca < foso && hash(cx, cy, 6) < (foso - cerca) * 1.4) G.g[i] = 0;
      });
    }
    /* Reparte n soles por los brazos, a la misma distancia unos de otros. salto: por dónde empieza */
    static sitios(n, salto) { return Array.from({ length: n }, (_, i) => { const a = (i + salto) / n * TAU; let r = .5 * Math.exp(ABRE * a); while (r > .82) r *= Math.exp(-ABRE * Math.PI / 2); while (r < .465) r *= Math.exp(ABRE * Math.PI / 2); return { r, a }; }); }
  }
  return Galaxia;
})();
