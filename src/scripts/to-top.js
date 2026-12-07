/* Se oculta arriba del todo, donde no hace falta, y aparece al bajar media pantalla. Corre justo después del
   enlace, antes de pintar: no parpadea. En línea (ToTop.astro), con su hash en la CSP. */
(function () {
  var SHOW_AFTER_SCREENS = 0.5;
  var link = document.querySelector('[data-to-top]');

  function update() {
    link.toggleAttribute('data-hidden', scrollY < innerHeight * SHOW_AFTER_SCREENS);
  }

  update();
  addEventListener('scroll', update, { passive: true });
})();
