import { esCorreoValido, normalizarCorreo } from './correo';

describe('normalizarCorreo', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizarCorreo('  Ana.Reyes@Mail.COM ')).toBe('ana.reyes@mail.com');
  });
});

describe('esCorreoValido', () => {
  it('acepta direcciones comunes', () => {
    for (const bueno of ['ana@mail.com', 'ana.reyes+orbita@correo.com.mx', 'a_b-c@sub.dominio.mx', ' ANA@MAIL.COM ']) {
      expect(esCorreoValido(bueno)).toBe(true);
    }
  });

  it('rechaza lo que no es una dirección', () => {
    const malos = ['', 'ana', 'ana@', '@mail.com', 'ana@mail', 'ana@@mail.com', 'a na@mail.com', 'ana@mail..com', '.ana@mail.com', 'ana.@mail.com', 'an..a@mail.com', 'ana@-mail.com', 'ana@mail.c', 'ana@mail.123', 'ñandú@mail.com', 'ana@mail.com,otra@mail.com'];
    for (const malo of malos) expect(esCorreoValido(malo)).toBe(false);
  });

  it('rechaza direcciones más largas que el estándar', () => {
    expect(esCorreoValido(`${'a'.repeat(65)}@mail.com`)).toBe(false);
    expect(esCorreoValido(`ana@${'a'.repeat(250)}.com`)).toBe(false);
  });
});
