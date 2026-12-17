import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { LoginScreen } from './LoginScreen';

// Los márgenes seguros dependen de la pantalla real del teléfono; en las
// pruebas se usa la versión simulada que trae la propia librería.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const ETIQUETA_CAMPO = 'Correo electrónico';

async function abrirPantalla() {
  const onContinuar = jest.fn();
  const onRecuperar = jest.fn();
  await render(<LoginScreen onContinuar={onContinuar} onRecuperar={onRecuperar} />);
  return {
    onContinuar,
    onRecuperar,
    campo: screen.getByLabelText(ETIQUETA_CAMPO),
    boton: screen.getByRole('button', { name: 'Continuar' }),
  };
}

describe('LoginScreen', () => {
  it('arranca con el campo vacío y el botón desactivado', async () => {
    const { campo, boton } = await abrirPantalla();

    expect(campo.props.value).toBe('');
    expect(boton.props.accessibilityState.disabled).toBe(true);
  });

  it('con el correo incompleto el botón sigue desactivado', async () => {
    const { campo, boton, onContinuar } = await abrirPantalla();

    await fireEvent.changeText(campo, 'ana@ejemplo'); // sin punto en el dominio
    await fireEvent.press(boton);

    expect(onContinuar).not.toHaveBeenCalled();
  });

  it('con un correo válido entrega el correo limpio', async () => {
    const { campo, onContinuar } = await abrirPantalla();

    await fireEvent.changeText(campo, '  Ana@Ejemplo.com ');
    const boton = screen.getByRole('button', { name: 'Continuar' });
    expect(boton.props.accessibilityState.disabled).toBe(false);

    await fireEvent.press(boton);

    expect(onContinuar).toHaveBeenCalledTimes(1);
    expect(onContinuar).toHaveBeenCalledWith('ana@ejemplo.com');
  });

  it('el botón del teclado también continúa cuando el correo es válido', async () => {
    const { campo, onContinuar } = await abrirPantalla();

    await fireEvent.changeText(campo, 'ana@ejemplo.com');
    await fireEvent(campo, 'submitEditing');

    expect(onContinuar).toHaveBeenCalledWith('ana@ejemplo.com');
  });

  it('el botón del teclado no hace nada con el correo incompleto', async () => {
    const { campo, onContinuar } = await abrirPantalla();

    await fireEvent.changeText(campo, 'ana@');
    await fireEvent(campo, 'submitEditing');

    expect(onContinuar).not.toHaveBeenCalled();
  });

  it('"Perdí mi teléfono" abre la recuperación del acceso, sin pedir el correo', async () => {
    const { onContinuar, onRecuperar } = await abrirPantalla();

    await fireEvent.press(screen.getByRole('button', { name: 'Perdí mi teléfono' }));

    expect(onRecuperar).toHaveBeenCalledTimes(1);
    expect(onContinuar).not.toHaveBeenCalled();
  });

  it('mientras se manda el código muestra "Enviando…" y no deja tocar otra vez', async () => {
    let terminar: () => void = () => {};
    const onContinuar = jest.fn(() => new Promise<void>((r) => { terminar = r; }));
    await render(<LoginScreen onContinuar={onContinuar} onRecuperar={jest.fn()} />);

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'ana@ejemplo.com');
    // Sin await: el envío queda pendiente a propósito.
    void fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    const boton = await screen.findByRole('button', { name: 'Enviando…' });
    expect(boton.props.accessibilityState.disabled).toBe(true);
    void fireEvent.press(boton);
    expect(onContinuar).toHaveBeenCalledTimes(1);

    await act(async () => terminar());
    expect(screen.getByRole('button', { name: 'Continuar' }).props.accessibilityState.disabled).toBe(false);
  });

  it('si el envío falla muestra el error y deja reintentar', async () => {
    const onContinuar = jest.fn().mockRejectedValueOnce(new Error('límite')).mockResolvedValue(undefined);
    await render(<LoginScreen onContinuar={onContinuar} onRecuperar={jest.fn()} />);

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'ana@ejemplo.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByText(/No pudimos mandar el código/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onContinuar).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByText(/No pudimos mandar el código/)).toBeNull());
  });
});
