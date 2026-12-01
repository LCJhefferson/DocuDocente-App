import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { fuentes, radios, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../hooks/useTema';
import { Curso } from '../../models/Curso';

interface Props {
  curso: Curso;
  onPress: () => void;
  onOpenOptions: () => void;
}

export const CursoCard: React.FC<Props> = ({ curso, onPress, onOpenOptions }) => {
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);
  const detalles = [curso.ciclo && `${curso.ciclo} ciclo`, curso.semestre, curso.codigo].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity style={estilos.tarjeta} activeOpacity={0.85} onPress={onPress}>
      <View style={estilos.icono}>
        <Ionicons name="school-outline" size={20} color={tema.texto} />
      </View>
      <View style={estilos.textos}>
        <Text style={estilos.nombre} numberOfLines={2}>{curso.nombre}</Text>
        {!!detalles && <Text style={estilos.detalles}>{detalles}</Text>}
      </View>
      <TouchableOpacity onPress={onOpenOptions} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={estilos.opciones}>
        <Ionicons name="ellipsis-vertical" size={18} color={tema.textoSecundario} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const crearEstilos = (t: Tema) => ({
  tarjeta: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.superficie,
    borderWidth: 1,
    borderColor: t.borde,
    borderRadius: radios.tarjeta,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 14,
  },
  icono: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: t.fondo,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  textos: { flex: 1 },
  nombre: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: t.texto },
  detalles: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, marginTop: 3 },
  opciones: { padding: 4 },
});
