import Svg, { Path } from 'react-native-svg';
import { useTema } from '../hooks/useTema';
import { LOGO_ALTO, LOGO_ANCHO, LOGO_TRAZOS } from './logoZass';

/** Logotipo vectorial de Zass (trazos generados por scripts/logo-zass.py). */
export const Logotipo = ({ tamano = 34, invertido = false }: { tamano?: number; invertido?: boolean }) => {
  const tema = useTema();
  const alto = tamano;
  const ancho = (alto * LOGO_ANCHO) / LOGO_ALTO;
  const color = invertido ? tema.botonTexto : tema.texto;
  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${LOGO_ANCHO} ${LOGO_ALTO}`} accessibilityLabel="Zass">
      {LOGO_TRAZOS.map((d, i) => (
        <Path key={i} d={d} fill={color} />
      ))}
    </Svg>
  );
};
