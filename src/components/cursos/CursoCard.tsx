import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { fuentes, radios, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../hooks/useTema';
import { Curso } from '../../models/Curso';

interface CursoCardProps {
  curso: Curso;
  onPress: () => void;
  onEditar: (curso: Curso) => void;
  onGenerarReporte: (curso: Curso) => void;
  onEliminar: (curso: Curso) => void;
}

export const CursoCard: React.FC<CursoCardProps> = ({ curso, onPress, onEditar, onGenerarReporte, onEliminar }) => {
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);
  const detalles = [curso.ciclo && `${curso.ciclo} ciclo`, curso.semestre, curso.codigo].filter(Boolean).join(' · ');

  const acciones = [
    { icono: 'create-outline', etiqueta: 'Editar curso', color: tema.texto, alPulsar: onEditar },
    { icono: 'document-text-outline', etiqueta: 'Generar reporte', color: tema.texto, alPulsar: onGenerarReporte },
    { icono: 'trash-outline', etiqueta: 'Eliminar curso', color: tema.peligro, alPulsar: onEliminar },
  ] as const;

  return (
    <TouchableOpacity style={estilos.tarjeta} activeOpacity={0.85} onPress={onPress}>
      <View style={estilos.textos}>
        <Text style={estilos.nombre} numberOfLines={2}>{curso.nombre}</Text>
        {!!detalles && <Text style={estilos.detalles}>{detalles}</Text>}
      </View>
      <View style={estilos.acciones}>
        {acciones.map((a) => (
          <TouchableOpacity
            key={a.etiqueta}
            style={estilos.botonAccion}
            onPress={(e) => {
              e.stopPropagation();
              a.alPulsar(curso);
            }}
            accessibilityLabel={a.etiqueta}
            activeOpacity={0.75}
          >
            <Ionicons name={a.icono} size={18} color={a.color} />
          </TouchableOpacity>
        ))}
      </View>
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
    paddingLeft: 18,
    paddingRight: 12,
    marginBottom: 12,
    gap: 10,
  },
  textos: { flex: 1 },
  nombre: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: t.texto },
  detalles: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, marginTop: 3 },
  acciones: { flexDirection: 'row' as const, gap: 6 },
  botonAccion: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.fondo,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
