/* Aplica el tema (claro/oscuro/automático) antes de pintar para que no parpadee. */
(function () {
  function apply() {
    var t = 'auto';
    try { t = localStorage.getItem('meals-theme') || 'auto'; } catch (e) {}
    var root = document.documentElement;
    if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', dark ? '#0F1512' : '#34D17A');
  }
  window.applyTheme = apply;
  apply();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply);
})();
