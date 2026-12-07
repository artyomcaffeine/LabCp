/* La raíz lleva a cada visitante a su idioma: el último que eligió; si no, el del navegador; si no, el
   predeterminado. En línea (pages/index.astro), con su hash en la CSP; los datos llegan en data-*.
   Lee localStorage directamente en vez de con lib/lang.ts: un script en línea no puede importar módulos. */
(function () {
  var data = document.currentScript.dataset;
  var homes = JSON.parse(data.homes);
  var saved = null;
  try { saved = localStorage.getItem(data.langKey); } catch (e) {}
  var wanted = [saved].concat((navigator.languages || [navigator.language]).map(function (l) { return (l || '').slice(0, 2).toLowerCase(); }));
  var pick = wanted.filter(function (l) { return l && homes[l]; })[0] || data.fallback;
  location.replace(homes[pick]);
})();
