// Se corre con:  node --test apps/landing/calculo.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { calcular } = require('./calculo.js');

test('el círculo de ejemplo del diseño: 15 personas, $600', () => {
  const r = calcular(15, 600, 13);
  assert.equal(r.cadaSemana, 603);
  assert.equal(r.comisionDeDeposito, 3);
  assert.equal(r.bote, 9000);
  assert.equal(r.comisionOrbita, 90);
  assert.equal(r.comisionDeRetiro, 45);
  assert.equal(r.recibes, 8865);
  assert.equal(r.comisionesEnTotal, 180);
  assert.equal(r.alcanza, true);
});

test('los centavos no se desvían', () => {
  const r = calcular(7, 333, 1);
  assert.equal(r.comisionDeDeposito, 1.67);
  assert.equal(r.cadaSemana, 334.67);
  assert.equal(r.comisionOrbita, 23.31);
  assert.equal(r.recibes, 2262.69);
});

test('personas y turno no se salen del rango', () => {
  assert.equal(calcular(3, 600, 1).personas, 5);
  assert.equal(calcular(40, 600, 1).personas, 15);
  assert.equal(calcular(8, 600, 12).turno, 8);
  assert.equal(calcular(8, 600, 0).turno, 1);
});

test('con una cuota que no cubre las comisiones, avisa', () => {
  assert.equal(calcular(5, 9, 1).alcanza, false);
  assert.equal(calcular(5, 10, 1).alcanza, true);
  assert.equal(calcular(5, 0, 1).alcanza, false);
});
