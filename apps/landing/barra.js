// La barra de arriba: la línea que aparece al bajar, la pastilla que marca la
// sección en la que vas y el menú desplegable en pantallas angostas.

(function () {
  const barra = document.querySelector('.barra');
  const menu = document.getElementById('menu');
  const boton = barra.querySelector('.menu-boton');
  const indicador = menu.querySelector('.indicador');
  const enlaces = [...menu.querySelectorAll('a')];
  const detras = [document.getElementById('contenido'), document.querySelector('.pie')];
  const angosta = window.matchMedia('(max-width: 900px)');

  document.documentElement.classList.add('con-js');
  boton.hidden = false;

  let actual = null;
  function marcar() {
    barra.classList.toggle('con-linea', window.scrollY > 8);
    // La sección actual es la que cruza justo debajo de la barra.
    const nuevo =
      enlaces.find((a) => {
        const caja = document.querySelector(a.getAttribute('href')).getBoundingClientRect();
        return caja.top <= 140 && caja.bottom > 140;
      }) || null;
    if (nuevo !== actual) {
      actual = nuevo;
      enlaces.forEach((a) => {
        if (a === actual) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    colocar(actual);
  }

  function colocar(enlace) {
    indicador.style.opacity = enlace ? '1' : '0';
    if (!enlace) return;
    indicador.style.width = `${enlace.offsetWidth}px`;
    indicador.style.transform = `translateX(${enlace.offsetLeft}px)`;
  }

  // Como en macOS: la pastilla sigue al cursor y regresa a la sección actual.
  enlaces.forEach((a) => {
    a.addEventListener('pointerenter', () => colocar(a));
    a.addEventListener('focus', () => colocar(a));
    a.addEventListener('blur', () => colocar(actual));
  });
  menu.addEventListener('pointerleave', () => colocar(actual));

  function abrir(abierto) {
    document.documentElement.classList.toggle('menu-abierto', abierto);
    boton.setAttribute('aria-expanded', String(abierto));
    boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    // Con el menú abierto, lo de atrás no se puede tocar ni recorrer.
    detras.forEach((parte) => {
      parte.inert = abierto;
    });
  }

  boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) abrir(false);
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') {
      abrir(false);
      boton.focus();
    }
  });
  angosta.addEventListener('change', () => abrir(false));

  window.addEventListener('scroll', marcar, { passive: true });
  window.addEventListener('resize', marcar);
  marcar();
})();
