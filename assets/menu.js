/* El planeta de la esquina y su menú. Se usa igual en la portada y en todos los apuntes.
   Los cursos, las asignaturas y los temas salen de apuntes/lista.js.

   En una página con su propio diseño se carga así, y el menú va aislado: ni sus estilos
   tocan la página ni los de la página lo tocan a él.
     <script src="../assets/menu.js" data-asignatura="aso"></script>
   data-sube="60" levanta el botón esos píxeles, si la página ya tiene otro en esa esquina.

   Los textos van por parejas, tx('en español', 'in English'): manda el lang de <html> */
(() => {
  'use strict';
  const root = document.documentElement, script = document.currentScript, src = script.getAttribute('src'), base = src.slice(0, src.indexOf('assets/menu.js')), propia = script.hasAttribute('data-asignatura');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), AP = window.APUNTES || [], portada = !!document.getElementById('portada'), ap = base + 'apuntes/';
  const EN = root.lang === 'en', tx = (es, en) => EN ? en : es; let ingles = EN; if (!portada) try { ingles = localStorage.getItem('idioma') === 'en'; } catch (e) { } // desde los apuntes se vuelve a la portada en el idioma en que se vio
  const id = script.getAttribute('data-asignatura') || root.getAttribute('data-asignatura'), mia = AP.filter(a => a.id === id)[0], astro = mia ? mia.planeta : 'marca';
  let claro = false; if (propia) try { claro = localStorage.getItem('tema') === 'light'; } catch (e) { }
  const colores = () => ASCII.palette(propia ? !claro : undefined);

  /* Dónde se cuelga: en la página o, si tiene diseño propio, en una capa aparte */
  let caja = document.body, dentro = document, hoja = null, funda = null, hueco = null;
  if (propia) {
    funda = document.createElement('div'); funda.id = 'menu-web'; funda.style.cssText = 'all:initial;position:absolute;top:0;left:0;width:0;height:0;z-index:2147483000;visibility:hidden'; document.body.appendChild(funda);
    hueco = document.createElement('div'); hueco.setAttribute('aria-hidden', 'true'); document.body.appendChild(hueco); hueco.style.cssText = 'clear:both;height:0;flex:none'; // sitio al final, para que en el móvil el botón no tape lo último
    if (!funda.attachShadow) { funda.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;padding:10px 16px;background:#05080f'; funda.innerHTML = `<a style="color:#fff" href="${ap}index.html">Todos los apuntes</a>`; return; }
    dentro = funda.attachShadow({ mode: 'open' }); hoja = document.createElement('link'); hoja.rel = 'stylesheet'; hoja.href = base + 'assets/base.css'; dentro.appendChild(hoja);
    caja = document.createElement('div'); caja.className = 'capa'; caja.setAttribute('data-modo', claro ? 'light' : 'dark'); if (mia) caja.setAttribute('data-asignatura', mia.id); caja.style.setProperty('--sube', (+script.getAttribute('data-sube') || 0) + 'px'); dentro.appendChild(caja);
  }

  /* Contenido */
  const llano = u => decodeURI(u).replace(/(index)?\.html$/, '').replace(/\/$/, ''), aqui = llano(location.pathname), es = u => ('/' + aqui).slice(-llano(u).length - 1) === '/' + llano(u); // algunos servidores quitan el .html
  const casa = portada ? '' : base + (ingles ? 'en.html' : 'index.html'), web = [[tx('Inicio', 'Home'), 'portada', 'sol'], [tx('Proyectos', 'Projects'), 'proyectos', 'maquina'], [tx('Habilidades', 'Skills'), 'habilidades', 'gigante'], [tx('Sobre mí', 'About me'), 'sobre-mi', 'oceano'], [tx('Contacto', 'Contact'), 'contacto', 'tierra']];
  if (ingles && !portada) Array.from(document.querySelectorAll('.barra a[href$="/index.html"]')).forEach(l => { l.href = casa; });
  const a = (href, t, planeta, actual) => `<a href="${esc(href)}" data-planeta="${esc(planeta)}"${actual ? ' aria-current="page"' : ''}>${esc(t)}</a>`;
  /* Un desplegable por curso. Se abre el de la página en la que estás; si no, el último */
  const cursos = AP.map(s => s.curso).filter((c, i, l) => l.indexOf(c) === i).sort((x, y) => y - x), abierto1 = mia ? mia.curso : cursos[0];
  const materia = s => { const hechos = s.temas.filter(t => t.url), k = (s === mia ? 'abre ' : '') + (hechos.length ? '' : 'sin'); return `<li data-asignatura="${esc(s.id)}" class="${k}">${a(ap + 'index.html#' + s.id, s.nombre, s.planeta)}${hechos.length ? '<ul>' + hechos.map(t => '<li>' + a(ap + t.url, t.t, s.planeta, s === mia && es(t.url)) + '</li>').join('') + '</ul>' : ''}</li>`; };
  const curso = c => { const as = AP.filter(s => s.curso === c); return `<div><button type="button" class="menu-curso" aria-expanded="${c === abierto1}">${c === 1 ? tx('Primero', 'First year') : tx('Segundo', 'Second year')}</button>${as.some(s => s.temas.some(t => t.url)) ? '' : `<p class="menu-aun">${tx('Todavía no hay ningún tema.', 'No topics yet.')}</p>`}<ul class="menu-ap" lang="es">${as.map(materia).join('')}</ul></div>`; };
  const orbe = document.createElement('button'); orbe.className = 'orbe'; orbe.type = 'button'; orbe.setAttribute('aria-expanded', 'false'); orbe.setAttribute('aria-controls', 'menu'); orbe.innerHTML = `<span>${tx('Menú', 'Menu')}</span><i><canvas aria-hidden="true"></canvas></i>`;
  const menu = document.createElement('div'); menu.className = 'menu'; menu.id = 'menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', tx('Menú', 'Menu'));
  menu.innerHTML = `<div class="menu-in">
    <nav class="menu-web" aria-label="Portfolio"><h2>Portfolio</h2><ul>${web.map(w => '<li>' + a(casa + '#' + w[1], w[0], w[2]) + '</li>').join('')}</ul></nav>
    <nav aria-label="${tx('Apuntes', 'Notes')}"><h2>${a(ap + 'index.html', tx('Apuntes de ASIR', 'Class notes, in Spanish'), 'marca')}</h2>${cursos.map(curso).join('')}</nav>
    <div class="menu-astro"><canvas aria-hidden="true"></canvas></div>
    ${propia ? '' : `<div class="menu-pie"><div class="menu-tema" role="group" aria-label="${tx('Tema de la web', 'Site theme')}"><button type="button" data-tema="dark">${tx('Tema oscuro', 'Dark theme')}</button><button type="button" data-tema="light">${tx('Tema claro', 'Light theme')}</button></div>${portada ? tx('<a class="idioma" href="en.html" lang="en" hreflang="en">English</a>', '<a class="idioma" href="index.html" lang="es" hreflang="es">Español</a>') : ''}</div>`}
  </div>`;
  caja.appendChild(menu); caja.appendChild(orbe);

  /* Planetas: el del botón y el grande, que se convierte en el de la opción que señalas */
  const cuerpos = ['marca', 'tierra', 'maquina', 'gigante', 'oceano'].concat(AP.map(s => s.planeta));
  const mini = ASCII.visor(orbe.querySelector('canvas'), astro, 44, { fps: 12, min: 4 }); let grande = null;
  const pinta = () => { const p = colores(); mini.colors(p); if (grande) grande.colors(p); };
  const lista = hoja ? new Promise(ok => { hoja.onload = hoja.onerror = ok; }) : Promise.resolve();
  Promise.all([ASCII.ready, lista]).then(() => { mini.colors(colores()); mini.fit(); if (funda) funda.style.visibility = 'visible'; });
  const senala = e => { const l = e.target.closest && e.target.closest('a[data-planeta]'); if (l && grande) grande.set(l.getAttribute('data-planeta')); };
  menu.addEventListener('pointerover', senala); menu.addEventListener('focusin', senala);

  /* Tema claro u oscuro */
  const temas = Array.from(menu.querySelectorAll('[data-tema]')), marcaTema = () => temas.forEach(b => b.setAttribute('aria-pressed', String((b.getAttribute('data-tema') === 'dark') === ASCII.isDark())));
  temas.forEach(b => { b.onclick = () => { const t = b.getAttribute('data-tema'); root.setAttribute('data-modo', t); try { localStorage.setItem('tema', t); } catch (e) { } marcaTema(); }; }); marcaTema();
  if (!propia) new MutationObserver(pinta).observe(root, { attributes: true, attributeFilter: ['data-modo'] });

  /* Abrir y cerrar */
  const recoge = () => { if (propia) caja.classList.toggle('recogido', scrollY > 160 && !abierto); }; // al bajar se queda solo el planeta, para no tapar el texto
  let abierto = false, atras = null, desborde = ''; // atras: en Android, el gesto de atrás cierra el menú
  function abre(si) {
    if (si === abierto) return; abierto = si; orbe.setAttribute('aria-expanded', String(si)); orbe.querySelector('span').textContent = si ? tx('Cerrar', 'Close') : tx('Menú', 'Menu'); caja.classList.toggle('con-menu', si); menu.classList.toggle('abierto', si); root.classList.toggle('sin-scroll', si);
    if (propia) { if (si) { desborde = root.style.overflow; root.style.overflow = 'hidden'; } else root.style.overflow = desborde; }
    Array.from(document.body.children).forEach(n => { if (n !== menu && n !== orbe && n !== funda && n.tagName !== 'SCRIPT') si ? n.setAttribute('inert', '') : n.removeAttribute('inert'); });
    if (si && !grande && innerWidth > 1100) { grande = ASCII.visor(menu.querySelector('.menu-astro canvas'), astro, 130, { cuerpos }); grande.colors(colores()); grande.fit(); }
    if (atras) { atras.destroy(); atras = null; } if (si && window.CloseWatcher) try { atras = new CloseWatcher(); atras.onclose = () => { atras = null; abre(false); }; } catch (e) { }
    recoge(); if (si) { marcaTema(); dice(); menu.scrollTop = 0; } else if (menu.contains(dentro.activeElement)) orbe.focus({ preventScroll: true });
  }
  orbe.onclick = () => abre(!abierto);
  const plega = matchMedia('(max-width:900px)'), grupos = Array.from(menu.querySelectorAll('.menu-ap>li>a')), dice = () => grupos.forEach(g => plega.matches ? g.setAttribute('aria-expanded', String(g.parentNode.classList.contains('abre'))) : g.removeAttribute('aria-expanded')); dice();
  menu.addEventListener('click', e => { // en el móvil cada asignatura se despliega en el sitio
    const c = e.target.closest('.menu-curso'); if (c) { c.setAttribute('aria-expanded', String(c.getAttribute('aria-expanded') !== 'true')); return; }
    const l = e.target.closest('a'); if (!l) return;
    if (plega.matches && grupos.indexOf(l) >= 0 && l.nextElementSibling) { e.preventDefault(); l.parentNode.classList.toggle('abre'); dice(); } else abre(false);
  });
  addEventListener('keydown', e => {
    if (!abierto) return; e.stopPropagation();
    if (e.key === 'Escape') { abre(false); orbe.focus({ preventScroll: true }); }
    if (e.key === 'Tab') { // el foco da vueltas dentro del menú y su botón
      const f = [orbe].concat(Array.from(menu.querySelectorAll('a,button')).filter(n => n.getClientRects().length)), i = f.indexOf(dentro.activeElement), n = (i + (e.shiftKey ? -1 : 1) + f.length) % f.length; e.preventDefault(); f[n].focus();
    }
  }, true);
  const deja = () => { if (hueco) hueco.style.height = innerWidth > 700 ? '0' : 80 + (+script.getAttribute('data-sube') || 0) + 'px'; };
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; mini.fit(); if (grande) grande.fit(); deja(); }); deja();

  if (propia) { addEventListener('scroll', recoge, { passive: true }); recoge(); }
})();
