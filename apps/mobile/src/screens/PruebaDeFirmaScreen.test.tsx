import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Share } from 'react-native';
import type { LlaveDeDesarrollo } from '../servicios/llaveDeDesarrollo';
import { PruebaDeFirmaScreen } from './PruebaDeFirmaScreen';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const DIRECCION = 'GBRANANVGNJ6P2WH3OR7BHYGPLWPUDOJJ6LL3YECGH32BMKWKCY62FC3';
const HASH = 'f'.repeat(64);

function llaveFalsa(): LlaveDeDesarrollo {
  return {
    direccion: () => DIRECCION,
    firmarMensaje: async () => '',
    firmarTransaccion: async (x) => x,
    prepararCuenta: async (alAvanzar) => {
      alAvanzar?.('consultando');
      alAvanzar?.('lista');
      return { fondeada: false, lineaCreada: false };
    },
  };
}

describe('PruebaDeFirmaScreen', () => {
  it('prepara la cuenta, firma y muestra el resultado con la bitácora', async () => {
    const firmar = jest.fn(async () => ({ hash: HASH, ledger: 123, duracionMs: 4200 }));
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llaveFalsa()} firmar={firmar} onVolver={() => {}} />);

    expect(await screen.findByText('Cuenta lista. Ya puedes firmar.')).toBeTruthy();
    expect(screen.getByText('GBRANA…KCY62FC3'.replace('KCY62FC3', 'Y62FC3'.padStart(6)))).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Firmar una prueba' }));
    expect(await screen.findByText('Firma confirmada')).toBeTruthy();
    expect(screen.getByText('4.2 s')).toBeTruthy();
    expect(screen.getByText(/\| ok \| f{64}$/)).toBeTruthy();

    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver en Stellar Expert' }));
    expect(abrir).toHaveBeenCalledWith(`https://stellar.expert/explorer/testnet/tx/${HASH}`);

    const compartir = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    await fireEvent.press(screen.getByRole('button', { name: 'Copiar o compartir' }));
    expect(compartir).toHaveBeenCalledWith({ message: expect.stringContaining(HASH) });
  });

  it('si la firma falla lo dice en llano y deja reintentar', async () => {
    const firmar = jest.fn(async () => {
      throw new Error('No hay conexión. Revisa tu internet e inténtalo otra vez.');
    });
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llaveFalsa()} firmar={firmar} onVolver={() => {}} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Firmar una prueba' }));

    expect(await screen.findByText('No hay conexión. Revisa tu internet e inténtalo otra vez.')).toBeTruthy();
    expect(screen.getByText(/\| error \| -$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Firmar una prueba' })).toBeTruthy();
  });

  it('si no se puede preparar la cuenta avisa y deja reintentar', async () => {
    const llave = llaveFalsa();
    llave.prepararCuenta = jest.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue({ fondeada: false, lineaCreada: false });
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llave} firmar={jest.fn()} onVolver={() => {}} />);

    expect(await screen.findByText(/No pudimos preparar tu cuenta de pruebas/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Cuenta lista. Ya puedes firmar.')).toBeTruthy();
  });
});
