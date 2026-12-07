// Las cuentas de la calculadora de la página. Repiten las reglas de la app
// (apps/mobile/src/domain/aporte.ts y retiro.ts): si cambian allá, cambian aquí.
// calculo.test.js revisa que den lo mismo que los ejemplos del diseño.

(function (raiz) {
  const MIN_PERSONAS = 5;
  const MAX_PERSONAS = 15;
  const MAX_CUOTA = 999999;
  const COMISION_DE_DEPOSITO = 0.005;
  const COMISION_ORBITA = 0.01;
  const COMISION_DE_RETIRO = 45;

  const limitar = (n, min, max) => Math.min(max, Math.max(min, n));

  // Todo se calcula en centavos enteros para que no aparezcan errores de decimales.
  function calcular(personas, cuota, turno) {
    const n = limitar(Math.round(personas) || MIN_PERSONAS, MIN_PERSONAS, MAX_PERSONAS);
    const c = limitar(Math.round(cuota) || 0, 0, MAX_CUOTA);
    const miTurno = limitar(Math.round(turno) || 1, 1, n);

    const cuotaCent = c * 100;
    const depositoCent = Math.round(cuotaCent * COMISION_DE_DEPOSITO);
    const boteCent = cuotaCent * n;
    const orbitaCent = Math.round(boteCent * COMISION_ORBITA);
    const retiroCent = COMISION_DE_RETIRO * 100;
    const recibesCent = boteCent - orbitaCent - retiroCent;

    return {
      personas: n,
      cuota: c,
      turno: miTurno,
      cadaSemana: (cuotaCent + depositoCent) / 100,
      comisionDeDeposito: depositoCent / 100,
      bote: boteCent / 100,
      comisionOrbita: orbitaCent / 100,
      comisionDeRetiro: COMISION_DE_RETIRO,
      recibes: recibesCent / 100,
      comisionesEnTotal: (depositoCent * n + orbitaCent + retiroCent) / 100,
      // Con una cuota muy chica las comisiones se comerían todo el bote.
      alcanza: recibesCent > 0,
    };
  }

  const api = { calcular, MIN_PERSONAS, MAX_PERSONAS, MAX_CUOTA };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.Orbita = api;
  }
})(this);
