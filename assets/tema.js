/* Se carga antes de pintar nada: avisa al CSS de que hay JavaScript y pone el tema que eligió quien visita la web */
(function () {
  var raiz = document.documentElement; raiz.className = 'js';
  try { var tema = localStorage.getItem('tema'); if (tema === 'light' || tema === 'dark') raiz.setAttribute('data-modo', tema); } catch (e) { }
})();
