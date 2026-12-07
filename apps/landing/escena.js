// Las ilustraciones isométricas de la página. Se dibujan con SVG: no hay
// imágenes que descargar y se ven nítidas en cualquier pantalla.
// Misma regla de color que la app: cobalto es el grupo, ámbar es lo tuyo.

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = Math.cos(Math.PI / 6);
  const S = 0.5;

  // De coordenadas del piso (x, y) y altura z a la pantalla.
  const P = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
  const xy = (x, y, z) => P(x, y, z).map((n) => n.toFixed(1)).join(' ');

  function el(padre, nombre, atributos = {}) {
    const nodo = document.createElementNS(NS, nombre);
    Object.entries(atributos).forEach(([k, v]) => nodo.setAttribute(k, v));
    padre.append(nodo);
    return nodo;
  }

  const TONOS = {
    blanco: { lado: 'url(#g-blanco)', tapa: '#ffffff', izq: '#e3eaf8', der: '#cbd6ee' },
    cobalto: { lado: 'url(#g-cobalto)', tapa: '#6c84f0', izq: '#3a56e0', der: '#2338b0' },
    ambar: { lado: 'url(#g-ambar)', tapa: '#ffc24d', izq: '#f09c12', der: '#c27400' },
    noche: { lado: 'url(#g-noche)', tapa: '#39427a', izq: '#262e5c', der: '#1b2140' },
  };

  // Los degradados se definen una sola vez para todas las ilustraciones.
  function definiciones() {
    const svg = el(document.body, 'svg', { width: 0, height: 0, 'aria-hidden': 'true', class: 'definiciones' });
    const defs = el(svg, 'defs');
    const lineal = (id, paradas) => {
      const g = el(defs, 'linearGradient', { id, x1: 0, x2: 1, y1: 0, y2: 0 });
      paradas.forEach(([o, c]) => el(g, 'stop', { offset: o, 'stop-color': c }));
    };
    lineal('g-blanco', [[0, '#eef2fc'], [0.35, '#ffffff'], [1, '#c3cfea']]);
    lineal('g-cobalto', [[0, '#3f5be4'], [0.35, '#5b75ee'], [1, '#1f329f']]);
    lineal('g-ambar', [[0, '#f29d0f'], [0.35, '#ffba38'], [1, '#b56c00']]);
    lineal('g-noche', [[0, '#2b3468'], [0.35, '#3d4885'], [1, '#161b36']]);
    const bola = (id, a, b) => {
      const g = el(defs, 'radialGradient', { id, cx: 0.35, cy: 0.3, r: 0.8 });
      el(g, 'stop', { offset: 0, 'stop-color': a });
      el(g, 'stop', { offset: 1, 'stop-color': b });
    };
    bola('b-blanco', '#ffffff', '#c3cfea');
    bola('b-cobalto', '#8399ff', '#2338b0');
    bola('b-ambar', '#ffd27a', '#cf7c00');
    bola('b-sombra', 'rgba(41,56,120,0.28)', 'rgba(41,56,120,0)');
  }

  // `luz` corre la sombra hacia un lado; con 0 queda justo debajo del objeto.
  function sombra(padre, x, y, r, z = 0, luz = 0.25) {
    const [X, Y] = P(x, y, z);
    el(padre, 'ellipse', { cx: X + r * luz, cy: Y + r * 0.12, rx: r * 1.7, ry: r, fill: 'url(#b-sombra)' });
  }

  function cilindro(padre, x, y, z, r, h, tono = 'blanco') {
    const t = TONOS[tono];
    const [X, Y] = P(x, y, z);
    const rx = r * 1.2247;
    const ry = r * 0.7071;
    el(padre, 'path', {
      d: `M ${X - rx} ${Y - h} L ${X - rx} ${Y} A ${rx} ${ry} 0 0 0 ${X + rx} ${Y} L ${X + rx} ${Y - h} Z`,
      fill: t.lado,
    });
    el(padre, 'ellipse', { cx: X, cy: Y - h, rx, ry, fill: t.tapa });
  }

  function caja(padre, x, y, z, ancho, fondo, alto, tono = 'blanco') {
    const t = TONOS[tono];
    const cara = (puntos, color) =>
      el(padre, 'path', { d: `M ${puntos.map((p) => xy(...p)).join(' L ')} Z`, fill: color, stroke: color, 'stroke-width': 0.6, 'stroke-linejoin': 'round' });
    const x2 = x + ancho;
    const y2 = y + fondo;
    const z2 = z + alto;
    cara([[x, y2, z], [x2, y2, z], [x2, y2, z2], [x, y2, z2]], t.izq);
    cara([[x2, y, z], [x2, y2, z], [x2, y2, z2], [x2, y, z2]], t.der);
    cara([[x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2]], t.tapa);
  }

  function esfera(padre, x, y, z, r, tono = 'blanco') {
    const [X, Y] = P(x, y, z);
    el(padre, 'circle', { cx: X, cy: Y, r, fill: `url(#b-${tono})` });
  }

  function persona(padre, x, y, tono = 'blanco', detalle = 'cobalto') {
    sombra(padre, x, y, 26);
    cilindro(padre, x, y, 0, 23, 9, 'blanco');
    cilindro(padre, x, y, 9, 13, 27, tono);
    cilindro(padre, x, y, 21, 13.4, 5, detalle);
    esfera(padre, x, y, 49, 13.5, tono);
  }

  // Un tubo por el piso: tres trazos encimados para dar volumen.
  function tubo(padre, d) {
    const trazo = (color, ancho, dy, opacidad = 1) =>
      el(padre, 'path', { d, fill: 'none', stroke: color, 'stroke-width': ancho, 'stroke-linecap': 'round', transform: `translate(0 ${dy})`, opacity: opacidad });
    trazo('#b9c6e6', 11, 3);
    trazo('#e4ebfa', 10, 0);
    trazo('#ffffff', 3.5, -2);
  }

  function moneda(padre, tono) {
    const t = TONOS[tono];
    el(padre, 'ellipse', { cx: 0, cy: 2.5, rx: 11, ry: 6.5, fill: t.der });
    el(padre, 'ellipse', { cx: 0, cy: -1, rx: 11, ry: 6.5, fill: t.tapa });
  }

  // Una moneda que recorre un camino una y otra vez.
  function viajera(padre, d, tono, espera, duracion = 3) {
    const g = el(padre, 'g', { opacity: 0 });
    moneda(g, tono);
    el(g, 'animateMotion', { path: d, dur: `${duracion}s`, begin: `${espera}s`, repeatCount: 'indefinite' });
    el(g, 'animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;0.12;0.85;1', dur: `${duracion}s`, begin: `${espera}s`, repeatCount: 'indefinite' });
  }

  // Un grupo que sube y baja despacio.
  function flotante(padre, dibujar, amplitud = 8, duracion = 5, espera = 0) {
    const g = el(padre, 'g');
    dibujar(g);
    el(g, 'animateTransform', {
      attributeName: 'transform', type: 'translate', values: `0 0; 0 ${-amplitud}; 0 0`,
      dur: `${duracion}s`, begin: `${espera}s`, repeatCount: 'indefinite',
      calcMode: 'spline', keySplines: '.45 0 .55 1; .45 0 .55 1',
    });
  }

  // El bote: un frasco de vidrio con las monedas del grupo adentro.
  function frasco(padre, x, y, z, monedas) {
    for (let i = 0; i < monedas; i += 1) cilindro(padre, x, y, z + 4 + i * 11, 30, 8, 'cobalto');
    const [X, Y] = P(x, y, z);
    const rx = 42 * 1.2247;
    const ry = 42 * 0.7071;
    el(padre, 'path', {
      d: `M ${X - rx} ${Y - 92} L ${X - rx} ${Y} A ${rx} ${ry} 0 0 0 ${X + rx} ${Y} L ${X + rx} ${Y - 92}`,
      fill: 'rgba(190,206,245,0.22)', stroke: '#aebde6', 'stroke-width': 1.5,
    });
    el(padre, 'ellipse', { cx: X, cy: Y - 92, rx, ry, fill: 'none', stroke: '#aebde6', 'stroke-width': 3 });
    el(padre, 'path', { d: `M ${X - rx + 10} ${Y - 74} L ${X - rx + 10} ${Y - 2}`, stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.8 });
  }

  // Una marca de "listo" sobre una bolita.
  function palomita(padre, x, y, z, tono = 'cobalto', r = 15) {
    const [X, Y] = P(x, y, z);
    esfera(padre, x, y, z, r, tono);
    el(padre, 'path', { d: `M ${X - r * 0.45} ${Y} l ${r * 0.32} ${r * 0.34} l ${r * 0.6} ${-r * 0.65}`, fill: 'none', stroke: '#fff', 'stroke-width': r * 0.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  }

  // La marca (la Ó con su turno) flotando.
  function simbolo(padre, X, Y, escala, aro = '#2f4bd8') {
    const g = el(padre, 'g', { transform: `translate(${X} ${Y}) scale(${escala})` });
    el(g, 'circle', { cx: 0, cy: 6, r: 27, fill: 'none', stroke: aro, 'stroke-width': 15 });
    el(g, 'circle', { cx: 16, cy: -41, r: 9.5, fill: '#e08700' });
  }

  const ESCENAS = {
    // La portada: el círculo completo, con las cuotas viajando al bote.
    circulo(svg) {
      svg.setAttribute('viewBox', '-260 -272 520 424');
      const R = 172;
      const gente = Array.from({ length: 8 }, (_, i) => {
        const a = ((i * 45 + 22.5) * Math.PI) / 180;
        return { x: R * Math.cos(a), y: R * Math.sin(a), mia: i === 0 };
      });

      el(svg, 'ellipse', { cx: 0, cy: 0, rx: R * 1.2247, ry: R * 0.7071, fill: 'none', stroke: '#c3cfea', 'stroke-width': 13, transform: 'translate(0 3)' });
      el(svg, 'ellipse', { cx: 0, cy: 0, rx: R * 1.2247, ry: R * 0.7071, fill: 'none', stroke: '#eef3fe', 'stroke-width': 11 });
      gente.forEach((g) => tubo(svg, `M ${xy(g.x, g.y, 0)} L ${xy(0, 0, 0)}`));
      gente.forEach((g, i) => {
        const desde = xy(g.x * 0.82, g.y * 0.82, 6);
        const hasta = xy(g.x * 0.28, g.y * 0.28, 6);
        // A ti el bote te llega; a los demás, de ellos sale su cuota.
        if (g.mia) viajera(svg, `M ${hasta} L ${desde}`, 'ambar', 0.4, 2.4);
        else viajera(svg, `M ${desde} L ${hasta}`, 'cobalto', (i * 0.55) % 3.2, 3.2);
      });

      const piezas = gente.map((g) => ({
        fondo: g.x + g.y,
        dibujar: () => persona(svg, g.x, g.y, g.mia ? 'ambar' : 'blanco', g.mia ? 'blanco' : 'cobalto'),
      }));
      piezas.push({
        fondo: 0,
        dibujar: () => {
          sombra(svg, 0, 0, 70);
          cilindro(svg, 0, 0, 0, 64, 12);
          cilindro(svg, 0, 0, 12, 52, 8);
          frasco(svg, 0, 0, 20, 5);
        },
      });
      piezas.sort((a, b) => a.fondo - b.fondo).forEach((p) => p.dibujar());

      flotante(svg, (g) => simbolo(g, 0, -178, 0.95), 10, 5.5);
      flotante(svg, (g) => { caja(g, -215, 40, 95, 62, 8, 78); palomita(g, -183, 49, 138); }, 7, 4.6, 0.6);
      flotante(svg, (g) => {
        caja(g, 40, -215, 70, 8, 70, 60);
        caja(g, 40, -215, 116, 9, 70, 14, 'cobalto');
        for (let f = 0; f < 2; f += 1) {
          for (let c = 0; c < 3; c += 1) caja(g, 48, -205 + c * 19, 80 + f * 17, 2, 11, 9, f === 0 && c === 1 ? 'ambar' : 'blanco');
        }
      }, 7, 5.2, 1.2);
      flotante(svg, (g) => esfera(g, -150, -150, 60, 13, 'cobalto'), 12, 4, 0.3);
      flotante(svg, (g) => esfera(g, 175, 160, 70, 9, 'blanco'), 9, 3.8, 1);
    },

    // La cuota queda apartada: el bote cerrado con candado.
    apartado(svg) {
      svg.setAttribute('viewBox', '-200 -196 390 296');
      tubo(svg, `M ${xy(-170, 40)} L ${xy(0, 40)} L ${xy(0, 0)}`);
      tubo(svg, `M ${xy(0, 0)} L ${xy(0, -150)}`);
      viajera(svg, `M ${xy(-160, 40, 6)} L ${xy(-30, 40, 6)}`, 'cobalto', 0, 2.6);
      viajera(svg, `M ${xy(-160, 40, 6)} L ${xy(-30, 40, 6)}`, 'cobalto', 1.3, 2.6);
      // Del otro lado también llegan cuotas: las de los demás del grupo.
      viajera(svg, `M ${xy(0, -150, 6)} L ${xy(0, -30, 6)}`, 'cobalto', 0.6, 2.6);
      viajera(svg, `M ${xy(0, -150, 6)} L ${xy(0, -30, 6)}`, 'cobalto', 1.9, 2.6);
      sombra(svg, 0, 0, 80, 0, 0);
      caja(svg, -70, -70, 0, 140, 140, 14);
      frasco(svg, 0, 0, 14, 6);
      flotante(svg, (g) => {
        const [X, Y] = P(0, 0, 148);
        el(g, 'path', { d: `M ${X - 13} ${Y - 8} v -10 a 13 13 0 0 1 26 0 v 10`, fill: 'none', stroke: '#aebde6', 'stroke-width': 8 });
        el(g, 'rect', { x: X - 23, y: Y - 11, width: 46, height: 36, rx: 9, fill: 'url(#g-noche)' });
        el(g, 'circle', { cx: X, cy: Y + 4, r: 5, fill: '#fff' });
        el(g, 'rect', { x: X - 2, y: Y + 6, width: 4, height: 10, rx: 2, fill: '#fff' });
      });
    },

    // Todo el grupo a la vista: un tablero con quién ya puso.
    grupo(svg) {
      svg.setAttribute('viewBox', '-190 -256 440 366');
      sombra(svg, -20, -30, 110);
      caja(svg, -110, -60, 0, 190, 14, 160);
      caja(svg, -110, -60, 138, 190, 15, 22, 'cobalto');
      for (let i = 0; i < 4; i += 1) {
        const z = 108 - i * 30;
        esfera(svg, -86, -46, z + 6, 10, 'blanco');
        caja(svg, -62, -46, z, 80, 2, 11, 'blanco');
        if (i < 3) palomita(svg, 52, -46, z + 6, 'cobalto', 11);
        else esfera(svg, 52, -46, z + 6, 11, 'blanco');
      }
      persona(svg, -70, 60);
      persona(svg, 10, 75);
      persona(svg, 90, 55);
      flotante(svg, (g) => palomita(g, 110, -50, 140, 'cobalto', 20));
    },

    // Tu turno: las monedas del grupo llegan a ti.
    turno(svg) {
      svg.setAttribute('viewBox', '-195 -168 385 318');
      tubo(svg, `M ${xy(-120, -60)} L ${xy(0, -60)} L ${xy(0, 40)}`);
      tubo(svg, `M ${xy(-120, 40)} L ${xy(0, 40)}`);
      tubo(svg, `M ${xy(0, 40)} L ${xy(90, 40)}`);
      viajera(svg, `M ${xy(-110, -60, 6)} L ${xy(0, -60, 6)} L ${xy(0, 40, 6)} L ${xy(66, 40, 6)}`, 'ambar', 0, 3.4);
      viajera(svg, `M ${xy(-110, 40, 6)} L ${xy(66, 40, 6)}`, 'ambar', 1.2, 3.4);
      persona(svg, -125, -60);
      persona(svg, -125, 40);
      sombra(svg, 110, 40, 60);
      cilindro(svg, 110, 40, 0, 48, 16);
      cilindro(svg, 110, 40, 16, 20, 40, 'ambar');
      cilindro(svg, 110, 40, 35, 20.4, 7, 'blanco');
      esfera(svg, 110, 40, 76, 21, 'ambar');
      for (let i = 0; i < 5; i += 1) cilindro(svg, 40, 130, i * 10, 24, 7, 'ambar');
      flotante(svg, (g) => palomita(g, 110, 40, 140, 'ambar', 18));
    },

    // El cierre (sobre fondo oscuro): de tu teléfono salen mensajes al grupo.
    compartir(svg) {
      svg.setAttribute('viewBox', '-250 -262 500 430');

      // Dos órbitas de fondo, cada una con su punto dando la vuelta.
      const orbita = (rx, ry, tono, segundos) => {
        const d = `M ${-rx} 0 a ${rx} ${ry} 0 1 0 ${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
        el(svg, 'path', { d, fill: 'none', stroke: '#8399ff', 'stroke-width': 1.5, opacity: 0.35 });
        const punto = el(svg, 'circle', { r: 6, fill: `url(#b-${tono})` });
        el(punto, 'animateMotion', { path: d, dur: `${segundos}s`, repeatCount: 'indefinite' });
      };
      orbita(238, 137, 'blanco', 18);
      orbita(180, 104, 'cobalto', 12);

      const amigos = [[-150, -20], [-30, -150], [150, -30], [40, 150]];
      amigos.forEach(([x, y]) => tubo(svg, `M ${xy(0, 0)} L ${xy(x, y)}`));

      // Un mensaje: un globo con dos renglones.
      const mensajero = (d, espera) => {
        const g = el(svg, 'g', { opacity: 0 });
        el(g, 'path', { d: 'M -17 -26 h 34 a 7 7 0 0 1 7 7 v 12 a 7 7 0 0 1 -7 7 h -26 l -10 8 l 2 -9 a 7 7 0 0 1 -7 -6 v -12 a 7 7 0 0 1 7 -7 z', fill: '#fff' });
        el(g, 'path', { d: 'M -13 -17 h 24 M -13 -9 h 15', stroke: '#2f4bd8', 'stroke-width': 3.5, 'stroke-linecap': 'round' });
        el(g, 'animateMotion', { path: d, dur: '3.6s', begin: `${espera}s`, repeatCount: 'indefinite' });
        el(g, 'animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;0.15;0.85;1', dur: '3.6s', begin: `${espera}s`, repeatCount: 'indefinite' });
      };

      const amigo = ([x, y], i) => {
        persona(svg, x, y);
        flotante(svg, (g) => palomita(g, x, y, 88, 'cobalto', 12), 6, 3.6, i * 0.7);
      };

      const telefono = () => {
        cilindro(svg, 0, 0, 0, 62, 12, 'noche');
        cilindro(svg, 0, 0, 12, 50, 8);
        caja(svg, -46, -9, 20, 92, 18, 172);
        // La pantalla y sus globos van pegados a la cara de enfrente.
        const placa = (x1, x2, z1, z2, color) =>
          el(svg, 'path', { d: `M ${xy(x1, 9, z1)} L ${xy(x2, 9, z1)} L ${xy(x2, 9, z2)} L ${xy(x1, 9, z2)} Z`, fill: color, stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round' });
        placa(-39, 39, 28, 184, '#2f4bd8');
        placa(-12, 12, 173, 177, '#1b2140');
        placa(-31, 17, 132, 156, '#ffffff');
        placa(-8, 31, 100, 120, '#8399ff');
        placa(-31, 8, 68, 88, '#ffffff');
        placa(-31, 31, 38, 52, '#ffc24d');
      };

      amigos.slice(0, 2).forEach(amigo);
      telefono();
      amigos.forEach(([x, y], i) => mensajero(`M ${xy(x * 0.3, y * 0.3, 10)} L ${xy(x * 0.8, y * 0.8, 10)}`, i * 0.9));
      persona(svg, -45, 100, 'ambar', 'blanco');
      amigos.slice(2).forEach((a, i) => amigo(a, i + 2));
      flotante(svg, (g) => simbolo(g, 0, -214, 0.62, '#8399ff'), 9, 5);
    },
  };

  definiciones();
  const dibujos = [...document.querySelectorAll('svg[data-escena]')];
  dibujos.forEach((svg) => ESCENAS[svg.dataset.escena](svg));

  // El movimiento se puede pausar, y no arranca si el sistema pide reducirlo.
  const boton = document.getElementById('pausa');
  let enPausa = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fueraDeVista = new Set();
  function aplicar() {
    dibujos.forEach((svg) => {
      if (enPausa || fueraDeVista.has(svg)) {
        // En pausa desde el inicio, se adelanta para que se vean las monedas.
        if (svg.getCurrentTime() < 0.1) svg.setCurrentTime(1.6);
        svg.pauseAnimations();
      } else svg.unpauseAnimations();
    });
    boton.textContent = enPausa ? 'Reanudar animación' : 'Pausar animación';
    // Otros adornos (las partículas de la portada) siguen la misma pausa.
    document.documentElement.classList.toggle('en-pausa', enPausa);
    document.dispatchEvent(new CustomEvent('orbita:pausa'));
  }
  boton.hidden = false;
  boton.addEventListener('click', () => {
    enPausa = !enPausa;
    aplicar();
  });
  aplicar();

  if ('IntersectionObserver' in window) {
    const vigia = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) fueraDeVista.delete(e.target);
        else fueraDeVista.add(e.target);
      });
      aplicar();
    }, { rootMargin: '100px' });
    dibujos.forEach((svg) => vigia.observe(svg));
  }

  // Las tarjetas de preguntas entran una tras otra al llegar a ellas.
  const preguntas = document.querySelector('.burbujas');
  if (preguntas && !enPausa && 'IntersectionObserver' in window) {
    preguntas.classList.add('por-entrar');
    new IntersectionObserver((entradas, observador) => {
      if (!entradas[0].isIntersecting) return;
      preguntas.classList.remove('por-entrar');
      observador.disconnect();
    }, { threshold: 0.2 }).observe(preguntas);
  }
})();
