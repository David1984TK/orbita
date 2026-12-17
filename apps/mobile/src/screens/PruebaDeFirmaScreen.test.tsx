import { act, fireEvent, render, screen } from '@testing-library/react-native';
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

const RESULTADO = { hash: HASH, ledger: 123, duracionMs: 4200 };

describe('PruebaDeFirmaScreen', () => {
  it('prepara la cuenta, firma y muestra el resultado con la bitácora', async () => {
    const firmar = jest.fn(async () => ({ hash: HASH, ledger: 123, duracionMs: 4200 }));
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llaveFalsa()} firmar={firmar} onVolver={() => {}} />);

    expect(await screen.findByText('Cuenta lista. Ya puedes firmar.')).toBeTruthy();
    expect(screen.getByText('GBRANA…Y62FC3')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Firmar una prueba' }));
    expect(await screen.findByText('Firma confirmada')).toBeTruthy();
    expect(screen.getByText('4.2 s')).toBeTruthy();
    expect(screen.getByText(/\| ok \| f{64}$/)).toBeTruthy();

    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver en Stellar Expert' }));
    expect(abrir).toHaveBeenCalledWith(`https://stellar.expert/explorer/testnet/tx/${HASH}`);

    const compartir = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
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

  it('un re-render con props nuevas no vuelve a preparar ni pierde la firma', async () => {
    const llave = llaveFalsa();
    const preparar = jest.spyOn(llave, 'prepararCuenta');
    const firmar = jest.fn(async () => RESULTADO);
    const { rerender } = await render(<PruebaDeFirmaScreen obtenerLlave={async () => llave} firmar={firmar} onVolver={() => {}} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Firmar una prueba' }));
    expect(await screen.findByText('Firma confirmada')).toBeTruthy();

    await rerender(<PruebaDeFirmaScreen obtenerLlave={async () => llave} firmar={firmar} onVolver={() => {}} />);
    await act(async () => {});

    expect(preparar).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Firma confirmada')).toBeTruthy();
  });

  it('si el error de firma es de la cuenta ofrece preparar de nuevo', async () => {
    const llave = llaveFalsa();
    const preparar = jest.spyOn(llave, 'prepararCuenta');
    const firmar = jest.fn(async () => {
      throw Object.assign(new Error('Tu cuenta de prueba no está lista.'), { tipo: 'cuenta' });
    });
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llave} firmar={firmar} onVolver={() => {}} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Firmar una prueba' }));

    expect(await screen.findByText('Tu cuenta de prueba no está lista.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Preparar de nuevo' }));
    expect(await screen.findByText('Cuenta lista. Ya puedes firmar.')).toBeTruthy();
    expect(preparar).toHaveBeenCalledTimes(2);
  });

  it('tocar Firmar dos veces seguidas firma una sola vez', async () => {
    let terminar: (r: typeof RESULTADO) => void = () => {};
    const firmar = jest.fn(() => new Promise<typeof RESULTADO>((resolver) => (terminar = resolver)));
    await render(<PruebaDeFirmaScreen obtenerLlave={async () => llaveFalsa()} firmar={firmar} onVolver={() => {}} />);
    const boton = await screen.findByRole('button', { name: 'Firmar una prueba' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    expect(firmar).toHaveBeenCalledTimes(1);

    await act(async () => terminar(RESULTADO));
    expect(await screen.findByText('Firma confirmada')).toBeTruthy();
  });
});
