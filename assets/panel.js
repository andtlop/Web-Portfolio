/* El panel secreto. La puerta se abre con cuatro planetas en orden, y las pistas están en robots.txt, humans.txt, la consola
   de la portada, la cabecera X-Vaca y security.txt. Es un juego: no hay cuentas, ni contraseñas, ni se envía nada */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), ORDEN = ['escudo', 'maquina', 'anillos', 'senal'], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ASTROS = [['escudo', 'Planeta con un escudo'], ['maquina', 'Planeta engranaje'], ['anillos', 'Planeta con anillos'], ['senal', 'Planeta con tres rayas de cobertura'], ['oceano', 'Planeta con mares y una luna'], ['red', 'Planeta dentro de un hexágono'], ['gigante', 'Planeta gigante con tres lunas'], ['datos', 'Planeta gris a franjas']];
  const puerta = $('#puerta'), dentro = $('#dentro'), dice = $('#dice'), marcas = Array.from(document.querySelectorAll('#pulsados i')), lee = k => { try { return localStorage.getItem(k) === 'si'; } catch (e) { return false; } }, guarda = (k, v) => { try { v ? localStorage.setItem(k, 'si') : localStorage.removeItem(k); } catch (e) { } };
  let van = [], fallos = 0, visores = [], registro = [], espera = false, sol = null;
  const hora = () => new Date().toLocaleTimeString('es-ES'), apunta = (t, mio) => { registro.push([hora(), t, mio]); const l = $('#log'); if (l) { l.textContent = ''; registro.slice(-9).forEach(r => { l.append(r[0] + '  '); if (r[2]) { const b = document.createElement('b'); b.textContent = r[1]; l.append(b); } else l.append(r[1]); l.append('\n'); }); } };

  /* ---- La puerta ---- */
  const FALLOS = ['Ese no es el orden.', 'Tampoco. Hay pistas repartidas por la web.', ['Tres fallos. Un servidor de verdad ya te habría echado. Pregunta en la granja: ', '../humans.txt', 'humans.txt'], 'El que lleva escudo va primero. No insistas con la fuerza bruta: son 1.680 combinaciones.', ['El tercero lleva anillos y el cuarto está en ', '../.well-known/security.txt', 'security.txt'], 'Escudo, dientes, anillos y cobertura. No lo digas por ahí.'];
  function mensaje(m) { dice.textContent = ''; if (!Array.isArray(m)) { dice.textContent = m; return; } const a = document.createElement('a'); a.href = m[1]; a.textContent = m[2]; dice.append(m[0], a, '.'); }
  function pulsa(b, astro) {
    if (espera) return; van.push(astro); b.classList.add('va'); marcas.forEach((m, i) => m.classList.toggle('si', i < van.length)); if (van.length < ORDEN.length) { dice.textContent = ''; return; }
    espera = true; if (van.join() === ORDEN.join()) { apunta('puerta abierta. Ha seguido las pistas', true); guarda('panel', true); mensaje('Adelante.'); setTimeout(abre, calm ? 0 : 700); return; }
    puerta.classList.add('mal'); mensaje(FALLOS[Math.min(fallos++, FALLOS.length - 1)]); apunta('combinación incorrecta'); setTimeout(() => { van = []; espera = false; puerta.classList.remove('mal'); marcas.forEach(m => m.classList.remove('si')); Array.from($('#planetas').children).forEach(x => x.classList.remove('va')); }, 700);
  }
  function monta() {
    const caja = $('#planetas'); caja.textContent = ''; const orden = ASTROS.map(a => [Math.random(), a]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    visores = orden.map(a => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.setAttribute('aria-label', a[1]); b.appendChild(c); caja.appendChild(b); b.onclick = () => pulsa(b, a[0]); return ASCII.visor(c, a[0], 64, { fps: 16 }); });
    ASCII.ready.then(() => { const p = ASCII.palette(); visores.forEach(v => { v.colors(p); v.fit(); }); });
  }
  let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => visores.forEach(v => v.fit()), 120); });

  /* ---- Dentro ---- */
  const viernes = () => new Date().getDay() === 5, suelta = lee('vaca'), SERVICIOS = [['sol.service', 1, 'Encendido desde hace 4.600 millones de años'], ['luna.service', 1, 'Aguanta un meteorito por cada clic'], suelta ? ['vaca.service', 1, 'Al volante del ovni, y sin carné'] : ['vaca.service', 0, 'Abducida. Hay pruebas en humans.txt'], suelta ? ['ovni.service', 0, 'Robado por una vaca'] : ['ovni.service', 1, 'Parado encima de la granja'], ['cafe.timer', 0, 'Se activa a las 8:00. Falla los lunes'], ['documentacion.service', 1, 'Está escrita. Sí, de verdad']];
  const noche = document.createElement('div'); noche.id = 'noche'; noche.setAttribute('role', 'status'); document.body.appendChild(noche); let ocupado = false;
  const conOvni = f => { if (window.OVNI) return f(OVNI); const s = document.createElement('script'); s.src = '../assets/ovni.js'; s.onload = () => f(OVNI); document.head.appendChild(s); };
  const MANDOS = [
    ['Apagar el Sol', () => { if (ocupado) return; ocupado = true; apunta('orden: apagar el Sol', true); noche.textContent = ''; sol.set('luna'); setTimeout(() => noche.classList.add('si'), 900); setTimeout(() => { noche.textContent = '¿Hola?'; }, 2200); setTimeout(() => { noche.classList.remove('si'); sol.set('sol'); ocupado = false; apunta('sol.service se ha vuelto a encender solo (Restart=always)'); }, 3900); }],
    ['Borrar producción', () => { if (ocupado) return; ocupado = true; apunta('orden: borrar producción', true); let n = 0; const fila = registro.length; registro.push([hora(), '', false]); const paso = () => { n += 1; registro[fila][1] = 'borrando [' + '#'.repeat(n) + '.'.repeat(20 - n) + '] ' + n * 5 + ' %'; pinta(); if (n < 19) setTimeout(paso, calm ? 0 : 110); else setTimeout(() => { ocupado = false; apunta(viernes() ? 'cancelado: es viernes, y los viernes no se toca producción' : 'cancelado: la copia de seguridad la ha restaurado antes de acabar'); }, 900); }; paso(); }],
    ['Llamar al extraterrestre', () => { if (ocupado) return; ocupado = true; apunta('orden: llamar al dueño del ovni', true); conOvni(o => { const m = $('#monitor'), cuelga = (m.classList.add('llamada'), o.llama(m, { calm })); setTimeout(() => apunta('extraterrestre: miau'), 1300); setTimeout(() => apunta(suelta ? 'traducción: ¿alguien ha visto mi nave?' : 'traducción: la vaca ya sabe conducir, no es culpa mía'), 2900); setTimeout(() => { cuelga(); m.classList.remove('llamada'); ocupado = false; apunta('ha colgado. Había una caja'); }, 7000); }); }],
    ['Soltar a la vaca', () => { if (ocupado) return; ocupado = true; apunta('orden: soltar a la vaca', true); guarda('vaca', true); setTimeout(() => apunta('vaca.service: se ha puesto al volante'), 600); setTimeout(() => { location.href = '../index.html#vaca'; }, 1700); }],
    ['Cerrar la puerta al salir', () => { guarda('panel', false); guarda('vaca', false); location.reload(); }]
  ];
  const pinta = () => { const u = registro.pop(); apunta(u[1], u[2]); };
  function abre() {
    puerta.hidden = true; dentro.hidden = false; document.title = 'Panel de administración'; visores = []; scrollTo(0, 0);
    dentro.innerHTML = `<div class="mesa"><div><h1 tabindex="-1">Panel de administración</h1><p class="cinta"><strong>ZONA RESTRINGIDA</strong></p><p>Zona súper duper mega híper secreta. Cuidado con lo que haces, aunque no salga de tu navegador. <span lang="en">Static page rules.</span></p>
      <h2>Servicios</h2><table class="estado"><tbody>${SERVICIOS.map(s => `<tr><td><code>${s[0]}</code></td><td class="${s[1] ? 'ok' : 'no'}">${s[1] ? 'activo' : 'ha fallado'}</td><td>${s[2]}</td></tr>`).join('')}</tbody></table><pre id="log" aria-live="polite"></pre></div>
      <div><div id="monitor"><canvas aria-hidden="true"></canvas></div><h2>Botones que no deberías tocar</h2><div class="mandos"></div></div></div>
      <div id="fin"><p>Si has llegado hasta aquí mirando donde no te llamaban, nos llevaríamos bien.</p><a class="btn" href="../index.html#contacto">Escríbeme</a></div>`;
    MANDOS.forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.textContent = m[0]; b.onclick = m[1]; $('.mandos').appendChild(b); });
    sol = ASCII.visor($('#monitor canvas'), 'sol', 120, { cuerpos: ['luna', 'tierra'] }); visores.push(sol); ASCII.ready.then(() => { sol.colors(ASCII.palette()); sol.fit(); });
    apunta('sesión iniciada como invitado. Privilegios: ninguno'); $('#dentro h1').focus({ preventScroll: true });
  }
  if (lee('panel')) abre(); else { apunta('alguien ha llegado a /admin/'); monta(); }
})();
