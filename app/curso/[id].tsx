// app/curso/[id].tsx
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { alerta } from '../../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModalSubirEvidencia } from '../../src/components/modals/ModalSubirEvidencia';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { evidenciaService } from '../../src/services/evidenciaService';

import { fuentes, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

interface EvidenciaDB {
  id: string;
  nombreActividad: string;
  descripcion?: string | null;
  tipoActividad?: string | null;
  unidad?: string | null;
  rutaArchivoLocal?: string | null;
  creadoEn: string;
}

const UNIDADES = ['Unidad 1', 'Unidad 2', 'Unidad 3'];

export default function EvidenciasCursoScreen() {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const router = useRouter();
  const { id, nombre } = useLocalSearchParams<{ id: string; nombre?: string }>();
  const { perfilDocente, cuentaId } = useAuth();
  const { isDarkMode } = useTheme();

  const [unidadSeleccionada, setUnidadSeleccionada] = useState<string>('Unidad 1');
  const [busqueda, setBusqueda] = useState<string>('');
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [cargando, setCargando] = useState<boolean>(true);
  const [evidencias, setEvidencias] = useState<EvidenciaDB[]>([]);

  const cargarEvidenciasBD = useCallback(async () => {
    if (!id) return;
    try {
      setCargando(true);
      const resultado = await evidenciaService.obtenerPorCursoYUnidad(id, unidadSeleccionada);
      setEvidencias(resultado);
    } catch (error) {
      alerta('Error', 'No se pudieron cargar las evidencias de la base de datos.');
    } finally {
      setCargando(false);
    }
  }, [id, unidadSeleccionada]);

  useEffect(() => {
    cargarEvidenciasBD();
  }, [cargarEvidenciasBD]);

  const handleGuardarEvidencia = async (datos: {
    nombreActividad: string;
    descripcion: string;
    tipoActividad: string;
    archivo: { uri: string; name: string } | null;
  }) => {
    if (!id) {
      alerta('Error', 'No se encontró el ID del curso.');
      return;
    }

    try {
      await evidenciaService.crearEvidencia({
        perfilDocenteId: perfilDocente?.id || cuentaId || undefined,
        tipoGeneral: 'ACADEMICA',
        cursoId: id,
        unidad: unidadSeleccionada,
        nombreActividad: datos.nombreActividad,
        descripcion: datos.descripcion,
        tipoActividad: datos.tipoActividad,
        rutaArchivoLocal: datos.archivo?.uri,
      });

      alerta('Éxito', 'Evidencia guardada correctamente.');
      cargarEvidenciasBD();
    } catch (error) {
      alerta('Error', 'Ocurrió un problema al guardar la evidencia.');
    }
  };

  const eliminarEvidencia = (evidenciaId: string) => {
    alerta('Eliminar Evidencia', '¿Estás seguro de que deseas eliminar esta evidencia?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await evidenciaService.eliminarEvidencia(evidenciaId, perfilDocente?.id);
            cargarEvidenciasBD();
          } catch (error) {
            alerta('Error', 'No se pudo eliminar la evidencia.');
          }
        },
      },
    ]);
  };

  const evidenciasFiltradas = evidencias.filter((item) =>
    item.nombreActividad.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <SafeAreaView
      style={[styles.contenedorPadre, { backgroundColor: tema.superficie }]}
      edges={['top', 'left', 'right']}
    >
      {/* ENCABEZADO SUPERIOR LIMPIO */}
      <View style={styles.headerSuperior}>
        <TouchableOpacity
          style={[
            styles.botonVolver,
            { backgroundColor: 'transparent', borderColor: tema.borde },
          ]}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color={tema.texto} />
        </TouchableOpacity>

        <Text style={[styles.tituloHeader, { color: tema.texto }]} numberOfLines={1}>
          {nombre || 'Nombre del curso'}
        </Text>
      </View>

      {/* SECTOR DE UNIDADES */}
      <View style={styles.contenedorUnidades}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollUnidades}>
          {UNIDADES.map((unidad) => {
            const esActivo = unidadSeleccionada === unidad;
            return (
              <TouchableOpacity
                key={unidad}
                style={[
                  styles.pillUnidad,
                  { backgroundColor: tema.fondo },
                  esActivo && { backgroundColor: tema.fondo },
                ]}
                onPress={() => setUnidadSeleccionada(unidad)}
              >
                <Text
                  style={[
                    styles.textoPill,
                    { color: tema.textoSecundario },
                    esActivo && { color: tema.texto },
                  ]}
                >
                  {unidad}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* BUSCADOR */}
      <View
        style={[
          styles.contenedorBuscador,
          {
            backgroundColor: tema.superficie,
            borderColor: tema.borde,
          },
        ]}
      >
        <Ionicons name="search-outline" size={20} color={tema.textoSecundario} />
        <TextInput
          style={[styles.inputBuscador, { color: tema.texto }]}
          placeholder="Buscar evidencia"
          placeholderTextColor={tema.textoSecundario}
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>

      {/* BOTONES DE ACCIÓN */}
      <View style={styles.contenedorBotonesAccion}>
        <TouchableOpacity
          style={[styles.botonNotas, { backgroundColor: tema.fondo }]}
          onPress={() =>
            router.push({
              pathname: '/curso/notas-estadisticas' as any,
              params: { id, nombre: nombre || 'Curso', unidad: unidadSeleccionada },
            })
          }
        >
          <Ionicons name="add-circle-outline" size={20} color={tema.texto} />
          <Text style={[styles.textoBotonNotas, { color: tema.texto }]}>Añadir Notas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.botonAgregar, { backgroundColor: tema.botonFondo }]}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add-circle-outline" size={20} color={tema.botonTexto} />
          <Text style={styles.textoBotonAgregar}>Añadir evidencia</Text>
        </TouchableOpacity>
      </View>

      {/* LISTADO DE EVIDENCIAS */}
      {cargando ? (
        <View style={styles.vacioContenedor}>
          <ActivityIndicator size="large" color={tema.acento} />
        </View>
      ) : evidenciasFiltradas.length === 0 ? (
        <View style={styles.vacioContenedor}>
          <Ionicons name="folder-open-outline" size={48} color={tema.textoSecundario} />
          <Text style={[styles.textoVacio, { color: tema.textoSecundario }]}>
            No hay evidencias registradas en esta unidad.
          </Text>
        </View>
      ) : (
        <FlatList
          data={evidenciasFiltradas}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listaContenido}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View
              style={[
                styles.tarjetaEvidencia,
                { backgroundColor: tema.fondo },
              ]}
            >
              <View style={styles.infoEvidencia}>
                <Text
                  style={[styles.tituloEvidencia, { color: tema.texto }]}
                  numberOfLines={2}
                >
                  {item.nombreActividad}
                </Text>
                <Text style={[styles.fechaEvidencia, { color: tema.texto }]}>
                  {new Date(item.creadoEn).toLocaleDateString('es-ES')} · {item.tipoActividad || 'General'}
                </Text>
              </View>

              <View style={styles.accionesEvidencia}>
                <TouchableOpacity
                  style={[
                    styles.botonAccionIcono,
                    { backgroundColor: tema.fondo },
                  ]}
                  onPress={() => eliminarEvidencia(item.id)}
                >
                  <Ionicons name="trash-outline" size={20} color={tema.texto} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <ModalSubirEvidencia
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        nombreCurso={nombre || 'Curso'}
        unidadActual={unidadSeleccionada}
        onGuardar={handleGuardarEvidencia}
      />
    </SafeAreaView>
  );
}

const crear_styles = (t: Tema) => StyleSheet.create({
  contenedorPadre: { flex: 1 },
  headerSuperior: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  botonVolver: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center' },
  tituloHeader: { flex: 1, fontFamily: fuentes.titulo, letterSpacing: -0.4, transform: [{ skewX: '-10deg' }], fontSize: 18, marginLeft: 12 },
  contenedorUnidades: { marginTop: 8, marginBottom: 16 },
  scrollUnidades: { paddingHorizontal: 16, gap: 12 },
  pillUnidad: { paddingHorizontal: 22, paddingVertical: 8, borderRadius: 20 },
  textoPill: { fontFamily: fuentes.textoFuerte, fontSize: 13, },
  contenedorBuscador: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, paddingHorizontal: 14, height: 44, borderWidth: 1.5, borderRadius: 22, marginBottom: 16 },
  inputBuscador: { flex: 1, marginLeft: 8, fontFamily: fuentes.texto, fontSize: 14 },
  contenedorBotonesAccion: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16, gap: 10 },
  botonNotas: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 14, gap: 6 },
  textoBotonNotas: { fontFamily: fuentes.textoFuerte, fontSize: 13 },
  botonAgregar: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 14, gap: 6 },
  textoBotonAgregar: { color: t.botonTexto, fontFamily: fuentes.textoFuerte, fontSize: 13 },
  listaContenido: { paddingHorizontal: 16, paddingBottom: 20 },
  tarjetaEvidencia: { borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  infoEvidencia: { flex: 1, marginRight: 12 },
  tituloEvidencia: { fontFamily: fuentes.textoFuerte, fontSize: 15, marginBottom: 4 },
  fechaEvidencia: { fontFamily: fuentes.texto, fontSize: 12 },
  accionesEvidencia: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  botonAccionIcono: { padding: 6, borderRadius: 8 },
  vacioContenedor: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  textoVacio: { fontFamily: fuentes.texto, fontSize: 14, marginTop: 8 },
});