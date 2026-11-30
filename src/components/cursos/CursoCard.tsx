import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Curso } from '../../models/Curso';

interface CursoCardProps {
  curso: Curso;
  onPress: () => void;
  onEditar: (curso: Curso) => void;
  onGenerarReporte: (curso: Curso) => void;
  onEliminar: (curso: Curso) => void;
}

export const CursoCard: React.FC<CursoCardProps> = ({
  curso,
  onPress,
  onEditar,
  onGenerarReporte,
  onEliminar,
}) => {
  const { isDarkMode } = useTheme();
  const colorIconoNeutral = isDarkMode ? '#CBD5E1' : '#334155';
  const fondoBotonNeutral = isDarkMode ? '#1E293B' : '#F1F5F9';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
          borderColor: isDarkMode ? '#334155' : '#E2E8F0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.infoContainer}>
        <Text
          style={[styles.nombre, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}
          numberOfLines={1}
        >
          {curso.nombre}
        </Text>
        <Text style={[styles.detalle, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
          {[
            curso.ciclo ? `${curso.ciclo} ciclo` : null,
            curso.semestre ? curso.semestre : null,
            curso.codigo ? curso.codigo : null,
          ]
            .filter(Boolean)
            .join(' • ')}
        </Text>
      </View>

      <View style={styles.accionesContainer}>
        {/* Editar curso */}
        <TouchableOpacity
          style={[styles.botonAccion, { backgroundColor: fondoBotonNeutral }]}
          onPress={(e) => {
            e.stopPropagation();
            onEditar(curso);
          }}
          accessibilityLabel="Editar curso"
          activeOpacity={0.75}
        >
          <Ionicons name="create-outline" size={18} color={colorIconoNeutral} />
        </TouchableOpacity>

        {/* Generar reporte */}
        <TouchableOpacity
          style={[styles.botonAccion, { backgroundColor: fondoBotonNeutral }]}
          onPress={(e) => {
            e.stopPropagation();
            onGenerarReporte(curso);
          }}
          accessibilityLabel="Generar reporte"
          activeOpacity={0.75}
        >
          <Ionicons name="document-text-outline" size={18} color={colorIconoNeutral} />
        </TouchableOpacity>

        {/* Eliminar curso (tachito en rojito) */}
        <TouchableOpacity
          style={[
            styles.botonAccion,
            { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#FEF2F2' },
          ]}
          onPress={(e) => {
            e.stopPropagation();
            onEliminar(curso);
          }}
          accessibilityLabel="Eliminar curso"
          activeOpacity={0.75}
        >
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  infoContainer: {
    flex: 1,
    marginRight: 10,
  },
  nombre: {
    fontSize: 15,
    fontWeight: '700',
  },
  detalle: {
    fontSize: 12,
    marginTop: 3,
  },
  accionesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  botonAccion: {
    width: 34,
    height: 34,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
});