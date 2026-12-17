// `textoDeFallo` con eventos de diagnóstico reales (xdr del SDK 17), sin red ni cadenas inyectadas.
import { describe, expect, it } from 'vitest';
import { StrKey, xdr } from '@stellar/stellar-sdk';
import { textoDeFallo } from './circulo';
import { config } from './red';
import { traducirError } from './errores';

function eventoDeError(contrato: string, codigo = 10) {
  const ce = new xdr.ContractEvent({
    ext: xdr.ExtensionPoint.v0(),
    contractId: new xdr.ContractId(StrKey.decodeContract(contrato)),
    type: xdr.ContractEventType.diagnostic,
    body: xdr.ContractEventBody.v0(
      new xdr.ContractEventV0({
        topics: [xdr.ScVal.scvSymbol('error'), xdr.ScVal.scvError(xdr.ScError.sceContract(codigo))],
        data: xdr.ScVal.scvVoid(),
      }),
    ),
  });
  // Se pasa por XDR para tener exactamente lo que devuelve el RPC.
  const de = new xdr.DiagnosticEvent({ inSuccessfulContractCall: false, event: ce });
  return xdr.DiagnosticEvent.fromXDR(de.toXDR('base64'), 'base64');
}

const sim = (events: xdr.DiagnosticEvent[]) =>
  ({ error: 'HostError: Error(Contract, #10)', events, id: '1', latestLedger: 1 }) as unknown as Parameters<typeof textoDeFallo>[0];

describe('textoDeFallo', () => {
  it('marca el token cuando él emitió el error, y se traduce como saldo', () => {
    const t = textoDeFallo(sim([eventoDeError(config.token.contrato)]));
    expect(t).toContain(`[falla en: ${config.token.contrato}]`);
    expect(traducirError(new Error(t), { metodo: 'aportar' }).codigo).toBe('SaldoInsuficiente');
  });
  it('marca el círculo cuando él emitió el error, y se traduce como YaAporto', () => {
    const t = textoDeFallo(sim([eventoDeError(config.contratos.circulo)]));
    expect(t).toContain(`[falla en: ${config.contratos.circulo}]`);
    expect(traducirError(new Error(t), { metodo: 'aportar' }).codigo).toBe('YaAporto');
  });
  it('sin eventos devuelve el texto tal cual', () => {
    expect(textoDeFallo(sim([]))).toBe('HostError: Error(Contract, #10)');
  });
});
