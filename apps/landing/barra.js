// La barra de arriba: la línea que aparece al bajar, la pastilla que marca la
// sección en la que vas y el menú desplegable en pantallas angostas.

(function () {
  const barra = document.querySelector('.barra');
  const menu = document.getElementById('menu');
  const boton = barra.querySelector('.menu-boton');
  const indicador = menu.querySelector('.indicador');
  const enlaces = [...menu.querySelectorAll('a')];
  const atajos = [...document.querySelectorAll('.dock a')];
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
      // El dock de abajo marca la misma sección.
      atajos.forEach((a) => {
        if (actual && a.getAttribute('href') === actual.getAttribute('href')) a.setAttribute('aria-current', 'true');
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
  }

  boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'));

  // En celular no se deja el salto al navegador: primero se cierra el menú y,
  // cuando ya se pintó cerrado, se va a la sección de golpe.
  menu.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('a');
    if (!enlace || !angosta.matches) return;
    evento.preventDefault();
    abrir(false);
    const destino = document.querySelector(enlace.getAttribute('href'));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        destino.scrollIntoView({ behavior: 'instant', block: 'start' });
        // Reemplaza la entrada del historial: "atrás" sale de la página, como se espera.
        history.replaceState(null, '', enlace.getAttribute('href'));
        // El teclado y el lector de pantalla siguen desde la sección elegida.
        destino.tabIndex = -1;
        destino.focus({ preventScroll: true });
      });
    });
  });
  // Si el foco se va fuera de la barra (con teclado), el menú se cierra.
  document.addEventListener('focusin', (evento) => {
    if (!barra.contains(evento.target)) abrir(false);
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
