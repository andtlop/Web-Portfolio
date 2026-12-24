/* El ovni con la vaca al volante y su dueño, que se queda en tierra. Solo se carga cuando hace falta: al soltar a la vaca, en el panel
   secreto y en la página 404. Los dibujos van en puntos, tal cual: para cambiarlos se pega otro encima. El extraterrestre es de STATlover12 */
(() => {
  'use strict';
  const NAVE = `
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣠⠤⠶⣷⠲⠤⣄⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣤⠞⢉⠀⠀⠀⠿⠦⠤⢦⣍⠲⣄
⠀⠀⠀⠀⠀⠀⠀⠀⠀⣠⡤⣤⡞⢡⡶⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⢧
⠀⢀⣤⠴⠒⣾⠿⢟⠛⠻⣿⡿⣭⠿⠁⢰⠰⠀⠀⠀⠄⣄⣀⡀⠀⠀⠘⣇
⢰⣿⣿⣦⡀⠙⠛⠋⠀⠀⠉⠻⠿⢷⣦⣿⣤⣤⣤⣤⣀⣈⠉⠛⠽⣆⡒⣿⣯⣷⣄
⠀⠻⣍⠻⠿⣿⣦⣄⡀⢠⣾⠑⡆⠀⠈⠉⠛⠛⢿⡿⠿⠿⢿⣿⣿⣿⣿⠟⠉⠉⢿⣟⢲⢦⣀
⠀⠀⠈⠙⠲⢤⣈⠉⠛⠷⢿⣏⣀⡀⠀⠀⠀⢰⣏⣳⠀⠀⠀⠀⠀⣸⣓⣦⠀⠀⠈⠛⠟⠃⣈⣷⡀
⠀⠀⠀⠀⠀⠈⢿⣙⡓⣶⣤⣤⣀⡀⠀⠀⠀⠈⠛⠁⠀⠀⠀⠀⠀⠹⣿⣯⣤⣶⣶⣶⣿⠘⡿⢸⡿
⠀⠀⠀⠀⠀⠀⠀⠙⠻⣿⡛⠻⢿⣯⣽⣷⣶⣶⣤⣤⣤⣤⣄⣀⣀⢀⣀⢀⣀⣈⣥⡤⠶⠗⠛⠋
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠓⠲⣬⣍⣉⡉⠙⠛⠛⠛⠉⠙⠉⠙⠉⣹⣿⠿⠛⠁
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡼⠃⠀⠀⠉⠉⠉⠻⡗⠒⠒⠚⠋⠉⠁`, DUEÑO = `
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⡀⠀⠀⠀⠀⠀⠄
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⡿⠇⠀⠀⠀⠀⢻⡄
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡇⠀⠀⠀⠀⡸⣞⡇
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⠃⠀⠀⠀⢀⣧⢿⣽⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⢴⣿⠆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⠀⠀⠀⠀⣼⣞⡿⣞⡅
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠓⢤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣾⠀⠀⠀⣰⣟⢾⣽⢫⡿
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⢦⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣿⣠⢤⣶⡻⣞⣿⣺⢯⣽⣳⡀
⠀⠀⠀⠀⠀⠀⠀⠀⢠⣄⡀⠀⠀⠀⠀⠙⢦⡀⠀⠀⠀⠀⣀⣠⣤⣿⣽⣻⢾⣽⣷⣾⣽⣻⣞⣷⣳⡄
⠀⠀⠀⠀⠀⠀⠀⠀⠈⢻⣿⣶⣄⡀⠀⠀⠀⣉⣲⣴⢶⣞⡿⣽⣞⡷⣯⢿⡽⣞⣿⠟⠋⠁⠉⠈⠳⣟⣆
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢻⣿⣿⣿⣿⢶⣾⣿⡽⣯⣟⡾⣽⡷⣯⣟⡽⡾⣽⡯⠁⠀⠀⠀⠀⠀⠀⢮⣭⣦⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⢞⣿⣿⢯⡿⣿⣯⣟⣷⣯⢿⣳⣟⡷⣽⣼⣻⣽⠀⠀⠀⠀⠀⠀⠀⢀⣼⡯⡗⠋⠤
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢾⣿⣿⣯⣽⣾⣿⣾⣗⡿⣯⡷⣯⣟⡷⣞⣼⣿⣀⠀⠀⠀⠀⢀⣠⡿⣏⡗⠈⠐⠈⠅
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣼⠛⠏⠉⠉⠽⢟⢿⣿⣿⣿⣿⣷⣻⢾⡽⣞⡷⠄⡹⣶⢿⣻⢿⣻⡽⢯⣼⢦⠶⠁⠈
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣸⣯⠇⠀⠀⠀⠀⠀⠁⣽⣿⣿⣿⣷⣯⣿⣽⣛⡦⠀⠀⢩⣿⣹⢯⣷⢻⣟⠺⢣⡖⣘⠤⠓
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢈⣿⡃⠁⠀⠀⠀⢀⣤⣾⣟⢿⣻⣿⣿⣟⡾⣽⡳⠄⠎⢳⣯⢯⣟⡾⢯⣞⣯⣓⠉⢀⠀⠀⡄⢢⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣸⣷⣷⣶⣳⣶⣺⣿⣿⣳⢯⣟⣿⣿⣳⢯⠛⠅⠃⠀⠀⣴⣿⡿⣬⢶⠾⠙⣊⣥⠾⡒⠊⢁⢠⠣⣌
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢺⡽⣾⡽⣯⣟⣿⡿⣯⣿⣿⣾⢿⣿⠳⢏⣈⢠⠀⠀⣰⢿⡿⣽⣉⡶⠌⠋⠉⣀⡀⠁⠀⠀⠀⣘⡐⣂
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⣽⣳⣟⣳⣟⣾⣽⣿⣿⣿⣿⣿⣦⣜⡻⡽⠆⠧⣴⡟⣯⢟⡳⣭⠲⠄⠐⠀⠀⠀⠈⠁⠉⠑⢊⡕⢃⠄
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠹⣿⣾⣿⣯⣿⣾⣿⣿⣿⣿⣿⣿⣿⣿⣾⢧⠀⠹⠾⡵⡞⡽⢢⣃⠐⠀⠀⠄⡐⠀⠀⠀⡘⢦⠘⣌
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠐⠹⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢯⡏⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⠒⡈⠀⡀⠄⡑⠢⣉⠴⣈⣆
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⠻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢯⣏⡴⣶⣵⣢⢤⢠⡀⡄⢠⠐⡰⢌⡱⠀⡁⡀⠆⡥⠆⡥⣛⡽⣾
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡀⠔⠉⠀⠀⢽⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣼⣻⢷⣯⡽⣞⣷⣻⡼⣡⢋⡔⠣⠜⡐⢐⠠⡓⣤⣙⣲⣽⣻⢷
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⡿⣽⣞⣷⣻⡴⣣⢜⡱⣊⡕⣊⠠⡙⡰⣭⢷⣯⣿⢿`;
  /* La vaca, de frente: h cuernos, e orejas, i por dentro, w blanco, k mancha, o ojo, l brillo, p morro, n nariz, m boca */
  const VACA = [
    '......h...........h......',
    '.....hh...........hh.....',
    '.....hhh.........hhh.....',
    '......hhh.wwwww.hhh......',
    '.......hwwwwwwwkkkh......',
    '.......wwwwwwwkkkkk......',
    '.eeee.wwwwwwwwkkkkkk.eeee',
    'eeiiewwwwwwwwwkkkkkkkeiie',
    '.eeieww@@@wwwwkkk@@@keie.',
    '...eeww@@@wwwwkkk@@@kee..',
    '.....ww@@@wwwwkkk@@@k....',
    '......wwwwwwwwwkkkkk.....',
    '......wwwwwwwwwwkkkw.....',
    '.....pppppppppppppppp....',
    '....pppppppppppppppppp...',
    '....pppnnpppppppnnpppp...',
    '....pppnnpppppppnnpppp...',
    '....pppppppppppppppppp...',
    '.....ppppppmmmmmppppp....',
    '......ppppppppppppp......'
  ];
  const TAU = Math.PI * 2, BITS = [[0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 8], [1, 1, 16], [1, 2, 32], [0, 3, 64], [1, 3, 128]];
  const matriz = t => { const L = t.replace(/^\n/, '').split('\n'), w = Math.max.apply(null, L.map(l => l.length)) * 2, m = L.reduce(a => a.concat([0, 1, 2, 3].map(() => new Uint8Array(w))), []); L.forEach((l, r) => { for (let c = 0; c < l.length; c++) { const v = l.charCodeAt(c) - 0x2800; if (v > 0 && v < 256) BITS.forEach(b => { if (v & b[2]) m[r * 4 + b[1]][c * 2 + b[0]] = 1; }); } }); return m; };
  /* Lo que queda encerrado por los puntos: se rellena para que no se vea a través */
  function dentro(m, abierto) {
    const h = m.length, w = m[0].length, muro = m.map((f, y) => Array.from(f, (v, x) => { for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (m[y + b] && m[y + b][x + a]) return 1; return 0; })), fuera = m.map(() => new Uint8Array(w)), pila = [];
    const mete = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h && !muro[y][x] && !fuera[y][x]) { fuera[y][x] = 1; pila.push(x, y); } };
    for (let x = 0; x < w; x++) { mete(x, 0); if (!abierto) mete(x, h - 1); } for (let y = 0; y < h; y++) { mete(0, y); if (!abierto) mete(w - 1, y); }
    while (pila.length) { const y = pila.pop(), x = pila.pop(); mete(x + 1, y); mete(x - 1, y); mete(x, y + 1); mete(x, y - 1); }
    return fuera;
  }
  const claro = () => document.documentElement.getAttribute('data-modo') === 'light';
  const COL = { h: '#c5d0e4', e: '#e4eaf5', i: '#f0a5b5', w: '#f4f7fd', k: '#41506e', p: '#f0a5b5', n: '#a4506a', m: '#a4506a', o: '#0a1020', l: '#ffffff' };
  const LUCES = [[13.5, 15.5, 2.2], [22.5, 23.2, 2.6], [36.6, 26.6, 2.6], [54, 26.2, 2.8], [64.6, 23.6, 2.2], [70, 29.4, 1.8]], TINTES = ['#ffd166', '#4fd8bf', '#f58aa6', '#86b6f7'];

  /* ---- La nave. W y H van en puntos; ALTO es lo que sobresale la cúpula por encima del dibujo original ---- */
  const N = matriz(NAVE).slice(0, 44), ALTO = 13, W = 74, H = N.length + ALTO, CUP = { x: 39, y: 18, rx: 17, ry: 29, g: .1 };
  for (let y = 0; y < 20; y++) for (let x = 22; x < 57; x++) { const base = 16.2 + (x - 24) * .1; if (N[y][x] && y < base + (x > 26 && x < 52 ? 1.4 : -.4) && !(x < 25 && y > 9) && !(x > 53 && y > 14)) N[y][x] = 0; } // fuera la cúpula vieja y sus reflejos
  function punto(c, x, y, s, r) { c.moveTo((x + .5) * s + r, (y + .5) * s); c.arc((x + .5) * s, (y + .5) * s, r, 0, TAU); }
  function casco(s, dpr) { // lo que no se mueve, en un lienzo aparte
    const c = document.createElement('canvas'); c.width = Math.ceil(W * s * dpr); c.height = Math.ceil(H * s * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, ALTO * s * dpr);
    g.fillStyle = '#0a1122'; g.beginPath(); g.ellipse(36.4 * s, 25.5 * s, 35.4 * s, 13.6 * s, .16, 0, TAU); g.fill();
    g.fillStyle = '#14223f'; g.beginPath(); g.ellipse((CUP.x + .5) * s, CUP.y * s, CUP.rx * s, CUP.ry * s, CUP.g, Math.PI, TAU); g.fill();
    const tono = ['#dfe8fa', '#c3d1ec', '#a3b6da', '#8399c3', '#677ea9'];
    tono.forEach((t, k) => { g.fillStyle = t; g.beginPath(); N.forEach((f, y) => { f.forEach((v, x) => { if (v && Math.min(4, Math.max(0, (y - x * .12 - 8) / 6 | 0)) === k) punto(g, x, y, s, s * .43); }); }); g.fill(); });
    return c;
  }
  function cupula(g, s) { // el cristal, por encima de la vaca
    g.fillStyle = '#9cc4ff'; g.beginPath(); let ux = 99, uy = 99;
    for (let a = Math.PI; a <= TAU; a += .02) { const ex = Math.cos(a) * CUP.rx, ey = Math.sin(a) * CUP.ry, x = Math.round(CUP.x + ex * Math.cos(CUP.g) - ey * Math.sin(CUP.g)), y = Math.round(CUP.y + ex * Math.sin(CUP.g) + ey * Math.cos(CUP.g)); if (x !== ux || y !== uy) { punto(g, x, y, s, s * .43); ux = x; uy = y; } } g.fill();
    g.fillStyle = 'rgba(220,235,255,.75)'; g.beginPath(); [[27, -1], [28, -3], [29, -5], [30, -6], [28, -2], [29, -4]].forEach(p => punto(g, p[0], p[1], s, s * .4)); g.fill();
  }
  function vaca(g, s, t, giro) { // parpadea, rumia y mueve las orejas
    const rumia = Math.sin(t * 7) > .2 ? 1 : 0, ojos = (t % 3.1) > 2.96, X = 26 + Math.round(giro * 1.5), Y = -7, capas = {}, mete = (k, x, y) => (capas[k] = capas[k] || []).push(x, y);
    const oreja = (t % 2.3) > 2.1 ? 1 : 0;
    VACA.forEach((f, y) => { for (let x = 0; x < f.length; x++) { let k = f[x], dx = 0, dy = 0; if (k === '.') continue; if (k === '@') { const der = x > 12, ax = der ? x - 17 : x - 7, ay = y - 8; k = ojos ? (ay === 1 ? 'o' : der ? 'k' : 'w') : der ? (ax + ay * 3 === 0 || (ax < 1 && ay < 3) || ay === 0 ? 'l' : 'o') : (ax === 0 && ay === 0 ? 'l' : 'o'); if (ojos && der && ay === 1) k = 'l'; } if (/[pnm]/.test(k)) dx = rumia; if (/[ei]/.test(k)) dy = oreja; mete(k, X + x + dx, Y + y + dy); } });
    Object.keys(capas).forEach(k => { g.fillStyle = COL[k]; g.beginPath(); for (let i = 0; i < capas[k].length; i += 2) punto(g, capas[k][i], capas[k][i + 1], s, s * .47); g.fill(); });
    /* el volante y las pezuñas */
    g.fillStyle = '#ffd166'; g.beginPath(); for (let a = 0; a < 34; a++) { const q = a / 34 * TAU, x = 38.5 + Math.cos(q) * 8.5, y = 15.6 + Math.sin(q) * 2.9; punto(g, x, y + (x - 38.5) * .1, s, s * .42); } g.fill();
    const m = Math.sin(t * 2.4) * 1.6 + giro * 2; [[29.5, 15 - m], [45.5, 16.4 + m]].forEach((p, i) => { g.fillStyle = COL.w; g.beginPath(); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) if (y > 1) punto(g, p[0] + x, p[1] + y, s, s * .47); g.fill(); g.fillStyle = '#93a3c4'; g.beginPath(); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) punto(g, p[0] + x, p[1] + y, s, s * .47); g.fill(); });
  }
  function nave(g, s, t, giro, rayo) {
    if (rayo > 0) {
      const a = g.createLinearGradient(0, 40 * s, 0, 92 * s); a.addColorStop(0, `rgba(255,214,102,${.42 * rayo})`); a.addColorStop(1, 'rgba(255,214,102,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(27 * s, 38 * s); g.lineTo(41 * s, 41 * s); g.lineTo(52 * s, 92 * s); g.lineTo(2 * s, 92 * s); g.closePath(); g.fill();
      g.fillStyle = '#4fd8bf'; g.font = `700 ${Math.max(9, s * 2.9)}px "B612 Mono",monospace`; g.textAlign = 'center'; for (let i = 0; i < 9; i++) { const q = (t * .42 + i * .37) % 1, y = 90 - q * 46, x = 30 + (((i * 7.3) % 1 + (i * .618) % 1) % 1 - .5) * (8 + (y - 40) * .7) + Math.sin(t * 3 + i) * 1.2; g.globalAlpha = rayo * Math.min(1, q * 6, (1 - q) * 5); g.fillText(['\\|/', '"', ',', '\\|', '|/'][i % 5], x * s, y * s); } g.globalAlpha = 1;
    }
    LUCES.forEach((l, i) => { const f = (t * 3 + i * .5) % 3, on = f < 1.2, c = TINTES[(i + (t * 1.3 | 0)) % 4]; if (!on) return; const b = g.createRadialGradient(l[0] * s, l[1] * s, 0, l[0] * s, l[1] * s, l[2] * s * 3.4); b.addColorStop(0, c); b.addColorStop(.22, c); b.addColorStop(.3, c + '66'); b.addColorStop(1, c + '00'); g.fillStyle = b; g.beginPath(); g.arc(l[0] * s, l[1] * s, l[2] * s * 3.4, 0, TAU); g.fill(); });
    g.save(); g.beginPath(); g.ellipse((CUP.x + .5) * s, (CUP.y + 1) * s, CUP.rx * s, CUP.ry * s, CUP.g, Math.PI, TAU); g.lineTo(58 * s, 23.2 * s); g.lineTo(23 * s, 17.4 * s); g.closePath(); g.clip(); vaca(g, s, t, giro); g.restore(); cupula(g, s);
  }

  /* ---- Bocadillos, como los de los .txt ---- */
  function globo(texto) { // el pico va a la derecha, hacia quien habla
    const n = texto.length + 6, p = document.createElement('pre'), f = document.createElement('span'), k = n - 9, r = (c, v) => c.repeat(v); f.textContent = ` .${r('-', n - 2)}. \n(   ${texto}   )\n '${r('-', k)}.  .${r('-', n - 6 - k)}' `; f.style.background = 'var(--bg)'; p.append(f, `\n${r(' ', k + 3)}\\ |\n${r(' ', k + 4)}\\|`);
    Object.assign(p.style, { position: 'absolute', left: 0, top: 0, margin: 0, font: '700 13px/1.2 "B612 Mono",monospace', whiteSpace: 'pre', color: 'var(--fg)', opacity: 0, transition: 'opacity .25s' }); return p;
  }
  const caja = (padre, z, fijo) => { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.className = 'secreto'; Object.assign(d.style, { position: fijo ? 'fixed' : 'absolute', zIndex: z, left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden', pointerEvents: 'none' }); padre.appendChild(d); return d; };
  const lienzo = (w, h) => { const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), g = c.getContext('2d'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); Object.assign(c.style, { position: 'absolute', left: 0, top: 0, width: w + 'px', height: h + 'px', willChange: 'transform' }); return { c, g, dpr }; };

  /* ---- El vuelo: [segundo, x, y, tamaño], en partes del ancho y del alto ---- */
  const RUTA = [[0, 1.3, .1, .75], [2.3, .73, .34, 1], [5.4, .71, .36, 1], [8, .27, .42, 1.12], [11, .29, .4, 1.1], [12.6, .6, .22, .85], [13.9, -.4, -.25, .5]], FIN = 13.9;
  const en = t => { let i = 0; while (i < RUTA.length - 2 && t > RUTA[i + 1][0]) i++; const a = RUTA[i], b = RUTA[i + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), q = i === RUTA.length - 2 ? f * f : i ? f * f * (3 - 2 * f) : 1 - Math.pow(1 - f, 3); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * q); };
  function vuela(padre, op) {
    if (padre.querySelector('.secreto')) return; op = op || {}; const d = caja(padre, 9), w = d.clientWidth, h = d.clientHeight, s = Math.max(2.7, Math.min(5, w / 250, h / 150)), aw = W * s, ah = (N.length + ALTO + 50) * s, L = lienzo(aw, ah), base = casco(s, L.dpr), g = L.g, muu = globo(op.en ? 'Moo' : 'Muuu'); d.append(L.c, muu);
    const pinta = (t, giro, rayo) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L.c.width, L.c.height); g.setTransform(L.dpr, 0, 0, L.dpr, 0, ALTO * s * L.dpr); g.drawImage(base, 0, 0, base.width, base.height, 0, -ALTO * s, base.width / L.dpr, base.height / L.dpr); nave(g, s, t, giro, rayo); };
    const pon = (x, y, e, r) => { L.c.style.transform = `translate(${x * w - aw / 2}px,${y * h - ah * .3}px) rotate(${r}rad) scale(${e})`; muu.style.transform = `translate(${Math.max(6, x * w - 13 * s * e - muu.offsetWidth)}px,${Math.max(6, y * h - ah * .3 + 13 * s * (1 - e) - 26)}px)`; };
    if (op.calm) { pon(.5, .3, 1, 0); pinta(1, 0, 0); muu.style.opacity = 1; setTimeout(() => { padre.removeChild(d); asoma(padre, op); }, 6000); return; }
    const t0 = performance.now() - (op.desde || 0) * 1000; let ux = en(op.desde || 0)[0], giro = 0, ultimo = -1; const paso = now => {
      const t = (now - t0) / 1000; if (t > FIN) { padre.removeChild(d); asoma(padre, op); return; }
      const p = en(t), v = (p[0] - ux) * w; ux = p[0]; giro += (Math.max(-1, Math.min(1, v / 9)) - giro) * .12; pon(p[0], p[1] + Math.sin(t * 2.6) * .012, p[2], giro * .22 + Math.sin(t * 1.9) * .03); muu.style.opacity = (t > 2.7 && t < 5) || (t > 8.6 && t < 10.6) ? 1 : 0;
      if (t - ultimo > .05) { ultimo = t; pinta(t, giro, Math.max(0, Math.min(1, (t - 7.6) * 2, (11.2 - t) * 2))); } requestAnimationFrame(paso);
    }; requestAnimationFrame(paso);
  }

  /* ---- El dueño del ovni ---- */
  const A = matriz(DUEÑO), HUECO = dentro(A, true), AW = A[0].length, AH = A.length;
  function dueño(g, s, ver, fondo) { // ver: de 0 a 1, los puntos que ya han llegado
    if (fondo) { g.fillStyle = fondo; g.beginPath(); HUECO.forEach((f, y) => { let x0 = -1; for (let x = 0; x <= AW; x++) { const d = x < AW && !f[x]; if (d && x0 < 0) x0 = x; if (!d && x0 >= 0) { g.rect(x0 * s, y * s, (x - x0) * s, s + .5); x0 = -1; } } }); g.fill(); }
    const tonos = claro() ? ['#0a6f62', '#0d8b7a', '#12a08d'] : ['#2fb7a0', '#4fd8bf', '#a4f3e2']; tonos.forEach((c, k) => { g.fillStyle = c; g.beginPath(); A.forEach((f, y) => { for (let x = 0; x < AW; x++) { const r = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; if (f[x] && r <= ver && (r * 7.7 % 1 * 3 | 0) === k) punto(g, x, y, s, s * .45); } }); g.fill(); });
  }
  function asoma(padre, op) { // sale por la esquina de abajo a la derecha, pregunta y se va
    if (padre.querySelector('.secreto')) return; op = op || {}; const d = caja(padre, 9, op.fijo), w = d.clientWidth, h = d.clientHeight, s = Math.max(2.4, Math.min(4, w / 300, h / 190)), L = lienzo(AW * s, AH * s), b = globo(op.texto || (op.en ? 'Has anyone seen my ship?' : '¿Alguien ha visto mi nave?')); d.append(L.c, b); L.g.scale(L.dpr, L.dpr); dueño(L.g, s, 1, getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#05080f');
    const c = L.c, sitio = (y, tr) => { c.style.transition = tr; c.style.transform = `translate(${w - AW * s}px,${y}px)`; }; sitio(h + 10, 'none'); b.style.transform = `translate(${Math.max(6, w - AW * s * .74 - b.offsetWidth)}px,${Math.max(6, h - AH * s * .98 - 20)}px)`;
    const fuera = () => { if (d.parentNode) padre.removeChild(d); }; if (op.calm) { sitio(h - AH * s, 'none'); b.style.opacity = 1; if (!op.queda) setTimeout(fuera, 6000); return; }
    c.getBoundingClientRect(); sitio(h - AH * s, 'transform .9s cubic-bezier(.2,.8,.3,1)'); setTimeout(() => { b.style.opacity = 1; }, 900); if (op.queda) return; setTimeout(() => { b.style.opacity = 0; sitio(h + 10, 'transform .6s cubic-bezier(.6,0,.9,.4)'); }, 5600); setTimeout(fuera, 6400);
  }
  /* En el monitor del panel llega con interferencias. Devuelve la función que corta la llamada */
  function llama(padre, op) {
    op = op || {}; const w = padre.clientWidth, h = padre.clientHeight, s = Math.min(w / AW, h / AH), L = lienzo(AW * s, AH * s), g = L.g; L.c.className = 'secreto'; L.c.style.left = (w - AW * s) / 2 + 'px'; L.c.style.top = h - AH * s + 'px'; padre.appendChild(L.c); let vive = true; const t0 = performance.now(), pinta = v => { g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); g.clearRect(0, 0, AW * s, AH * s); dueño(g, s, v); };
    if (op.calm) pinta(1); else { let u = 0; const paso = now => { if (!vive) return; const t = (now - t0) / 1000; if (now - u > 60) { u = now; const ruido = Math.random() < .08 ? .25 : 0; pinta(Math.min(1, t / 1.1) - ruido); L.c.style.transform = `translateX(${ruido ? (Math.random() - .5) * 14 : 0}px)`; } requestAnimationFrame(paso); }; requestAnimationFrame(paso); }
    return () => { vive = false; if (L.c.parentNode) L.c.parentNode.removeChild(L.c); };
  }
  window.OVNI = { vuela, asoma, llama };
})();
