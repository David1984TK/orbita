# Integración con Blend (testnet)

Prueba técnica: un depósito y un retiro en un pool de Blend, solo en **testnet**.
Responde al Entregable 3 del SOW (docs/roadmap.md, Parte 5). No usa Pollar.

## Por qué existe

El Fondo de Protección es un fondo de contingencia. En el futuro, el rendimiento
de las garantías podría ir al fondo. Esto demuestra que el contrato puede
depositar y retirar en Blend. **Nunca se ofrece rendimiento a los usuarios** y
nada de esto aplica a mainnet todavía.

## Qué usa

- Pool `TestnetV2`: `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF`
- Activo: XLM nativo de testnet (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`),
  que el pool acepta. Se obtiene con friendbot, sin faucet aparte.
- Direcciones tomadas de `blend-capital/blend-utils` (`testnet.contracts.json`).
- Depósito = petición `Supply` (sin pedir prestado); retiro = `Withdraw`.

## Cómo correrlo

```bash
cd integraciones/blend
npm install
npm test            # pruebas unitarias, sin red
npm run tipos       # revisión de tipos
npm run prueba      # corre contra testnet
```

`prueba` usa la identidad del CLI `orbita-blend` (se crea con
`stellar keys generate orbita-blend --network testnet --fund`). El secreto se lee
en memoria y no se imprime ni se guarda. Los hashes quedan en
`evidencia-testnet.log` con su enlace a stellar.expert.

## Archivos

- `src/blend.ts`: `depositar`, `retirar` (monto o `'todo'`) y `posicion`. El
  firmante (`Keypair`) se inyecta.
- `src/prueba-testnet.ts`: depósito, lectura, retiro total, lectura.
- `src/blend.test.ts`: conversión de montos y armado de la petición.

## Qué falta para usarlo en el contrato `fondo`

Hoy ni la garantía ni el fondo invierten nada. Falta:

1. Que `fondo` invoque `submit` del pool con `from`/`spender`/`to` iguales al
   contrato (autorización del contrato, no de un firmante externo).
2. Decidir el activo real (USDC) y el pool de mainnet; los de aquí son de testnet.
3. Política de cuánto se invierte y reserva de liquidez para pagar reclamos.
4. Contabilizar el rendimiento aparte, solo para el fondo.
5. Revisión legal antes de cualquier uso fuera de testnet.

## Notas

- El retiro total pide un stroop más que la posición; Blend recorta a lo que hay.
  Puede quedar polvo de unos stroops.
- Se amplía 30 % los recursos simulados: sin ese margen, el retiro falló por
  límite de recursos al devengarse interés entre simulación y ejecución.
