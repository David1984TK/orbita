// El carrusel de pantallas de la app: botones, pestañas por parte de la app,
// contador y la pantalla de en medio resaltada. Sin JavaScript sigue siendo
// una tira que se desliza con el dedo.

(function () {
  const raiz = document.querySelector('.carrusel');
  if (!raiz) return;

  const pista = raiz.querySelector('.carrusel-pista');
  const pantallas = [...pista.children];
  const tabs = raiz.querySelector('.carrusel-tabs');
  const botonesGrupo = [...tabs.querySelectorAll('[data-grupo]')];
  const pie = raiz.querySelector('.carrusel-pie');
  const anterior = raiz.querySelector('[data-ant]');
  const siguiente = raiz.querySelector('[data-sig]');
  const cuenta = raiz.querySelector('.carrusel-cuenta b');
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  tabs.hidden = false;
  pie.hidden = false;

  let actual = -1;

  // La pantalla activa es la que queda más cerca del centro de la tira.
  function buscarActual() {
    const centro = pista.scrollLeft + pista.clientWidth / 2;
    let mejor = 0;
    let distancia = Infinity;
    pantallas.forEach((p, i) => {
      const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - centro);
      if (d < distancia) {
        distancia = d;
        mejor = i;
      }
    });
    return mejor;
  }

  function aplicar(nuevo) {
    actual = nuevo;
    pantallas.forEach((p, i) => p.classList.toggle('activa', i === actual));
    cuenta.textContent = String(actual + 1);
    anterior.disabled = actual === 0;
    siguiente.disabled = actual === pantallas.length - 1;
    const grupo = pantallas[actual].dataset.grupo;
    botonesGrupo.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grupo === grupo)));
  }

  // Mientras la tira se mueve sola hacia una pantalla, el scroll no cambia la
  // pantalla activa: así dos clics seguidos en "siguiente" avanzan dos.
  let enCamino = false;
  let temporizador = 0;

  function marcar() {
    if (enCamino) return;
    const nuevo = buscarActual();
    if (nuevo !== actual) aplicar(nuevo);
  }

  function ir(indice) {
    const i = Math.max(0, Math.min(pantallas.length - 1, indice));
    const p = pantallas[i];
    aplicar(i);
    enCamino = true;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      enCamino = false;
      marcar();
    }, sinMovimiento.matches ? 50 : 750);
    pista.scrollTo({
      left: p.offsetLeft - (pista.clientWidth - p.offsetWidth) / 2,
      behavior: sinMovimiento.matches ? 'auto' : 'smooth',
    });
  }

  let pendiente = false;
  pista.addEventListener(
    'scroll',
    () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        marcar();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', () => {
    actual = -1;
    marcar();
  });

  anterior.addEventListener('click', () => ir(actual - 1));
  siguiente.addEventListener('click', () => ir(actual + 1));
  botonesGrupo.forEach((b) => {
    b.addEventListener('click', () => {
      ir(pantallas.findIndex((p) => p.dataset.grupo === b.dataset.grupo));
    });
  });

  // Con una pantalla de la tira enfocada, las flechas del teclado cambian de pantalla.
  pista.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowRight') ir(actual + 1);
    else if (evento.key === 'ArrowLeft') ir(actual - 1);
    else return;
    evento.preventDefault();
  });

  // En pantallas anchas el ratón también puede arrastrar la tira.
  let arrastre = null;
  pista.addEventListener('pointerdown', (evento) => {
    if (evento.pointerType !== 'mouse' || evento.button !== 0) return;
    arrastre = { x: evento.clientX, left: pista.scrollLeft, movido: false };
  });
  window.addEventListener('pointermove', (evento) => {
    if (!arrastre) return;
    const dx = evento.clientX - arrastre.x;
    if (!arrastre.movido && Math.abs(dx) < 6) return;
    if (!arrastre.movido) {
      arrastre.movido = true;
      pista.classList.add('arrastrando');
    }
    pista.scrollLeft = arrastre.left - dx;
  });
  function soltar() {
    if (!arrastre) return;
    const movido = arrastre.movido;
    arrastre = null;
    pista.classList.remove('arrastrando');
    if (movido) ir(buscarActual());
  }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  // Las imágenes no se arrastran como archivos mientras se desliza la tira.
  pista.addEventListener('dragstart', (evento) => evento.preventDefault());

  // Las imágenes esperan a que el carrusel esté por aparecer; entonces se cargan
  // todas, para que saltar con las pestañas no muestre huecos.
  if ('IntersectionObserver' in window) {
    const vigia = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        pista.querySelectorAll('img[loading="lazy"]').forEach((img) => {
          img.loading = 'eager';
        });
        vigia.disconnect();
      },
      { rootMargin: '400px' },
    );
    vigia.observe(raiz);
  }

  // Empieza en la primera pantalla, centrada.
  ir(0);
  marcar();
})();
