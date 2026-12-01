// src/components/Cargando.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { fuentes, Tema } from '../../constants/tema';
import { useEstilos } from '../hooks/useTema';
import { Logotipo } from './Logotipo';

interface CargandoProps {
  mensaje?: string;
}

const ANCHO_BARRA = 120;

/** Pantalla de carga del nuevo estilo: logotipo y una barra azul que recorre la pista. */
export const Cargando: React.FC<CargandoProps> = ({ mensaje = 'Procesando la información...' }) => {
  const estilos = useEstilos(crearEstilos);
  const avance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bucle = Animated.loop(
      Animated.timing(avance, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })
    );
    bucle.start();
    return () => bucle.stop();
  }, [avance]);

  const desplazamiento = avance.interpolate({ inputRange: [0, 1], outputRange: [-ANCHO_BARRA * 0.4, ANCHO_BARRA] });

  return (
    <View style={estilos.contenedor}>
      <Logotipo tamano={40} />
      <View style={estilos.pista}>
        <Animated.View style={[estilos.barra, { transform: [{ translateX: desplazamiento }] }]} />
      </View>
      <Text style={estilos.textoMensaje}>{mensaje}</Text>
    </View>
  );
};

const crearEstilos = (t: Tema) => ({
  contenedor: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    backgroundColor: t.fondo,
    paddingHorizontal: 20,
  },
  pista: {
    width: ANCHO_BARRA,
    height: 3,
    borderRadius: 2,
    backgroundColor: t.borde,
    overflow: 'hidden' as const,
    marginTop: 26,
  },
  barra: { width: ANCHO_BARRA * 0.4, height: 3, borderRadius: 2, backgroundColor: t.acento },
  textoMensaje: {
    marginTop: 20,
    fontFamily: fuentes.texto,
    fontSize: 14,
    color: t.textoSecundario,
    textAlign: 'center' as const,
  },
});
