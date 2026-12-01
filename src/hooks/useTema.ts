import { useMemo } from 'react';
import { ImageStyle, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { Tema } from '../../constants/tema';
import { useTheme } from '../context/ThemeContext';

/** Colores del modo actual (claro u oscuro). */
export const useTema = (): Tema => useTheme().tema;

type Estilos = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Crea los estilos de una pantalla a partir del tema y los recalcula solo al cambiar de modo.
 * Uso:
 *   const crearEstilos = (t: Tema) => StyleSheet.create({ fondo: { backgroundColor: t.fondo } });
 *   const estilos = useEstilos(crearEstilos);
 */
export const useEstilos = <T extends Estilos>(crear: (tema: Tema) => T): T => {
  const tema = useTema();
  return useMemo(() => StyleSheet.create(crear(tema)), [tema, crear]);
};
