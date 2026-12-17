// Enlaces públicos al explorador de la red de pruebas.
const BASE = 'https://stellar.expert/explorer/testnet';

export const enlaceDeTransaccion = (hash: string): string => `${BASE}/tx/${encodeURIComponent(hash)}`;
export const enlaceDeCuenta = (direccion: string): string => `${BASE}/account/${encodeURIComponent(direccion)}`;
