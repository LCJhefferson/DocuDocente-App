import { ActivityIndicator, StyleProp, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { fuentes, radios, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../hooks/useTema';

type Props = {
  texto: string;
  onPress: () => void;
  deshabilitado?: boolean;
  cargando?: boolean;
  /** 'principal' = negro/blanco; 'secundario' = solo borde. */
  variante?: 'principal' | 'secundario';
  style?: StyleProp<ViewStyle>;
};

/** Botón en forma de píldora: negro en modo claro, blanco en modo oscuro. */
export const BotonPrincipal = ({ texto, onPress, deshabilitado, cargando, variante = 'principal', style }: Props) => {
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);
  const secundario = variante === 'secundario';

  return (
    <TouchableOpacity
      style={[estilos.boton, secundario && estilos.secundario, (deshabilitado || cargando) && estilos.apagado, style]}
      onPress={onPress}
      disabled={deshabilitado || cargando}
      activeOpacity={0.85}
    >
      {cargando ? (
        <ActivityIndicator color={secundario ? tema.texto : tema.botonTexto} />
      ) : (
        <Text style={[estilos.texto, secundario && estilos.textoSecundario]}>{texto}</Text>
      )}
    </TouchableOpacity>
  );
};

const crearEstilos = (t: Tema) => ({
  boton: {
    backgroundColor: t.botonFondo,
    paddingVertical: 16,
    borderRadius: radios.boton,
    alignItems: 'center' as const,
    marginTop: 14,
  },
  secundario: { backgroundColor: 'transparent', borderWidth: 1, borderColor: t.borde },
  apagado: { opacity: 0.4 },
  texto: { fontFamily: fuentes.textoFuerte, color: t.botonTexto, fontSize: 16 },
  textoSecundario: { color: t.texto },
});
