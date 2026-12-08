// Datos de ejemplo para recorrer la app web mientras no existan los contratos
// (Etapa 1) ni el servidor (Etapa 3). Las personas y los círculos son
// inventados. Las cuentas de dinero NO se escriben aquí: salen de `@dominio`,
// las mismas reglas que usa la app móvil.

export type Persona = {
  nombre: string;
  iniciales: string;
  turno: number;
  /** Días de atraso en el aporte de esta semana; 0 si va al día. */
  diasDeAtraso: number;
  esYo?: boolean;
};

export const yo = {
  nombre: 'Marisol Reyes',
  iniciales: 'MR',
  telefono: '55 1234 5678',
  clabeTerminacion: '4821',
  saldo: 1240,
};

export const circuloActual = {
  id: 'los-del-mercado',
  nombre: 'Los del mercado',
  integrantes: 15,
  cuota: 600,
  semanaActual: 6,
  miTurno: 9,
  venceAporte: 'viernes 11 de diciembre',
  alDiaHasta: 'viernes 18 de diciembre',
  fechaDeMiTurno: 'viernes 1 de enero',
};

/** Una parte del grupo, la que cabe en pantalla. */
export const personas: Persona[] = [
  { nombre: 'Rosa Martínez', iniciales: 'RM', turno: 5, diasDeAtraso: 0 },
  { nombre: 'Juan Pérez', iniciales: 'JP', turno: 2, diasDeAtraso: 2 },
  { nombre: 'Tú', iniciales: 'Tú', turno: 9, diasDeAtraso: 0, esYo: true },
  { nombre: 'Lupita Hernández', iniciales: 'LH', turno: 1, diasDeAtraso: 0 },
  { nombre: 'Carmen Ortiz', iniciales: 'CO', turno: 6, diasDeAtraso: 0 },
  { nombre: 'Beto Ramírez', iniciales: 'BR', turno: 11, diasDeAtraso: 1 },
  { nombre: 'Doña Mary Flores', iniciales: 'MF', turno: 3, diasDeAtraso: 0 },
  { nombre: 'Toño Sánchez', iniciales: 'TS', turno: 12, diasDeAtraso: 0 },
];

/** Cuántos van al día y cuántos no, en todo el grupo (15 personas). */
export const resumenDelGrupo = { alDia: 13, conAtraso: 2 };

export const actividad = [
  { iniciales: 'RM', tono: 'grupo', texto: 'Rosa Martínez recibió el bote de la semana 5', fecha: 'vie 4 dic' },
  { iniciales: 'Tú', tono: 'tuyo', texto: 'Aportaste $603 de la semana 5', fecha: 'mié 2 dic' },
  { iniciales: 'JP', tono: 'atraso', texto: 'Juan Pérez aportó con 2 días de atraso', fecha: 'lun 30 nov' },
] as const;

export const historial = {
  puntaje: 340,
  puntajeMaximo: 1000,
  nivel: { nombre: 'Básico', cobraDesdeTurno: 5 },
  siguienteNivel: { nombre: 'Sólido', cobraDesdeTurno: 3 },
  pagosATiempo: 20,
  pagosTotales: 20,
  circulosCompletados: 1,
  ahorrado: 12000,
};

export const misCirculos = {
  enCurso: [
    { id: 'los-del-mercado', nombre: 'Los del mercado', semana: 6, semanas: 15, cuota: 600, miTurno: 9, estado: { texto: 'Te toca en 3 semanas', tono: 'ambar' } },
    { id: 'las-del-salon', nombre: 'Las del salón', semana: 3, semanas: 8, cuota: 300, miTurno: 5, estado: { texto: 'Aporte pendiente · vence mañana', tono: 'atraso' } },
  ],
  formando: [{ id: 'familia-ortiz', nombre: 'Familia Ortiz', entraron: 4, integrantes: 6, cuota: 1000 }],
} as const;

export const enFormacion = {
  id: 'familia-ortiz',
  nombre: 'Familia Ortiz',
  integrantes: 6,
  cuota: 1000,
  enlace: 'tuorbita.com.mx/app/c/familia-ortiz',
  entraron: [
    { nombre: 'Tú', iniciales: 'Tú', cuando: 'Creaste el círculo', esYo: true },
    { nombre: 'Carmen Ortiz', iniciales: 'CO', cuando: 'Ayer' },
    { nombre: 'Luis Ortiz', iniciales: 'LO', cuando: 'Ayer' },
    { nombre: 'Paty Ortiz', iniciales: 'PO', cuando: 'Hoy' },
  ],
};

export const invitacion = {
  id: 'tianguis-del-sabado',
  nombre: 'Tianguis del sábado',
  quienInvita: { nombre: 'Lupita Hernández', iniciales: 'LH' },
  cuota: 500,
  integrantes: 10,
  lugaresLibres: 3,
  empieza: 'viernes 8 de enero',
};

/** Quiénes del grupo pueden confirmar que eres tú si pierdes el teléfono. */
export const confirmadores = [
  { nombre: 'Rosa Martínez', iniciales: 'RM' },
  { nombre: 'Carmen Ortiz', iniciales: 'CO' },
  { nombre: 'Lupita Hernández', iniciales: 'LH' },
];
