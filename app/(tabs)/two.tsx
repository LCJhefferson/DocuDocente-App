import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { alerta } from '../../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/context/ThemeContext';
import { useInformes } from '../../src/hooks/useInformes';
import { Informe } from '../../src/models/Informe';
import { formatearFecha } from '../../src/utils/fechas';

import { fuentes, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

export default function InformesScreen() {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const router = useRouter();
  const { cursoId } = useLocalSearchParams<{ cursoId?: string }>();
  const { informes, cargando, cargarInformes, descargarInforme, generandoPdf } = useInformes();
  const { isDarkMode } = useTheme();
  const [busqueda, setBusqueda] = useState('');

  // Filtra por nombre del curso o por número de informe
  const texto = busqueda.trim().toLowerCase();
  const informesFiltrados = informes.filter(
    (i) => i.nombreCurso.toLowerCase().includes(texto) || i.numeroInforme.toLowerCase().includes(texto)
  );

  const manejarDescargar = async (informeId: string) => {
    try {
      await descargarInforme(informeId);
    } catch (error) {
      console.error('[Historial] Error al descargar:', error);
      alerta('Error', 'No se pudo generar el PDF.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      cargarInformes();
    }, [cargarInformes])
  );

  useEffect(() => {
    if (!cursoId) return;
    router.setParams({ cursoId: undefined });
    router.push({ pathname: '/informe/nuevo', params: { cursoId } });
  }, [cursoId, router]);

  return (
    <SafeAreaView
      style={[
        styles.contenedorPadre,
        { backgroundColor: tema.fondo },
      ]}
      edges={['top', 'left', 'right']}
    >
      {/* ENCABEZADO PRINCIPAL */}
      <View style={styles.encabezado}>
        <View style={styles.titulosContenedor}>
          <Text style={[styles.tituloPagina, { color: tema.texto }]}>
            Historial de Informes
          </Text>
          <Text style={[styles.subtituloPagina, { color: tema.textoSecundario }]}>
            {informes.length === 1 ? '1 informe generado' : `${informes.length} informes generados`}
          </Text>
        </View>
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
        <Ionicons name="search-outline" size={20} color={tema.textoSecundario} style={styles.iconoBuscador} />
        <TextInput
          style={[styles.inputBuscador, { color: tema.texto }]}
          placeholder="Buscar por curso o N° informe..."
          placeholderTextColor={tema.textoSecundario}
          value={busqueda}
          onChangeText={setBusqueda}
        />
        {busqueda.length > 0 && (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={18} color={tema.textoSecundario} />
          </TouchableOpacity>
        )}
      </View>

      {/* LISTADO DE INFORMES */}
      {cargando ? (
        <View style={styles.cargandoContenedor}>
          <ActivityIndicator size="large" color={tema.acento} />
          <Text style={[styles.textoCargando, { color: tema.textoSecundario }]}>
            Cargando historial...
          </Text>
        </View>
      ) : (
        <FlatList
          data={informesFiltrados}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listaContenido}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TarjetaInforme
              informe={item}
              deshabilitado={generandoPdf}
              isDarkMode={isDarkMode}
              onPress={() => router.push({ pathname: '/informe/[id]', params: { id: item.id } })}
              onDescargar={() => manejarDescargar(item.id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.vacioContenedor}>
              <View
                style={[
                  styles.vacioIconoCirculo,
                  { backgroundColor: tema.fondo },
                ]}
              >
                <Ionicons
                  name={busqueda ? 'search-outline' : 'document-text-outline'}
                  size={36}
                  color={tema.acento}
                />
              </View>
              <Text style={[styles.textoVacio, { color: tema.texto }]}>
                {busqueda ? 'Sin resultados encontrados' : 'No hay informes registrados'}
              </Text>
              <Text style={[styles.ayudaVacio, { color: tema.textoSecundario }]}>
                {busqueda
                  ? `No se encontraron coincidencias para "${busqueda}".`
                  : 'Ve a la pestaña de Cursos, presiona los tres puntos de un curso y selecciona "Generar Reporte".'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

interface PropsTarjeta {
  informe: Informe;
  deshabilitado: boolean;
  isDarkMode: boolean;
  onPress: () => void;
  onDescargar: () => void;
}

const TarjetaInforme = ({ informe, deshabilitado, isDarkMode, onPress, onDescargar }: PropsTarjeta) => {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  return (
  <TouchableOpacity
    style={[
      styles.tarjetaCard,
      {
        backgroundColor: tema.superficie,
        borderColor: tema.borde,
      },
    ]}
    onPress={onPress}
    activeOpacity={0.88}
  >
    {/* Icono decorativo de documento */}
    <View
      style={[
        styles.iconoDocumentoBadge,
        { backgroundColor: tema.fondo },
      ]}
    >
      <Ionicons name="document-text" size={22} color={tema.acento} />
    </View>

    {/* Detalle del informe */}
    <View style={styles.infoContenedor}>
      <View style={styles.filaEncabezadoCard}>
        <Text
          style={[styles.numeroInformeText, { color: tema.acento }]}
          numberOfLines={1}
        >
          {informe.numeroInforme ? `Informe N° ${informe.numeroInforme}` : 'Informe Académico'}
        </Text>
        <View
          style={[
            styles.pillBadge,
            { backgroundColor: tema.fondo },
          ]}
        >
          <Text
            style={[
              styles.pillBadgeTexto,
              { color: tema.texto },
            ]}
          >
            PDF
          </Text>
        </View>
      </View>

      <Text style={[styles.cursoNombreText, { color: tema.texto }]} numberOfLines={1}>
        {informe.nombreCurso}
      </Text>

      <View style={styles.filaFechaText}>
        <Ionicons name="calendar-outline" size={13} color={tema.textoSecundario} />
        <Text style={[styles.fechaText, { color: tema.textoSecundario }]}>
          {formatearFecha(informe.creadoEn)}
        </Text>
      </View>
    </View>

    {/* Botón de acción para descarga directa */}
    <TouchableOpacity
      style={[
        styles.botonAccionDescargar,
        {
          backgroundColor: tema.fondo,
          borderColor: tema.borde,
        },
        deshabilitado && styles.botonAccionDeshabilitado,
      ]}
      onPress={onDescargar}
      disabled={deshabilitado}
      activeOpacity={0.7}
    >
      <Ionicons
        name="cloud-download-outline"
        size={20}
        color={deshabilitado ? tema.textoSecundario : tema.acento}
      />
    </TouchableOpacity>
  </TouchableOpacity>
  );
};

const crear_styles = (t: Tema) => StyleSheet.create({
  contenedorPadre: {
    flex: 1,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  titulosContenedor: {
    flex: 1,
  },
  tituloPagina: {
    fontFamily: fuentes.titulo, letterSpacing: -0.4, transform: [{ skewX: '-10deg' }], fontSize: 22,
  },
  subtituloPagina: {
    fontFamily: fuentes.texto, fontSize: 13,
    marginTop: 2,
  },
  contenedorBuscador: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.2,
  },
  iconoBuscador: {
    marginRight: 8,
  },
  inputBuscador: {
    flex: 1,
    fontFamily: fuentes.texto, fontSize: 14,
  },
  listaContenido: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  tarjetaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  iconoDocumentoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContenedor: {
    flex: 1,
  },
  filaEncabezadoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    paddingRight: 8,
  },
  numeroInformeText: {
    fontFamily: fuentes.textoFuerte, fontSize: 12,
    textTransform: 'uppercase',
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pillBadgeTexto: {
    fontFamily: fuentes.textoFuerte, fontSize: 10,
  },
  cursoNombreText: {
    fontFamily: fuentes.textoFuerte, fontSize: 15,
    marginBottom: 4,
  },
  filaFechaText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fechaText: {
    fontFamily: fuentes.texto, fontSize: 12,
  },
  botonAccionDescargar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    borderWidth: 1,
  },
  botonAccionDeshabilitado: {
    backgroundColor: t.fondo,
    borderColor: t.borde,
  },
  cargandoContenedor: {
    marginTop: 60,
    alignItems: 'center',
    gap: 12,
  },
  textoCargando: {
    fontFamily: fuentes.texto, fontSize: 14,
  },
  vacioContenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  vacioIconoCirculo: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  textoVacio: {
    fontFamily: fuentes.textoFuerte, fontSize: 16,
    marginBottom: 6,
  },
  ayudaVacio: {
    fontFamily: fuentes.texto, fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});