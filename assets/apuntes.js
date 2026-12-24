/* Lo que hacen solos los apuntes: el índice por asignaturas, el menú de cada página, el buscador, copiar y colorear el código,
   las preguntas que se corrigen al momento y recordar lo que ya te sabes. Para escribir un tema no hace falta tocar este archivo */
(() => {
  'use strict';
  const $ = (s, e) => (e || document).querySelector(s), todos = (s, e) => Array.from((e || document).querySelectorAll(s)), root = document.documentElement, AP = window.APUNTES || [], D = window.PRACTICA || {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const texto = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'), crea = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const boton = (t, f, c) => { const b = crea('button', c); b.type = 'button'; b.textContent = t; b.onclick = f; return b; };
  const fecha = f => { const d = new Date(f + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const llano = u => '/' + decodeURI(u).replace(/(index)?\.html$/, '').replace(/^\/|\/$/g, ''), aqui = llano(location.pathname); // algunos servidores quitan el .html

  /* Lo que se recuerda en este navegador: temas estudiados, ejercicios hechos y notas */
  const cajon = 'apuntes:' + aqui.split('/').pop(); let dat = {}; try { dat = JSON.parse(localStorage.getItem(cajon)) || {}; } catch (e) { }
  const lee = (g, k) => (dat[g] || {})[k], guarda = (g, k, v) => { const o = dat[g] || (dat[g] = {}); if (v) o[k] = v; else delete o[k]; try { localStorage.setItem(cajon, JSON.stringify(dat)); } catch (e) { } };

  /* Planetas de la página: se pintan al cargar y al cambiar de tema */
  const visores = [], astro = (caja, planeta, n) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); caja.appendChild(c); visores.push(ASCII.visor(c, planeta, n, { fps: 16 })); };
  const pinta = () => { const p = ASCII.palette(); visores.forEach(v => { v.colors(p); v.fit(); }); };
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; visores.forEach(v => v.fit()); } });
  new MutationObserver(pinta).observe(root, { attributes: true, attributeFilter: ['data-modo'] });

  /* ================= Índice de todas las asignaturas ================= */
  const lista = $('#lista');
  if (lista) {
    const VACIO = 'En preparación', cursos = AP.map(a => a.curso).filter((c, i, l) => l.indexOf(c) === i).sort((a, b) => b - a);
    const asignatura = a => {
      const hechos = a.temas.filter(t => t.url), faltan = a.temas.filter(t => !t.url), h = [];
      if (hechos.length) h.push('<ul class="temas">' + hechos.map(t => `<li data-busca="${esc(norm([t.t, t.d, a.nombre, a.corto].join(' ')))}"><a href="${esc(t.url)}">${esc(t.t)}</a>${t.d ? `<p>${esc(t.d)}</p>` : ''}</li>`).join('') + '</ul>');
      if (faltan.length) h.push(`<div class="faltan"><p>${VACIO}</p><ul>${faltan.map(t => `<li data-busca="${esc(norm([t.t, a.nombre, a.corto].join(' ')))}">${esc(t.t)}</li>`).join('')}</ul></div>`);
      return `<section class="asig" id="${esc(a.id)}" data-asignatura="${esc(a.id)}"><div><h3>${esc(a.nombre)}</h3><div class="astro" data-planeta="${esc(a.planeta)}"></div></div><div>${h.join('')}</div></section>`;
    };
    const sinTemas = (as, todas) => as.length ? `<ul class="sin-temas">${as.map(a => `<li class="asig" id="${esc(a.id)}" data-asignatura="${esc(a.id)}"><div class="astro" data-planeta="${esc(a.planeta)}"></div><h3 data-busca="${esc(norm(a.nombre + ' ' + a.corto))}">${esc(a.nombre)}</h3>${todas ? '' : `<p>${VACIO}</p>`}</li>`).join('')}</ul>` : '';
    lista.innerHTML = cursos.map(c => {
      const as = AP.filter(a => a.curso === c), con = as.filter(a => a.temas.length), sin = as.filter(a => !a.temas.length);
      return `<details class="curso" id="curso-${c}" open><summary><h2>${c === 1 ? 'Primero' : 'Segundo'}</h2></summary>${con.length ? '' : '<p class="aun">Todavía no hay ningún tema. Estas son las asignaturas.</p>'}${con.map(asignatura).join('')}${sinTemas(sin, !con.length)}</details>`;
    }).join('') + '<p class="vacio" hidden>No hay ningún tema con esas palabras. Prueba con otra.</p>';
    todos('.astro', lista).forEach(c => astro(c, c.getAttribute('data-planeta'), 64));
    const q = $('#busca'), vacio = $('.vacio');
    q.addEventListener('input', () => {
      const t = norm(q.value.trim()).split(/\s+/), escrito = !!t[0]; let n = 0;
      todos('.asig', lista).forEach(s => { let hay = 0; todos('[data-busca]', s).forEach(e => { const si = t.every(p => e.getAttribute('data-busca').indexOf(p) >= 0); if (e.tagName === 'LI') e.hidden = !si; if (si) hay++; }); todos('.faltan', s).forEach(f => { f.hidden = !todos('li', f).some(e => !e.hidden); }); s.hidden = !hay; n += hay; });
      todos('.curso', lista).forEach(c => { c.hidden = !todos('.asig', c).some(e => !e.hidden); if (escrito) c.open = true; }); vacio.hidden = n > 0;
    });
    todos('.curso', lista).forEach(c => c.addEventListener('toggle', () => { if (c.open) visores.forEach(v => v.fit()); }));
    const busca = () => { const s = location.hash && document.getElementById(location.hash.slice(1)); if (!s) return; const c = s.closest('.curso'); if (c) c.open = true; s.scrollIntoView(); }; busca(); addEventListener('hashchange', busca); // la lista se crea ahora: hay que volver a buscar el sitio
  }

  /* ================= Código ================= */
  const CAD = '"(?:\\\\[\\s\\S]|[^"\\\\])*"', CAS = "'(?:\\\\[\\s\\S]|[^'\\\\])*'", pal = s => '\\b(?:' + s.trim().replace(/\s+/g, '|') + ')\\b', may = s => s + ' ' + s.replace(/\b[a-z]/g, c => c.toUpperCase());
  const LENG = { // c comentario, s texto, v variable, k palabra clave, o opción. suelto: la almohadilla solo es comentario si va separada
    bash: { suelto: 1, c: '#[^\\n]*', s: CAD + "|'[^']*'", v: '\\$\\{[^}]*\\}|\\$[A-Za-z_]\\w*|\\$[0-9@#?*!$-]', k: pal('if then else elif fi for while until do done case esac in function return exit break continue local export read shift trap select'), o: '(?:^|[ \\t])--?[A-Za-z][\\w-]*' },
    powershell: { c: '<#[\\s\\S]*?#>|#[^\\n]*', s: '"(?:`[\\s\\S]|[^"`])*"|' + "'[^']*'", v: '\\$(?:\\w+:)?\\w+|\\$\\{[^}]*\\}', k: '\\b[A-Z][A-Za-z]+-[A-Z]\\w+\\b|' + pal(may('param if else elseif foreach for while do until switch function return break continue in try catch finally throw exit begin process end')), o: '(?:^|[ \\t])-[A-Za-z]\\w*|\\[[A-Z][\\w.]*(?:\\[\\])?\\]' },
    php: { c: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|<!--[\\s\\S]*?-->', s: CAD + '|' + CAS, v: '\\$\\w+', k: pal('if else elseif while do for foreach as switch case break default echo print true false null TRUE FALSE NULL try catch finally isset empty unset array define exit return function and or xor new require include require_once include_once'), o: '<\\?php|\\?>|<\\/?[A-Za-z][\\w-]*|\\/?>' },
    sql: { i: 1, c: '--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', s: "'(?:\\\\[\\s\\S]|''|[^'\\\\])*'", v: '@@?\\w+', k: pal('select from where join left right inner outer on and or not in is null as group by order having desc asc insert into values update set delete create replace alter drop table database procedure function trigger event view index user role begin end declare default if then else elseif case when while do loop leave return returns call delimiter before after for each row new old signal sqlstate exists between like limit distinct union all grant revoke to with primary key foreign references unique check constraint show use every at starts ends enable disable on schedule completion preserve deterministic reads sql data no out inout int varchar decimal date datetime char timestamp truncate cascade restrict show grants describe') },
    python: { c: '#[^\\n]*', s: '[fbr]?"""[\\s\\S]*?"""|[fbr]?"(?:\\\\.|[^"\\\\\\n])*"|[fbr]?\'(?:\\\\.|[^\'\\\\\\n])*\'', k: pal('import from as def class return if elif else for while in not and or is break continue try except finally with pass lambda global True False None raise yield await async del'), o: '\\b\\d+(?:\\.\\d+)?\\b' },
    conf: { suelto: 1, c: '#[^\\n]*|\\/\\/[^\\n]*', s: CAD, v: '\\$\\{?\\w+\\}?|%\\{[^}]*\\}\\w?', k: '^[ \\t]*[A-Za-z][\\w.-]*(?=[ \\t=:{]|$)', o: '<\\/?[A-Za-z]\\w*|>' },
    zona: { c: ';[^\\n]*', s: CAD, v: '\\$[A-Z]+', k: '\\b(?:IN|SOA|NS|A|AAAA|CNAME|MX|PTR|TXT|SRV)\\b' },
    yaml: { suelto: 1, c: '#[^\\n]*', s: CAD + "|'[^']*'", v: '\\$\\{[^}]*\\}', k: '^[ \\t]*(?:- )?[\\w./-]+(?=:(?:\\s|$))' },
    docker: { suelto: 1, c: '#[^\\n]*', s: CAD, v: '\\$\\{?\\w+\\}?', k: '^(?:FROM|RUN|COPY|ADD|CMD|ENTRYPOINT|ENV|ARG|EXPOSE|WORKDIR|VOLUME|USER|LABEL|HEALTHCHECK)\\b', o: '(?:^|[ \\t])--?[A-Za-z][\\w-]*' },
    html: { c: '<!--[\\s\\S]*?-->', s: '"[^"]*"', k: '<!?\\/?[A-Za-z][\\w-]*|\\/?>', o: '\\b[a-z-]+(?==)' },
    css: { c: '\\/\\*[\\s\\S]*?\\*\\/', s: CAD, k: '[.#:@]?[\\w-]+(?=[^{};]*\\{)', o: '\\b[\\w-]+(?=:)' },
    js: { c: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', s: CAD + '|' + CAS + '|`[^`]*`', k: pal('const let var if else for while function return new true false null') }
  };
  LENG.sh = LENG.bash; LENG.ps = LENG.powershell; LENG.apache = LENG.ini = LENG.conf;
  function colorea(src, lang) {
    const d = LENG[lang]; if (!d) return esc(src);
    const re = new RegExp(['c', 's', 'v', 'k', 'o'].map(x => '(' + (d[x] || '(?!)') + ')').join('|'), 'gm' + (d.i ? 'i' : '')); let h = '', fin = 0, m;
    while ((m = re.exec(src))) {
      if (!m[0]) { re.lastIndex++; continue; }
      if (d.suelto && m[1] && m.index && !/\s/.test(src[m.index - 1])) { re.lastIndex = m.index + 1; continue; }
      h += esc(src.slice(fin, m.index)) + `<span class="${'csvko'[m.slice(1).findIndex(x => x !== undefined)]}">${esc(m[0])}</span>`; fin = re.lastIndex;
    }
    return h + esc(src.slice(fin));
  }
  /* Cada línea en su caja: si no cabe a lo ancho, sigue debajo, un poco más a la derecha que donde empieza. Lo que lleva guiones, como --all, no se parte */
  const unido = h => h.replace(/(<[^>]*>)|[^\s<>&;|"'=()[\]{},]*-[^\s<>&;|"'=()[\]{},]*/g, (m, tag) => tag || m.length < 2 || m.length > 26 ? m : `<span class="junto">${m}</span>`);
  const ata = caja => todos('td code,p code,li code,dd code,summary code,.n code', caja).forEach(c => { // el código suelto: si es corto no se parte, y si es largo, no por un guion
    if (c.parentNode.tagName === 'PRE') return; if (c.textContent.length < 19) c.classList.add('junto'); else if (c.textContent.indexOf('-') >= 0 && !$('.junto', c)) c.innerHTML = unido(c.innerHTML);
  });
  const renglon = (h, l, clase) => { const n = l.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length; return `<span class="ln${clase || ''}"${n ? ` style="--s:${n}"` : ''}>${clase ? h : unido(h).replace(/^(<span class="\w">)?([ \t]+)/, '$1<span class="sg">$2</span>').replace(/( {3,})(<span class="c">)/, '<span class="al">$1</span>$2')}\n</span>`; };
  const renglones = (h, src) => { const L = src.split('\n'); let abre = ''; return h.split('\n').map((l, i) => { const t = abre + l; (l.match(/<span class="\w">|<\/span>/g) || []).forEach(x => { abre = x === '</span>' ? '' : x; }); return renglon(t + (abre && '</span>'), L[i]); }).join(''); };
  const PROMPT = /^((?:PS [^>\n]*>|MariaDB \[[^\]\n]*\]>|mysql>|[\w@~:.\/-]*[$#>]) )(.*)$/;
  const terminal = src => src.split('\n').map(l => { const m = l.match(PROMPT); return m ? renglon(`<span class="pr">${esc(m[1])}</span>${colorea(m[2], /^PS/.test(m[1]) ? 'powershell' : /^(M|m)/.test(m[1]) ? 'sql' : 'bash')}`, l) : renglon(esc(l), '', ' sa'); }).join('');
  const copia = t => { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t); const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok ? Promise.resolve() : Promise.reject(); };
  const ponCopiar = (caja, t) => { const b = boton('Copiar', () => { const di = s => { b.textContent = s; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); }; copia(t).then(() => di('Copiado'), () => di('No se pudo copiar')); }, 'copiar'); caja.appendChild(b); caja.classList.add('copiable'); };
  const baja = (nombre, t) => { // guarda el código como archivo. Los .ps1 van con BOM y saltos de Windows, que es lo que espera PowerShell 5.1
    const ps = /\.ps1$/.test(nombre), u = URL.createObjectURL(new Blob([ps ? '\ufeff' + t.replace(/\n/g, '\r\n') + '\r\n' : t + '\n'], { type: 'application/octet-stream' })), a = crea('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  const ponBajar = (pre, tras, t, ac) => { const n = pre.getAttribute('data-descarga'); if (!n) return ac; if (!ac) { ac = crea('div', 'acciones'); tras.parentNode.insertBefore(ac, tras.nextSibling); } ac.appendChild(boton('Descargar ' + n, () => baja(n, t))); return ac; };

  /* Un bloque de código: color, botón de copiar y, si las lleva, notas línea a línea, huecos o práctica de memoria */
  function codigo(pre) {
    if (pre.hasAttribute('data-listo')) return; pre.setAttribute('data-listo', '');
    const src = pre.textContent.replace(/^\n+|\s+$/g, ''), donde = $('code', pre) || pre, lang = pre.getAttribute('data-lang') || (pre.classList.contains('salida') ? '' : idioma);
    if (pre.classList.contains('explicado')) return explicado(pre, src, lang);
    if (pre.classList.contains('huecos')) return huecos(pre, src, lang);
    if (pre.classList.contains('nocopy')) return;
    const term = pre.classList.contains('terminal');
    if (!donde.children.length) donde.innerHTML = term ? terminal(src) : pre.classList.contains('salida') ? esc(src) : renglones(colorea(src, lang), src);
    if (!pre.classList.contains('salida')) ponCopiar(pre, term ? src.split('\n').map(l => (l.match(PROMPT) || [])[2]).filter(l => l !== undefined).join('\n') : src);
    const ac = ponBajar(pre, pre, src); if (pre.classList.contains('memoria')) entrena(pre, src, lang, ac);
  }
  /* «código § nota»: el código a la izquierda y su explicación a la derecha */
  function explicado(pre, src, lang) {
    const caja = crea('div', 'explicado'), filas = []; src.split('\n').forEach(l => {
      const [c, n] = l.split('§'), u = filas[filas.length - 1], t = c.replace(/\s+$/, ''); // tras una línea vacía empieza otra parte, para que cada nota quede con su código
      if (!u || n !== undefined || t && /\n$/.test(u[0]) && (u[1] || /^(#|--|\/\/)/.test(t))) filas.push([t, (n || '').trim()]); else u[0] += '\n' + t;
    });
    const f = pre.getAttribute('data-fichero'); if (f) caja.appendChild(crea('p', '', esc(f)));
    filas.forEach(([c, n]) => { c = c.replace(/\n+$/, ''); caja.appendChild(crea('div', '', `<code>${renglones(colorea(c, lang), c)}</code><span class="n">${texto(n)}</span>`)); });
    const limpio = filas.map(x => x[0]).join('\n'); ponCopiar(caja, limpio); ata(caja); pre.parentNode.replaceChild(caja, pre); caja.classList.toggle('memoria', pre.classList.contains('memoria')); caja.classList.toggle('largo', limpio.split('\n').some(l => l.length > 52));
    const ac = crea('div', 'acciones'), b = boton('Tapar las explicaciones', () => { const si = caja.classList.toggle('sin-notas'); b.setAttribute('aria-pressed', String(si)); }); ac.appendChild(b); caja.parentNode.insertBefore(ac, caja.nextSibling);
    ponBajar(pre, ac, limpio, ac); if (pre.classList.contains('memoria')) entrena(ac, limpio, lang, ac);
  }
  /* ⟦respuesta⟧ se convierte en un hueco. Con ⟦una||otra⟧ valen las dos */
  const igual = s => s.trim().replace(/\s+/g, ' ').replace(/'/g, '"').toLowerCase();
  function huecos(pre, src, lang, alAcertar) {
    pre.innerHTML = '<code>' + src.split(/⟦(.*?)⟧/).map((t, i) => { if (i % 2 === 0) return colorea(t, lang); const o = t.split('||'); return `<input class="hueco" type="text" data-r="${esc(t)}" style="width:${Math.max(3, o[0].length + 1.6)}ch" aria-label="Hueco" autocomplete="off" autocapitalize="off" spellcheck="false">`; }).join('') + '</code>';
    const campos = todos('.hueco', pre), ac = crea('div', 'acciones'), di = crea('span', 'dictamen'); di.setAttribute('role', 'status');
    const mira = c => c.getAttribute('data-r').split('||').some(r => igual(r) === igual(c.value));
    const prueba = () => { let mal = 0; campos.forEach(c => { const ok = mira(c); c.classList.toggle('si', ok); c.classList.toggle('no', !ok); if (!ok) mal++; }); di.className = 'dictamen ' + (mal ? 'no' : 'si'); di.textContent = mal ? (mal === 1 ? 'Falta uno: el rojo' : `Faltan ${mal}: los rojos`) : 'Todo bien'; if (!mal) { const e = pre.closest('.ejercicio'); if (e) marca(e, true); if (alAcertar) alAcertar(); } };
    ac.appendChild(boton('Comprobar', prueba)); ac.appendChild(boton('Ver las respuestas', () => { campos.forEach(c => { c.value = c.getAttribute('data-r').split('||')[0]; c.className = 'hueco si'; }); di.textContent = ''; })); ac.appendChild(di);
    pre.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); prueba(); } }); pre.addEventListener('input', e => { e.target.classList.remove('no', 'si'); if (mira(e.target)) e.target.classList.add('si'); });
    pre.parentNode.insertBefore(ac, pre.nextSibling); return ac;
  }
  /* Practicar un bloque: con huecos al azar o escribiéndolo entero y comparando */
  function entrena(tras, src, lang, ac) {
    const nuevo = !ac; if (nuevo) { ac = crea('div', 'acciones'); tras.parentNode.insertBefore(ac, tras.nextSibling); } let zona = null, nivel = 0; const quita = () => { if (zona) zona.remove(); zona = null; };
    const pon = () => { quita(); zona = crea('div', 'caja'); ac.parentNode.insertBefore(zona, ac.nextSibling); return zona; };
    ac.appendChild(boton('Practicar con huecos', function hueca() {
      const z = pon(), parte = [.12, .22, .38][nivel % 3]; let n = 0; const con = src.split('\n').map(l => /^\s*(#|\/\/|--|REM )/.test(l) ? l : l.replace(/[$@]?[A-Za-zÁ-ú_][\w-]*/g, w => w.length > 1 && Math.random() < parte && ++n ? `⟦${w}⟧` : w)).join('\n');
      const p = crea('pre', 'huecos'); z.appendChild(p); const a = huecos(p, n ? con : con.replace(/[A-Za-z_]{3,}/, '⟦$&⟧'), lang); a.insertBefore(boton('Otros huecos', hueca), a.lastChild); a.insertBefore(boton('Más difícil', () => { nivel++; hueca(); }), a.lastChild); a.insertBefore(boton('Cerrar', quita), a.lastChild);
    }));
    ac.appendChild(boton('Escribirlo de memoria', () => {
      const z = pon(), t = crea('textarea', 'escribe'), r = crea('div'), a = crea('div', 'acciones'); t.setAttribute('aria-label', 'Escribe aquí el código'); t.spellcheck = false; t.rows = Math.min(24, src.split('\n').length + 1); z.appendChild(t); z.appendChild(a); z.appendChild(r); t.focus({ preventScroll: true });
      a.appendChild(boton('Comparar', () => { const f = diferencias(src, t.value), mal = f.filter(x => x[0]).length; r.innerHTML = `<p class="dictamen ${mal ? 'no' : 'si'}">${mal ? 'En verde, lo que falta. En rojo, lo que sobra o está distinto.' : 'Igual que el original.'}</p><div class="dif">${f.map(x => `<div class="${x[0] === '-' ? 'menos' : x[0] ? 'mas' : ''}">${esc(x[1]) || ' '}</div>`).join('')}</div>`; }, 'uno')); a.appendChild(boton('Cerrar', quita));
    }));
  }
  function diferencias(a, b) { // compara línea a línea sin contar espacios, comentarios ni líneas vacías
    const va = s => s.split('\n').filter(l => l.trim() && !/^\s*(#(?!!)|\/\/|--)/.test(l)), k = s => igual(s.replace(/\s+(#|\/\/|--)\s.*$/, '')).replace(/\s*([=(){};,|<>])\s*/g, '$1'), x = va(a), y = va(b), t = []; for (let i = x.length; i >= 0; i--) { t[i] = []; for (let j = y.length; j >= 0; j--) t[i][j] = i === x.length || j === y.length ? 0 : k(x[i]) === k(y[j]) ? 1 + t[i + 1][j + 1] : Math.max(t[i + 1][j], t[i][j + 1]); }
    const r = []; let i = 0, j = 0; while (i < x.length || j < y.length) { if (i < x.length && j < y.length && k(x[i]) === k(y[j])) { r.push(['', x[i]]); i++; j++; } else if (j < y.length && (i === x.length || t[i][j + 1] >= t[i + 1][j])) r.push(['+', y[j++]]); else r.push(['-', x[i++]]); } return r;
  }

  /* ================= Preguntas que se corrigen al momento ================= */
  const GL = D.glosario ? D.glosario.lineas.trim().split('\n').map(l => { const [o, es, d, c] = l.split('|'); return { o, es, d, c }; }) : [];
  function preguntas(S) { // cada pregunta: q enunciado, gs grupos de opciones (o, a: la buena), acepta (para escribir), w porqué
    const t = S.html ? String : texto;
    if (S.glos) return baraja(GL).slice(0, 12).map(g => { const o = baraja([g].concat(baraja(GL.filter(x => x !== g)).slice(0, 3))); return { q: esc(g.d), gs: [{ o: o.map(x => esc(x.es)), a: o.indexOf(g) }], w: esc(g.o) }; });
    if (S.cmd) return S.cmd.map(r => ({ q: t(r[0]), acepta: r[1], w: t(r[2] || '') }));
    return S.x.map(r => { if (S.g) return { q: t(r[0]), gs: S.g.map((o, k) => ({ o: o.map(t), a: Array.isArray(r[1]) ? r[1][k] : r[1], l: S.gl ? S.gl[k] : '' })), w: t(r[2] || '') }; const o = baraja(r[1]); return { q: t(r[0]), gs: [{ o: o.map(t), a: o.indexOf(r[1][r[2]]) }], w: t(r[3] || '') }; });
  }
  const mando = s => s.trim().replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/'/g, '"').replace(/;$/, '');
  const vale = (x, v) => x.acepta.some(a => mando(a) === mando(v) || !!(D.canon && v.trim() && D.canon(a) === D.canon(v))); // PRACTICA.canon: para que dé igual, por ejemplo, el orden de las opciones
  function practica(caja) {
    const nombre = caja.getAttribute('data-ejercicios'), sets = (D[nombre] || []).slice(), nEx = +caja.getAttribute('data-examen') || 0; if (!sets.length) return;
    if (nEx) sets.push({ t: 'Examen', examen: nEx, i: `${nEx} preguntas al azar de todas las anteriores. No se corrige hasta que termines.` });
    const fichas = crea('div', 'fichas'), cuerpo = crea('div'); fichas.setAttribute('role', 'tablist'); caja.innerHTML = '';
    if (sets.length > 1) { sets.forEach((s, k) => { const b = boton(s.t, () => monta(k)); b.setAttribute('role', 'tab'); fichas.appendChild(b); }); caja.appendChild(fichas); } caja.appendChild(cuerpo);
    const azar = () => baraja([].concat.apply([], sets.filter(s => s.x || s.cmd).map(preguntas))).slice(0, nEx);
    function monta(k, items) {
      const S = sets[k], ex = !!S.examen; Array.from(fichas.children).forEach((b, i) => b.setAttribute('aria-selected', String(i === k)));
      cuerpo.innerHTML = S.i ? `<p>${S.html ? S.i : texto(S.i)}</p>` : '';
      if (S.open) { cuerpo.insertAdjacentHTML('beforeend', S.open.map(q => `<details><summary>${S.html ? q[0] : texto(q[0])}</summary><p>${S.html ? q[1] : texto(q[1])}</p></details>`).join('')); ata(cuerpo); return; }
      items = items || (ex ? azar() : preguntas(S)); const total = items.reduce((n, x) => n + (x.gs ? x.gs.length : 1), 0), fallos = []; let bien = 0, vistas = 0, cerrado = false;
      const m = crea('div', 'marcador', '<span role="status"></span>'), di = m.firstChild, ol = crea('ol', 'preguntas'), cuenta = () => { di.innerHTML = ex ? `<b>${vistas}</b> de ${total} contestadas` : vistas ? `<b>${bien}</b> bien de <b>${vistas}</b>${total > vistas ? ', quedan ' + (total - vistas) : ''}` : total + ' respuestas'; };
      if (ex) m.appendChild(boton('Otro examen', () => monta(k))); else { m.appendChild(boton('Barajar', () => monta(k, baraja(preguntas(S))))); m.appendChild(boton('Repetir los fallos', () => { if (fallos.length) monta(k, fallos.slice()); else di.textContent = 'De momento no hay fallos.'; })); }
      ol.innerHTML = items.map((x, i) => `<li data-i="${i}"><p><span>${x.q}</span></p>${x.gs ? x.gs.map((g, j) => `<div class="ops${g.o.every(o => o.length < 15) ? ' cortas' : ''}" data-j="${j}">${g.l ? `<em>${texto(g.l)}</em>` : ''}${g.o.map((o, n) => `<button class="op" type="button" data-n="${n}">${o}</button>`).join('')}</div>`).join('') : `<div class="teclea"><input type="text" aria-label="Escribe la respuesta" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button">${ex ? 'Guardar' : 'Comprobar'}</button>${ex ? '' : '<button type="button" data-ver>Ver</button>'}</div>`}<div class="porque" hidden></div></li>`).join('');
      cuerpo.appendChild(m); cuerpo.appendChild(ol); cuenta(); ata(cuerpo);
      const explica = (li, x) => { const p = $('.porque', li); p.innerHTML = (x.acepta ? `<code>${esc(x.acepta[0])}</code>${x.w ? '. ' : ''}` : '') + x.w; p.hidden = !p.innerHTML; ata(p.parentNode); };
      const falla = x => { if (fallos.indexOf(x) < 0) fallos.push(x); };
      const pulsa = (b, li, x) => {
        const g = b.parentNode, j = +g.getAttribute('data-j'), ops = todos('.op', g);
        if (ex) { if (!g.hasAttribute('data-e')) vistas++; g.setAttribute('data-e', b.getAttribute('data-n')); ops.forEach(o => o.classList.toggle('elegida', o === b)); return cuenta(); }
        ops.forEach((o, n) => { o.disabled = true; if (n === x.gs[j].a) o.classList.add('si'); }); vistas++; if (+b.getAttribute('data-n') === x.gs[j].a) bien++; else { b.classList.add('no'); falla(x); }
        if (todos('.ops', li).every(o => $('.op:disabled', o))) explica(li, x); cuenta();
      };
      const teclea = (li, x, ver) => {
        const c = $('.teclea input', li); if (ex) { if (!li.hasAttribute('data-e')) vistas++; li.setAttribute('data-e', c.value); return cuenta(); } if (!ver && !c.value.trim()) return;
        const ok = !ver && vale(x, c.value); if (!li.hasAttribute('data-v')) { if (ok || ver) { vistas++; li.setAttribute('data-v', ''); } if (ok && !li.hasAttribute('data-mal')) bien++; } c.className = ok ? 'si' : 'no'; if (!ok) { li.setAttribute('data-mal', ''); falla(x); } if (ok || ver) explica(li, x); cuenta();
      };
      ol.onclick = e => { const b = e.target.closest('button'), li = e.target.closest('li'); if (!b || !li || cerrado) return; const x = items[+li.getAttribute('data-i')]; if (b.classList.contains('op')) pulsa(b, li, x); else teclea(li, x, b.hasAttribute('data-ver')); };
      ol.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const li = e.target.closest('li'); teclea(li, items[+li.getAttribute('data-i')]); } };
      if (ex) {
        const ac = crea('div', 'acciones'); ac.appendChild(boton('Corregir el examen', () => {
          if (cerrado) return; cerrado = true; let ok = 0; Array.from(ol.children).forEach((li, i) => { const x = items[i]; if (x.gs) todos('.ops', li).forEach((g, j) => { const e = g.getAttribute('data-e'); todos('.op', g).forEach((o, n) => { o.disabled = true; if (n === x.gs[j].a) o.classList.add('si'); else if (e !== null && +e === n) o.classList.add('no'); }); if (e !== null && +e === x.gs[j].a) ok++; }); else { const c = $('input', li), si = vale(x, c.value); c.className = si ? 'si' : 'no'; c.disabled = true; if (si) ok++; } explica(li, x); });
          const nota = Math.round(ok / total * 100) / 10, mejor = Math.max(nota, lee('n', nombre) || 0); guarda('n', nombre, mejor); di.innerHTML = `Has sacado un <b>${String(nota).replace('.', ',')}</b>: ${ok} bien de ${total}. Tu mejor nota es un ${String(mejor).replace('.', ',')}.`; m.scrollIntoView();
        }, 'uno')); cuerpo.appendChild(ac);
      }
    }
    monta(0);
  }

  /* Glosario con buscador, categorías y modo de repaso */
  function glosario(caja) {
    const C = D.glosario.cat || {}, b = crea('input', 'busca'), f = crea('div', 'filtros'), arriba = crea('div', 'sobre-tabla'), n = crea('span'), dl = crea('dl'); let cat = ''; b.type = 'search'; b.placeholder = 'Buscar en español o inglés'; b.setAttribute('aria-label', 'Buscar un término');
    dl.innerHTML = GL.map(g => `<div><dt>${esc(g.es)}<small lang="en">${esc(g.o)}</small></dt><dd>${esc(g.d)}</dd></div>`).join(''); const filas = Array.from(dl.children), busca = GL.map(g => norm(g.es + ' ' + g.o + ' ' + g.d));
    const dibuja = () => { const q = norm(b.value.trim()); let k = 0; filas.forEach((e, i) => { const si = (!cat || GL[i].c === cat) && busca[i].indexOf(q) >= 0; e.hidden = !si; if (si) k++; }); n.textContent = k === 1 ? '1 término' : k + ' términos'; };
    [['', 'Todos']].concat(Object.keys(C).map(k => [k, C[k]])).forEach(([k, t]) => { const x = boton(t, () => { cat = k; Array.from(f.children).forEach(y => y.setAttribute('aria-pressed', String(y === x))); dibuja(); }); x.setAttribute('aria-pressed', String(!k)); f.appendChild(x); });
    const tapa = boton('Tapar las definiciones', () => { const si = caja.classList.toggle('tapado'); tapa.setAttribute('aria-pressed', String(si)); todos('dd.vista', dl).forEach(d => d.classList.remove('vista')); }, 'boton'); dl.addEventListener('click', e => { if (caja.classList.contains('tapado') && e.target.tagName === 'DD') e.target.classList.toggle('vista'); });
    b.oninput = dibuja; arriba.appendChild(b); arriba.appendChild(tapa); arriba.appendChild(n); caja.innerHTML = ''; caja.appendChild(arriba); if (Object.keys(C).length) caja.appendChild(f); caja.appendChild(dl); dibuja();
  }

  /* ================= Piezas de un tema ================= */
  let marca = () => { }, idioma = '', nPest = 0; const grupos = [];
  function tabla(t) {
    const cab = todos('thead th', t).map(e => e.textContent.trim()), filas = todos('tbody tr', t);
    if (cab.length > 2 && !t.classList.contains('corta')) { t.classList.add('pila'); filas.forEach(f => Array.from(f.children).forEach((c, i) => { c.setAttribute('data-l', cab[i] || ''); if (c.childNodes.length > 1 || c.firstElementChild) { const d = crea('div'); while (c.firstChild) d.appendChild(c.firstChild); c.appendChild(d); } })); }
    const tapa = t.getAttribute('data-tapa'), sobre = crea('div', 'sobre-tabla');
    if (t.classList.contains('buscable')) { const b = crea('input', 'busca'), n = crea('span'); b.type = 'search'; b.placeholder = 'Filtrar la tabla'; b.setAttribute('aria-label', 'Filtrar la tabla'); const tx = filas.map(f => norm(f.textContent)); b.oninput = () => { const q = norm(b.value.trim()).split(/\s+/); let k = 0; filas.forEach((f, i) => { f.hidden = !q.every(p => tx[i].indexOf(p) >= 0); if (!f.hidden) k++; }); n.textContent = b.value ? (k === 1 ? '1 fila' : k + ' filas') : ''; }; sobre.appendChild(b); sobre.appendChild(n); }
    if (tapa) { // data-tapa="2": tapa la segunda columna para preguntarse
      const cols = tapa.split(',').map(Number); filas.forEach(f => cols.forEach(c => { if (f.children[c - 1]) f.children[c - 1].classList.add('tapa'); })); t.addEventListener('click', e => { const c = e.target.closest('.tapa'); if (c && t.classList.contains('tapada')) c.classList.toggle('vista'); });
      const b = boton(t.getAttribute('data-tapa-t') || 'Tapar y preguntarme', () => { const si = t.classList.toggle('tapada'); b.setAttribute('aria-pressed', String(si)); todos('.vista', t).forEach(c => c.classList.remove('vista')); }, 'boton'); sobre.appendChild(b);
    }
    if (sobre.firstChild) t.parentNode.insertBefore(sobre, t);
  }
  function pestanas(g) { // al elegir una (Debian, Windows) cambian todas las que se llamen igual
    const n = nPest++, hojas = Array.from(g.children).filter(s => s.tagName === 'SECTION'), barra = crea('div', 'fichas'); barra.setAttribute('role', 'tablist');
    const fichas = hojas.map((s, i) => { const b = crea('button'); b.type = 'button'; b.textContent = s.getAttribute('data-titulo'); b.id = `p${n}-${i}`; b.setAttribute('role', 'tab'); s.id = s.id || `h${n}-${i}`; b.setAttribute('aria-controls', s.id); s.setAttribute('role', 'tabpanel'); s.setAttribute('aria-labelledby', b.id); barra.appendChild(b); return b; });
    const elige = i => fichas.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; hojas[k].hidden = k !== i; });
    barra.addEventListener('click', e => { const i = fichas.indexOf(e.target); if (i >= 0) { const y = barra.getBoundingClientRect().top; if (g.classList.contains('sueltas')) elige(i); else grupos.forEach(o => o(fichas[i].textContent)); quieto(() => scrollBy(0, barra.getBoundingClientRect().top - y)); } });
    barra.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const i = (fichas.indexOf(document.activeElement) + d + fichas.length) % fichas.length; fichas[i].focus(); fichas[i].click(); });
    g.insertBefore(barra, g.firstChild); elige(0); if (!g.classList.contains('sueltas')) grupos.push(t => { const i = fichas.findIndex(b => b.textContent === t); if (i >= 0) elige(i); });
  }
  const quieto = f => { const a = root.style.scrollBehavior; root.style.scrollBehavior = 'auto'; f(); root.style.scrollBehavior = a; }; // mover la página sin animación

  /* ================= Una página de apuntes ================= */
  const hoja = $('main.apuntes');
  if (hoja) {
    idioma = hoja.getAttribute('data-lang') || '';
    const asig = AP.filter(a => a.id === root.getAttribute('data-asignatura'))[0], suyos = asig ? asig.temas.filter(t => t.url) : [], yo = suyos.filter(t => aqui.slice(-llano(t.url).length) === llano(t.url))[0], pos = suyos.indexOf(yo);
    const secs = Array.from(hoja.children).filter(e => e.tagName === 'SECTION'), inicio = secs[0], temas = secs.slice(1), base = 'index.html', titulo = $('h1', inicio).textContent, pestana = document.title;
    inicio.id = inicio.id || 'inicio'; const corto = s => s === inicio ? 'Inicio' : s.getAttribute('data-corto') || $('h2', s).textContent, num = s => s.getAttribute('data-n') || '';
    const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'apartado', usados = {};
    temas.forEach(s => { if (!s.id) s.id = slug(corto(s)); Array.from(s.children).forEach(h => { if (h.tagName !== 'H3' || h.id) return; let i = s.id + '-' + slug(h.textContent); usados[i] = (usados[i] || 0) + 1; h.id = usados[i] > 1 ? i + '-' + usados[i] : i; }); todos('.ejercicio', s).forEach((e, i) => { if (!e.id) e.id = s.id + '-e' + (i + 1); }); });

    /* Un grupo repetido es el mismo grupo: se titula una sola vez */
    temas.reduce((a, s) => { const g = s.getAttribute('data-grupo'); if (g && g === a) s.removeAttribute('data-grupo'); return g || a; }, '');

    /* Lo que se estudia va numerado, en su orden. Lo de practicar y repasar va aparte y sin número: así no parece un tema más */
    const PRACTICA = /^(practic|para (practicar|repasar)|repaso|ejercicio|proyecto|test)/, SUELTO = /^(practicar|como (estudiar|usar)|por donde empezar)/, tipo = [];
    temas.reduce((g, s, i) => { g = norm(s.getAttribute('data-grupo') || g); tipo[i] = PRACTICA.test(g); return g; }, '');
    if (!temas.some(num) && temas.length > 3) { let n = 0; temas.forEach((s, i) => { if (!tipo[i] && !SUELTO.test(norm(corto(s)))) s.setAttribute('data-n', ++n); }); }
    const conN = temas.some(num), fila = (s, extra) => `<li${conN ? ' class="num"' : ''} data-t="${esc(s.id)}"><a href="#${esc(s.id)}">${extra(s)}</a></li>`;

    /* Portada: planeta, datos y lista de temas */
    const cab = $('.cabecera', inicio); if (asig && cab) { const c = crea('div', 'astro'); cab.appendChild(c); astro(c, asig.planeta, 84); }
    if (cab) { const p = crea('p', 'datos'); p.textContent = 'Apuntes' + (asig ? ` de ${asig.curso}.º de ASIR, ${asig.nombre}` : ' de ASIR') + (yo && yo.f ? '. Revisados el ' + fecha(yo.f) : ''); cab.appendChild(p); cab.classList.add('hecha'); }
    let guion = $('.guion', inicio); if (!guion) { guion = crea('div', 'guion'); inicio.appendChild(guion); }
    let abierto = false; guion.innerHTML = temas.map((s, i) => { const g = s.getAttribute('data-grupo'), t = s.getAttribute('data-grupo-texto'), h2 = $('h2', s).textContent, r = s.getAttribute('data-resumen') || (h2 !== corto(s) ? h2 : ''); let h = ''; if (g || !i) { h += (abierto ? '</ol>' : '') + (g ? `<h2>${esc(g)}</h2>` : '') + (t ? `<p>${esc(t)}</p>` : '') + '<ol>'; abierto = true; } return h + fila(s, () => `${conN ? `<i>${esc(num(s))}</i>` : ''}<b>${esc(corto(s))}</b><span>${esc(r)}</span>`); }).join('') + (abierto ? '</ol>' : '');

    /* Menú de la izquierda. En el móvil se abre desde la barra de arriba */
    const ind = crea('nav', 'indice'), barra = $('.barra'), abre = boton('', () => despliega(!ind.classList.contains('abierto')), 'ind-abre'); ind.id = 'indice'; ind.setAttribute('aria-label', 'Índice de estos apuntes'); abre.setAttribute('aria-expanded', 'false'); abre.setAttribute('aria-controls', 'indice'); abre.innerHTML = '<span></span>';
    abierto = false; const casa = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.6 8 8 2.2 14.4 8M3.7 6.4v7.2h8.6V6.4"/></svg>';
    ind.innerHTML = `<div class="ind-cab">${asig ? `<a href="${base}#${esc(asig.id)}">${esc(asig.nombre)}</a>` : ''}${asig && norm(titulo) === norm(asig.nombre) ? '' : `<strong>${esc(titulo)}</strong>`}${temas.length > 1 ? '<input class="busca" type="search" placeholder="Buscar en estos apuntes" aria-label="Buscar en estos apuntes" autocomplete="off">' : ''}</div><div class="ind-lista"><div class="hallado" hidden></div><div class="todo"><ol><li class="ini" data-t="${esc(inicio.id)}"><a href="#${esc(inicio.id)}"><i>${casa}</i><span>Inicio</span></a></li>` +
      temas.map((s, i) => { const g = s.getAttribute('data-grupo'); return (g ? `</ol><h2${i && tipo[i] !== tipo[i - 1] ? ' class="corte"' : ''}>${esc(g)}</h2><ol>` : '') + fila(s, () => `${conN ? `<i>${esc(num(s))}</i>` : ''}<span>${esc(corto(s))}</span><small></small>`); }).join('') + '</ol></div></div>' +
      /* Los demás temas de la asignatura son otras páginas: van en su propio cajón, abajo del todo y cerrado */
      (suyos.length > 1 ? `<details class="ind-otros"><summary>Otros apuntes de ${esc(asig.corto)}</summary><ol>` + suyos.map(t => t === yo ? `<li class="yo"><b>${esc(t.t)}</b><small>Estás aquí</small></li>` : `<li><a href="${esc(t.url)}">${esc(t.t)}</a></li>`).join('') + '</ol></details>' : '');
    barra.insertBefore(abre, barra.firstChild); barra.parentNode.insertBefore(ind, barra.nextSibling); document.body.classList.add('con-indice');
    const todo = $('.todo', ind), rollo = $('.ind-lista', ind), enlaces = todos('li[data-t]', todo), rotulo = $('span', abre), linea = crea('span'); linea.id = 'progreso'; barra.appendChild(linea);
    const despliega = si => { ind.classList.toggle('abierto', si); abre.setAttribute('aria-expanded', String(si)); root.classList.toggle('sin-scroll', si); };
    addEventListener('keydown', e => { if (e.key === 'Escape' && ind.classList.contains('abierto')) { despliega(false); abre.focus(); } }); matchMedia('(min-width:1021px)').addListener(m => { if (m.matches) despliega(false); });
    if (temas.length > 1) { const b = boton('', () => { seguido = !seguido; guarda('v', 'seguido', seguido ? 1 : 0); modo(); ir(true); }), cambiaT = () => { b.textContent = seguido ? 'Ver tema a tema' : 'Ver todo seguido'; }; todo.appendChild(b); b.cambia = cambiaT; ind.modo = b; }
    if (temas.some(s => $('[data-nivel=Extra]', s))) { const b = boton('Esconder los extra', () => { const si = hoja.classList.toggle('sin-extra'); b.setAttribute('aria-pressed', String(si)); guarda('v', 'sinextra', si ? 1 : 0); }); todo.appendChild(b); if (lee('v', 'sinextra')) { hoja.classList.add('sin-extra'); b.setAttribute('aria-pressed', 'true'); } }

    /* Lo que ya te sabes: temas y ejercicios */
    const pone = () => { [todo, guion].forEach(c => todos('li[data-t]', c).forEach(li => { const k = li.getAttribute('data-t'), s = document.getElementById(k), sm = $('small', li), e = s ? todos('.ejercicio', s) : [], h = e.filter(x => lee('e', x.id)).length; li.classList.toggle('hecho', !!lee('t', k)); if (sm) sm.textContent = !lee('t', k) && e.length && h ? h + '/' + e.length : ''; })); };
    marca = (e, si) => { guarda('e', e.id, si ? 1 : 0); e.classList.toggle('hecho', si); const c = $('.ya input', e); if (c) c.checked = si; pone(); };
    const casilla = (t, si, f) => { const l = crea('label', 'ya'), c = crea('input'); c.type = 'checkbox'; c.checked = !!si; c.onchange = () => f(c.checked); l.appendChild(c); l.appendChild(document.createTextNode(t)); return l; };
    temas.forEach((s, i) => {
      const n = crea('nav', 'seguir'), a = temas[i - 1] || inicio, z = temas[i + 1], prox = z ? null : suyos[pos + 1]; n.setAttribute('aria-label', 'Seguir'); n.appendChild(casilla('Este tema ya me lo sé', lee('t', s.id), si => { guarda('t', s.id, si ? 1 : 0); pone(); }));
      n.insertAdjacentHTML('beforeend', `<div><span>Anterior</span><a href="#${esc(a.id)}">${esc(corto(a))}</a></div>` + (z ? `<div class="sig"><span>Siguiente</span><a href="#${esc(z.id)}">${esc(corto(z))}</a></div>` : prox ? `<div class="sig"><span>Otros apuntes de ${esc(asig.corto)}</span><a href="${esc(prox.url)}">${esc(prox.t)}</a></div>` : '')); s.appendChild(n);
    });
    pone();

    /* Prepara un tema la primera vez que se abre. prepara() sirve también para trozos que una página crea después */
    const prepara = s => { ata(s); todos('.ejercicio', s).forEach(ejercicio); todos('table', s).forEach(tabla); todos('.pestanas', s).forEach(pestanas); todos('.practica', s).forEach(practica); todos('.glosario', s).forEach(glosario); todos('pre', s).forEach(codigo); };
    const alAbrir = {}, listo = s => {
      if (s.hasAttribute('data-listo')) return; s.setAttribute('data-listo', '');
      todos('[data-junta]', s).forEach(c => { todos(c.getAttribute('data-junta'), hoja).forEach(t => { let d = t; while (d.parentNode !== hoja) d = d.parentNode; if (d === s) return; const x = t.cloneNode(true); todos('[id]', x).forEach(e => e.removeAttribute('id')); x.appendChild(crea('p', '', `<a href="#${esc(d.id)}">${esc(corto(d))}</a>`)); c.appendChild(x); }); });
      prepara(s);
      todos('.repaso', s).forEach((u, n) => todos('li', u).forEach((li, i) => { const k = s.id + ':' + n + ':' + i, l = crea('label'), c = crea('input'), t = crea('span'); c.type = 'checkbox'; c.checked = !!lee('r', k); while (li.firstChild) t.appendChild(li.firstChild); l.appendChild(c); l.appendChild(t); li.appendChild(l); c.onchange = () => guarda('r', k, c.checked ? 1 : 0); }));
      (alAbrir[s.id] || []).forEach(f => f(s));
    };
    function ejercicio(e) {
      const h = $('h4', e), nv = e.getAttribute('data-nivel'), r = e.getAttribute('data-respuesta'); if (nv && h) h.appendChild(crea('small', '', esc(nv)));
      if (r !== null) { // escribe lo que sale y compáralo
        const t = crea('textarea', 'escribe'), ac = crea('div', 'acciones'), di = crea('span', 'dictamen'), sol = $('details', e), q = x => x.replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim(); t.setAttribute('aria-label', 'Tu respuesta'); t.placeholder = 'Escribe la salida tal como se vería. Los saltos de línea dan igual'; t.rows = 2; t.spellcheck = false; di.setAttribute('role', 'status');
        ac.appendChild(boton('Comprobar', () => { const ok = q(t.value) === q(r); di.className = 'dictamen ' + (ok ? 'si' : 'no'); di.textContent = ok ? 'Correcto' : 'No coincide'; if (ok) marca(e, true); if (sol) sol.open = true; })); ac.appendChild(di); e.insertBefore(t, sol); e.insertBefore(ac, sol);
      }
      e.classList.toggle('hecho', !!lee('e', e.id)); e.appendChild(casilla(e.classList.contains('ficha') ? 'Me lo sé' : 'Hecho', lee('e', e.id), si => marca(e, si)));
    }

    /* Cambiar de tema */
    let vista = null, seguido = !!lee('v', 'seguido'), porEnlace = true, subs = []; const sitios = {};
    const modo = () => { hoja.classList.toggle('por-temas', !seguido); if (seguido) secs.forEach(listo); if (ind.modo) ind.modo.cambia(); };
    const actual = s => {
      if (s === vista) return; vista = s; listo(s); secs.forEach(x => x.classList.toggle('vista', x === s)); const viejo = $('.sub', todo); if (viejo) viejo.remove(); subs = [];
      enlaces.forEach(li => { const a = $('a', li), si = li.getAttribute('data-t') === s.id; if (!si) return a.removeAttribute('aria-current'); a.setAttribute('aria-current', 'page');
        const hs = Array.from(s.children).filter(h => h.tagName === 'H3'); if (hs.length > 1 && s !== inicio) { const o = crea('ol', 'sub', hs.map(h => `<li><a href="#${esc(h.id)}">${esc(h.textContent)}</a></li>`).join('')); li.appendChild(o); subs = hs.map((h, i) => [h, o.children[i].firstChild]); }
        const y = li.offsetTop - rollo.offsetTop; if (y < rollo.scrollTop + 10 || y + li.offsetHeight > rollo.scrollTop + rollo.clientHeight - 20) rollo.scrollTop = y - rollo.clientHeight / 3; });
      rotulo.textContent = s === inicio ? 'Índice' : corto(s); document.title = s === inicio ? pestana : corto(s) + ', ' + titulo;
    };
    const mira = () => {
      if (seguido) { let s = secs[0]; secs.forEach(x => { if (x.getBoundingClientRect().top < 160) s = x; }); actual(s); }
      let k = -1; subs.forEach((p, i) => { if (p[0].getBoundingClientRect().top < 130) k = i; }); subs.forEach((p, i) => i === k ? p[1].setAttribute('aria-current', 'true') : p[1].removeAttribute('aria-current'));
      const largo = root.scrollHeight - innerHeight; linea.style.transform = `scaleX(${largo > 40 ? Math.min(1, scrollY / largo) : 0})`; if (vista) sitios[vista.id] = scrollY;
    };
    const ir = forzar => {
      let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { } let e = h ? document.getElementById(h) : null, s = e; while (s && s.parentNode !== hoja) s = s.parentNode; if (!s || secs.indexOf(s) < 0) { if (h && !forzar && vista) return; s = inicio; e = null; }
      const cambia = s !== vista, enlace = porEnlace; porEnlace = false; if (cambia && !seguido) quita(); actual(s); despliega(false);
      for (let d = e; d && d !== s; d = d.parentNode) { if (d.tagName === 'DETAILS') d.open = true; if (d.hidden && d.getAttribute('role') === 'tabpanel') document.getElementById(d.getAttribute('aria-labelledby')).click(); }
      quieto(() => { if (!enlace && cambia && !seguido) scrollTo(0, sitios[s.id] || 0); else if (e && (e !== s || seguido)) e.scrollIntoView(); else if (cambia || forzar || enlace) scrollTo(0, 0); });
      if (enlace && cambia && forzar !== 'carga') { const t = $('h1,h2', s); t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true }); } mira();
    };
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) { porEnlace = true; if (a.getAttribute('href') === location.hash) { e.preventDefault(); ir(); } } }, true);
    addEventListener('hashchange', () => ir()); addEventListener('scroll', mira, { passive: true });

    /* Buscador: mira en todos los temas, también en los que no se ven */
    const q = $('.busca', ind), hallado = $('.hallado', ind); let trozos = null; const marcas = []; const quita = () => { marcas.splice(0).forEach(m => { const p = m.parentNode; if (!p) return; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }); };
    if (q) {
      const corta = () => { trozos = []; secs.forEach(s => { let t = null; const nuevo = (e, n) => { t = { id: e.id || s.id, n, s, x: '' }; trozos.push(t); }; nuevo(s, corto(s)); const anda = p => Array.from(p.childNodes).forEach(e => { if (e.nodeType === 3) { t.x += e.nodeValue; return; } if (e.nodeType !== 1 || /^(SCRIPT|STYLE|NAV|BUTTON|TEXTAREA)$/.test(e.tagName) || e.classList.contains('guion')) return; if (e.tagName === 'H3' || e.classList.contains('ejercicio')) nuevo(e, (e.tagName === 'H3' ? e : $('h4', e) || e).textContent); anda(e); if (/^(P|LI|TD|TH|DIV|PRE|H\d|DT|DD|TR|SUMMARY)$/.test(e.tagName)) t.x += ' '; }); anda(s); }); trozos.forEach(t => { t.x = t.x.replace(/\s+/g, ' '); t.b = norm(t.n + ' ' + t.x); }); };
      q.oninput = () => {
        const v = norm(q.value.trim()); hallado.hidden = v.length < 2; todo.hidden = v.length >= 2; if (v.length < 2) return; if (!trozos) { if (D.glosario) secs.forEach(s => { if ($('.glosario', s)) listo(s); }); corta(); } const p = v.split(/\s+/), r = trozos.filter(t => p.every(w => t.b.indexOf(w) >= 0)).sort((a, b) => (norm(b.n).indexOf(p[0]) >= 0) - (norm(a.n).indexOf(p[0]) >= 0));
        hallado.innerHTML = (r.length ? `<p>${r.length === 1 ? '1 apartado' : r.length + ' apartados'}</p>` : '<p>No aparece en estos apuntes. Prueba con otra palabra.</p>') + r.slice(0, 40).map(t => { const l = norm(t.x), i = Math.max(0, l.indexOf(p[0])), a = Math.max(0, i - 34), z = l.length === t.x.length && l.indexOf(p[0]) >= 0; return `<a href="#${esc(t.id)}"><b>${esc(t.n)}</b><span>${a ? '…' : ''}${z ? esc(t.x.slice(a, i)) + '<mark>' + esc(t.x.slice(i, i + p[0].length)) + '</mark>' + esc(t.x.slice(i + p[0].length, i + 70)) : esc(t.x.slice(0, 100))}…</span></a>`; }).join('');
      };
      hallado.addEventListener('click', e => { if (!e.target.closest('a')) return; const p = norm(q.value.trim()).split(/\s+/)[0]; setTimeout(() => { // resalta la palabra en el tema
        quita(); const w = document.createTreeWalker(vista, NodeFilter.SHOW_TEXT, null), n = []; while (w.nextNode() && n.length < 80) { const t = w.currentNode, l = norm(t.nodeValue); if (l.length === t.nodeValue.length && l.indexOf(p) >= 0 && !t.parentNode.closest('nav,button,textarea,svg')) n.push([t, l.indexOf(p)]); }
        n.forEach(([t, i]) => { const m = crea('mark'), x = t.splitText(i); x.splitText(p.length); x.parentNode.insertBefore(m, x); m.appendChild(x); marcas.push(m); }); }, 60); });
    }

    hoja.classList.add('listo'); modo(); ir('carga');
    window.APUNTE = { $, todos, crea, boton, esc, norm, texto, colorea, copia, baraja, lee, guarda, codigo, huecos, prepara, visor: astro, alAbrir: (id, f) => { const s = document.getElementById(id); if (s && s.hasAttribute('data-listo')) f(s); else (alAbrir[id] = alAbrir[id] || []).push(f); } };
  }
  ASCII.ready.then(pinta);
})();
