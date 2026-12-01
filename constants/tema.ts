// Única fuente de colores, tipografías y formas de la app.
// Regla: blanco y negro en casi todo; el azul eléctrico solo marca lo activo
// (pestaña seleccionada, enlaces, campo enfocado y barra de carga).

export type Tema = {
  fondo: string;
  superficie: string;
  borde: string;
  texto: string;
  textoSecundario: string;
  botonFondo: string;
  botonTexto: string;
  acento: string;
  peligro: string;
};

export const colores: { claro: Tema; oscuro: Tema } = {
  claro: {
    fondo: '#F4F4F2',
    superficie: '#FFFFFF',
    borde: '#E4E4E0',
    texto: '#0A0A0A',
    textoSecundario: '#6B6B6B',
    botonFondo: '#0A0A0A',
    botonTexto: '#FFFFFF',
    acento: '#2563FF',
    peligro: '#E5484D',
  },
  oscuro: {
    fondo: '#0A0A0A',
    superficie: '#161616',
    borde: '#262626',
    texto: '#F4F4F2',
    textoSecundario: '#9A9A9A',
    botonFondo: '#FFFFFF',
    botonTexto: '#0A0A0A',
    acento: '#4D7FFF',
    peligro: '#FF6369',
  },
};

export const radios = { tarjeta: 20, boton: 999, campo: 14 };

// Nombres registrados con useFonts en app/_layout.tsx
export const fuentes = {
  titulo: 'Unbounded-Black', // títulos: ancha y gruesa, se inclina con skewX
  texto: 'Inter-Regular',
  textoFuerte: 'Inter-SemiBold',
};

// Inclinación de los títulos, en el espíritu del logotipo
export const inclinacionTitulo = [{ skewX: '-10deg' }] as const;

// Nombre visible de la app; cambiarlo aquí lo cambia en toda la interfaz
export const NOMBRE_APP = 'Zass';
