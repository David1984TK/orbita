// Campos de puntos que se apartan del cursor (o del dedo) como una corriente y
// luego regresan a su sitio. Hay dos:
//  - en la portada, puntos que giran en órbita alrededor del teléfono;
//  - en las preguntas, un signo de interrogación hecho de puntos.
// Son adornos: se pausan fuera de pantalla, con el botón de pausa y cuando el
// sistema pide menos movimiento.

(function () {
  const raiz = document.documentElement;
  const angosta = window.matchMedia('(max-width: 900px)');

  // Cobalto es el grupo; ámbar, lo tuyo (la misma regla de color de la app).
  const GRUPOS = [
    { color: '#8399ff', alfa: 0.7 },
    { color: '#2f4bd8', alfa: 0.5 },
    { color: '#e08700', alfa: 0.95 },
  ];

  let enPausa = raiz.classList.contains('en-pausa');
  const campos = [];

  // Un campo es un lienzo, una zona que escucha al puntero y una función que
  // reparte los puntos. Los puntos con `a` giran en órbita; los demás tienen un
  // lugar fijo (`hx`, `hy`) y solo tiemblan un poco.
  function campo({ contenedor, zona, clase, repartir }) {
    const lienzo = document.createElement('canvas');
    lienzo.className = clase;
    lienzo.setAttribute('aria-hidden', 'true');
    contenedor.prepend(lienzo);
    const ctx = lienzo.getContext('2d');
    if (!ctx) {
      lienzo.remove();
      return;
    }

    let ancho = 0;
    let alto = 0;
    let visible = true;
    let particulas = [];
    const puntero = { x: 0, y: 0, r: 140, activo: false };

    function medir() {
      const dpr = Math.min(window.devicePixelRatio || 1, angosta.matches ? 1.5 : 2);
      ancho = lienzo.clientWidth;
      alto = lienzo.clientHeight;
      if (!ancho || !alto) return;
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particulas = repartir({ ancho, alto, caja: lienzo.getBoundingClientRect(), angosta: angosta.matches });
      colocar(0);
      dibujar();
    }

    function colocar(dt) {
      const R = puntero.r;
      particulas.forEach((p) => {
        p.fase += p.w * dt;
        let baseX;
        let baseY;
        if (p.a !== undefined) {
          const u = p.a * Math.cos(p.fase);
          const v = p.a * p.achatado * Math.sin(p.fase);
          baseX = p.cx + u * p.cos - v * p.sen;
          baseY = p.cy + u * p.sen + v * p.cos;
        } else {
          baseX = p.hx + Math.cos(p.fase) * 1.6;
          baseY = p.hy + Math.sin(p.fase * 1.3) * 1.6;
        }
        if (dt > 0) {
          if (puntero.activo) {
            const ex = baseX + p.dx - puntero.x;
            const ey = baseY + p.dy - puntero.y;
            const d2 = ex * ex + ey * ey;
            if (d2 < R * R && d2 > 0.01) {
              const d = Math.sqrt(d2);
              const f = (1 - d / R) ** 2 * 2400;
              const nx = ex / d;
              const ny = ey / d;
              // Empuja hacia afuera y un poco de lado: se arremolina en vez de rebotar.
              p.vx += (nx * f - ny * f * 0.45) * dt;
              p.vy += (ny * f + nx * f * 0.45) * dt;
            }
          }
          // Un resorte las devuelve a su sitio.
          p.vx += (-9 * p.dx - 4.2 * p.vx) * dt;
          p.vy += (-9 * p.dy - 4.2 * p.vy) * dt;
          p.dx += p.vx * dt;
          p.dy += p.vy * dt;
        }
        p.x = baseX + p.dx;
        p.y = baseY + p.dy;
      });
    }

    function dibujar() {
      ctx.clearRect(0, 0, ancho, alto);
      GRUPOS.forEach((grupo, g) => {
        ctx.fillStyle = grupo.color;
        ctx.globalAlpha = grupo.alfa;
        ctx.beginPath();
        particulas.forEach((p) => {
          if (p.g !== g) return;
          // Las que van deprisa se agrandan un poco, como si dejaran estela.
          const r = p.r + Math.min(1.4, Math.hypot(p.vx, p.vy) / 220);
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        });
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    let cuadro = 0;
    let antes = 0;
    const activo = () => visible && !document.hidden && !enPausa;

    function paso(ahora) {
      cuadro = 0;
      const dt = Math.min(0.05, (ahora - antes) / 1000 || 0.016);
      antes = ahora;
      colocar(dt);
      dibujar();
      if (activo()) cuadro = requestAnimationFrame(paso);
    }

    function arrancar() {
      if (cuadro || !activo()) return;
      antes = performance.now();
      cuadro = requestAnimationFrame(paso);
    }

    function mover(evento) {
      const caja = lienzo.getBoundingClientRect();
      puntero.x = evento.clientX - caja.left;
      puntero.y = evento.clientY - caja.top;
      puntero.r = evento.pointerType === 'mouse' ? 140 : 100;
      puntero.activo = true;
      arrancar();
    }
    function soltar() {
      puntero.activo = false;
    }
    zona.addEventListener('pointermove', mover, { passive: true });
    zona.addEventListener('pointerdown', mover, { passive: true });
    zona.addEventListener('pointerleave', soltar);
    zona.addEventListener('pointercancel', soltar);
    zona.addEventListener('pointerup', (evento) => {
      if (evento.pointerType !== 'mouse') soltar();
    });

    document.addEventListener('visibilitychange', arrancar);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entradas) => {
          visible = entradas.some((e) => e.isIntersecting);
          arrancar();
        },
        { rootMargin: '100px' },
      ).observe(lienzo);
    }
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        medir();
        arrancar();
      }).observe(lienzo);
    } else {
      window.addEventListener('resize', medir);
    }

    campos.push(arrancar);
    medir();
    arrancar();
  }

  // El botón de pausa (en escena.js) avisa con este evento.
  document.addEventListener('orbita:pausa', () => {
    enPausa = raiz.classList.contains('en-pausa');
    if (!enPausa) campos.forEach((arrancar) => arrancar());
  });

  const nuevo = (extra) => ({ dx: 0, dy: 0, vx: 0, vy: 0, x: 0, y: 0, ...extra });

  // Portada: órbitas inclinadas alrededor del teléfono.
  const escena = document.querySelector('.portada-escena');
  const portada = document.querySelector('.portada');
  if (escena && portada) {
    campo({
      contenedor: escena,
      zona: portada,
      clase: 'particulas',
      repartir({ ancho, alto, caja, angosta: movil }) {
        let cx = ancho / 2;
        let cy = alto / 2;
        const telefono = escena.querySelector('.telefono-hero');
        if (telefono) {
          const t = telefono.getBoundingClientRect();
          cx = t.left + t.width / 2 - caja.left;
          cy = t.top + t.height / 2 - caja.top;
        }
        const radio = Math.min(ancho, alto) * 0.5;
        const total = Math.min(movil ? 600 : 1300, Math.round((ancho * alto) / 170));
        const anillos = 18;
        const radios = Array.from({ length: anillos }, (_, i) => radio * (0.2 + (0.85 * i) / (anillos - 1)));
        const suma = radios.reduce((s, a) => s + a, 0);
        const lista = [];
        radios.forEach((a, i) => {
          const cuantas = Math.max(6, Math.round((total * a) / suma));
          const inclinacion = -0.45 + (Math.random() - 0.5) * 0.14;
          for (let k = 0; k < cuantas; k += 1) {
            const tuyo = Math.random() < 0.05;
            lista.push(
              nuevo({
                cx,
                cy,
                // Una pequeña dispersión mantiene la forma de órbita sin que parezcan rieles.
                a: a * (1 + (Math.random() - 0.5) * 0.1),
                achatado: 0.7,
                fase: Math.random() * Math.PI * 2,
                // Más cerca del centro, más rápido; la mitad gira para cada lado.
                w: ((i % 2 ? 1 : -1) * 0.5) / Math.sqrt(a / 100),
                cos: Math.cos(inclinacion),
                sen: Math.sin(inclinacion),
                g: tuyo ? 2 : Math.random() < 0.45 ? 1 : 0,
                r: tuyo ? 2.4 : 1 + Math.random() * 1.3,
              }),
            );
          }
        });
        return lista;
      },
    });
  }

  // Preguntas: un signo de interrogación de puntos detrás de las tarjetas.
  const burbujas = document.querySelector('.burbujas');
  const seccion = burbujas && burbujas.closest('section');
  if (burbujas && seccion) {
    // El signo se dibuja una vez en una máscara y los puntos caen donde hay tinta.
    const ASPECTO = 0.62;
    const mascara = (() => {
      const alto = 480;
      const ancho = Math.round(alto * ASPECTO);
      const m = document.createElement('canvas');
      m.width = ancho;
      m.height = alto;
      const c = m.getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#000';
      c.strokeStyle = '#000';
      c.lineWidth = alto * 0.115;
      c.lineCap = 'round';
      c.beginPath();
      const cx = ancho / 2;
      const cy = alto * 0.3;
      const r = ancho * 0.36;
      const fin = 0.62;
      c.arc(cx, cy, r, Math.PI * 1.04, Math.PI * 2 + fin);
      c.quadraticCurveTo(cx + r * Math.cos(fin) * 0.15, alto * 0.54, cx, alto * 0.62);
      c.lineTo(cx, alto * 0.7);
      c.stroke();
      c.beginPath();
      c.arc(cx, alto * 0.915, alto * 0.068, 0, Math.PI * 2);
      c.fill();
      return { ancho, alto, datos: c.getImageData(0, 0, ancho, alto).data };
    })();
    const hayTinta = (u, v) => {
      const x = Math.min(mascara.ancho - 1, Math.floor(u * mascara.ancho));
      const y = Math.min(mascara.alto - 1, Math.floor(v * mascara.alto));
      return mascara.datos[(y * mascara.ancho + x) * 4 + 3] > 128;
    };

    const dos = burbujas.parentElement;
    campo({
      contenedor: dos,
      zona: seccion,
      clase: 'particulas-signo',
      repartir({ ancho, alto, caja, angosta: movil }) {
        const b = burbujas.getBoundingClientRect();
        // En pantalla ancha va en el fondo, entre el texto y las tarjetas, y se mete
        // un poco bajo los dos lados. En celular las tarjetas lo taparían: va arriba.
        const texto = burbujas.parentElement.querySelector('.fijo').getBoundingClientRect();
        const cx = (movil ? b.left + b.width / 2 : (texto.right + b.left) / 2) - caja.left;
        const gAlto = movil ? Math.min(270, ancho / ASPECTO) : Math.min(alto * 0.94, b.height * 1.5, ancho / ASPECTO);
        const cy = movil ? b.top - 140 - caja.top : b.top + b.height / 2 - caja.top;
        const gAncho = gAlto * ASPECTO;
        const x0 = cx - gAncho / 2;
        const y0 = cy - gAlto / 2;
        const total = Math.min(movil ? 2200 : 5200, Math.round((gAncho * gAlto * 0.26) / 5));
        const lista = [];
        let intentos = 0;
        while (lista.length < total && intentos < total * 12) {
          intentos += 1;
          const u = Math.random();
          const v = Math.random();
          if (!hayTinta(u, v)) continue;
          const punto = v > 0.83; // el punto de abajo es ámbar: lo tuyo
          lista.push(
            nuevo({
              hx: x0 + u * gAncho,
              hy: y0 + v * gAlto,
              fase: Math.random() * Math.PI * 2,
              w: 0.5 + Math.random() * 0.9,
              g: punto ? 2 : Math.random() < 0.4 ? 1 : 0,
              r: punto ? 1.6 : 0.9 + Math.random() * 0.9,
            }),
          );
        }
        return lista;
      },
    });
  }
})();
