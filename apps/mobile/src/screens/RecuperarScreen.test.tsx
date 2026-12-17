import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { RecuperarScreen } from './RecuperarScreen';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const ETIQUETA_CAMPO = 'Correo electrónico';

async function abrir() {
  const onContinuar = jest.fn();
  const onCancelar = jest.fn();
  await render(<RecuperarScreen onContinuar={onContinuar} onCancelar={onCancelar} />);
  return { onContinuar, onCancelar };
}

const boton = () => screen.getByRole('button', { name: 'Continuar' });

describe('RecuperarScreen', () => {
  it('dice qué va a pasar y cuánto tarda, antes de pedir nada', async () => {
    await abrir();

    expect(screen.getByText('Recuperar mi acceso')).toBeTruthy();
    expect(
      screen.getByText('Tu llave vivía en el teléfono anterior. Vamos a crear una nueva.'),
    ).toBeTruthy();
    expect(screen.getByText('Confirmar tu correo')).toBeTruthy();
    expect(screen.getByText('Un minuto')).toBeTruthy();
    expect(screen.getByText('Una selfie')).toBeTruthy();
    expect(screen.getByText('La comparamos con tu registro')).toBeTruthy();
    expect(screen.getByText('Tu grupo confirma')).toBeTruthy();
    expect(screen.getByText('Unas horas, normalmente')).toBeTruthy();
  });

  it('pide el mismo correo con el que entró antes', async () => {
    await abrir();

    expect(screen.getByText('Escribe el mismo correo con el que entraste antes.')).toBeTruthy();
  });

  it('arranca con el botón desactivado y se activa con un correo válido', async () => {
    await abrir();
    expect(boton().props.accessibilityState.disabled).toBe(true);

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'ana@');
    expect(boton().props.accessibilityState.disabled).toBe(true);

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'luis@ejemplo.com');
    expect(boton().props.accessibilityState.disabled).toBe(false);
  });

  it('entrega el correo limpio, en minúsculas y sin espacios', async () => {
    const { onContinuar } = await abrir();

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), '  Luis@Ejemplo.com ');
    await fireEvent.press(boton());

    expect(onContinuar).toHaveBeenCalledTimes(1);
    expect(onContinuar).toHaveBeenCalledWith('luis@ejemplo.com');
  });

  it('con el correo incompleto no continúa', async () => {
    const { onContinuar } = await abrir();

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'ana@');
    await fireEvent.press(boton());

    expect(onContinuar).not.toHaveBeenCalled();
  });

  it('"Volver" regresa a la pantalla de inicio', async () => {
    const { onCancelar } = await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));

    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it('mientras se manda el código muestra "Enviando…" y no deja tocar otra vez', async () => {
    let terminar: () => void = () => {};
    const onContinuar = jest.fn(() => new Promise<void>((r) => { terminar = r; }));
    await render(<RecuperarScreen onContinuar={onContinuar} onCancelar={jest.fn()} />);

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
    await render(<RecuperarScreen onContinuar={onContinuar} onCancelar={jest.fn()} />);

    await fireEvent.changeText(screen.getByLabelText(ETIQUETA_CAMPO), 'ana@ejemplo.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByText(/No pudimos mandar el código/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onContinuar).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByText(/No pudimos mandar el código/)).toBeNull());
  });
});
