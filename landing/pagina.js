// La calculadora con la rueda y los botones de la página.

(function () {
  // Pon aquí el enlace de tu lista de espera (un formulario o un chat de
  // WhatsApp). Mientras esté vacío, el botón "Avísenme" no se muestra.
  const ENLACE_DE_AVISO = '';

  const { calcular, MIN_PERSONAS, MAX_PERSONAS } = window.Orbita;
  const $ = (id) => document.getElementById(id);

  const conCentavos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  const sinCentavos = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  });
  const pesos = (n) => conCentavos.format(n);
  const pesosCortos = (n) => (Number.isInteger(n) ? sinCentavos.format(n) : pesos(n));

  const campoCuota = $('cuota');
  const campoTurno = $('turno');
  const rueda = $('rueda');

  let personas = MAX_PERSONAS;

  // Un pequeño salto en el número cuando cambia, para que se note qué se movió.
  function escribir(id, texto) {
    const nodo = $(id);
    if (nodo.textContent === String(texto)) return;
    nodo.textContent = texto;
    if (nodo.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodo.animate([{ transform: 'translateY(5px)', opacity: 0.35 }, { transform: 'none', opacity: 1 }], {
        duration: 260,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      });
    }
  }

  // 0° es arriba y crece como las manecillas del reloj (igual que en la app).
  function punto(radio, grados) {
    const rad = (grados * Math.PI) / 180;
    return `${(160 + radio * Math.sin(rad)).toFixed(2)} ${(160 - radio * Math.cos(rad)).toFixed(2)}`;
  }

  function arco(indice, total) {
    const paso = 360 / total;
    const desde = indice * paso + 1.5;
    const hasta = (indice + 1) * paso - 1.5;
    return `M ${punto(140, desde)} A 140 140 0 0 1 ${punto(140, hasta)}`;
  }

  function dibujarRueda(total, turno) {
    if (rueda.childElementCount !== total) {
      rueda.replaceChildren();
      for (let i = 0; i < total; i += 1) {
        const trazo = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        trazo.setAttribute('d', arco(i, total));
        trazo.addEventListener('click', () => {
          campoTurno.value = String(i + 1);
          actualizar();
        });
        rueda.append(trazo);
      }
    }
    [...rueda.children].forEach((trazo, i) => {
      const semana = i + 1;
      trazo.setAttribute('class', semana < turno ? 'antes' : semana === turno ? 'tuyo' : 'despues');
    });
  }

  function actualizar() {
    escribir('personas', personas);
    $('menos').disabled = personas <= MIN_PERSONAS;
    $('mas').disabled = personas >= MAX_PERSONAS;
    campoTurno.max = String(personas);
    const r = calcular(personas, Number(campoCuota.value), Number(campoTurno.value));
    campoTurno.value = String(r.turno);

    dibujarRueda(r.personas, r.turno);
    $('v-turno').textContent = r.turno;
    $('r-turno').textContent = r.turno;

    const grande = $('r-recibes');
    escribir('r-recibes', r.alcanza ? pesosCortos(r.recibes) : '—');
    grande.classList.toggle('largo', grande.textContent.length > 8);
    $('r-detalle').textContent = r.alcanza ? 'ya con comisiones' : 'Sube la cuota para ver el ejemplo';

    const monto = (n) => (r.alcanza ? pesos(n) : '—');
    const resta = (n) => (r.alcanza ? `−${pesos(n)}` : '—');
    $('t-resumen').textContent = `${r.personas} personas, ${pesosCortos(r.cuota)} por semana`;
    $('t-semana').textContent = monto(r.cadaSemana);
    $('t-bote').textContent = monto(r.bote);
    $('t-orbita').textContent = resta(r.comisionOrbita);
    $('t-retiro').textContent = resta(r.comisionDeRetiro);
    $('t-recibes').textContent = monto(r.recibes);
    $('t-total').textContent = monto(r.comisionesEnTotal);
  }

  // La calculadora no manda nada: Enter no debe recargar la página.
  campoCuota.form.addEventListener('submit', (evento) => evento.preventDefault());
  campoCuota.addEventListener('input', () => {
    campoCuota.value = campoCuota.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6);
    actualizar();
  });
  const cambiarPersonas = (cambio) => {
    personas = Math.min(MAX_PERSONAS, Math.max(MIN_PERSONAS, personas + cambio));
    actualizar();
  };
  $('menos').addEventListener('click', () => cambiarPersonas(-1));
  $('mas').addEventListener('click', () => cambiarPersonas(1));
  campoTurno.addEventListener('input', actualizar);
  actualizar();

  // Compartir: abre WhatsApp con el mensaje listo; la persona elige a quién.
  // La dirección de la página solo se agrega cuando ya está publicada.
  const publicada =
    location.protocol === 'https:' && !['localhost', '127.0.0.1'].includes(location.hostname);
  const mensaje =
    'Mira esto: Órbita, círculos de ahorro sin que nadie guarde el dinero. Todavía está en desarrollo.' +
    (publicada ? ` ${location.origin}${location.pathname}` : '');
  $('vista-mensaje').textContent = mensaje;
  document.querySelectorAll('[data-compartir]').forEach((boton) => {
    boton.href = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
    boton.target = '_blank';
    boton.rel = 'noopener';
  });

  if (ENLACE_DE_AVISO) {
    document.querySelectorAll('[data-aviso]').forEach((boton) => {
      boton.href = ENLACE_DE_AVISO;
      boton.hidden = false;
    });
  }
})();
