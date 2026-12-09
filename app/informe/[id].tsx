// Vista previa del informe (diseño Figma) + descargar o compartir el PDF
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { alerta } from '../../src/components/ui/Alerta';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useInformes } from '../../src/hooks/useInformes';
import { InformeCompleto } from '../../src/models/Informe';
import { InformeService } from '../../src/services/informeService';
import { LIMITE_PLAN_MEJORA } from '../../src/utils/estadisticas';
import { formatearFecha } from '../../src/utils/fechas';

import { fuentes, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

// "1 evaluación adjunta" / "3 evaluaciones adjuntas"
const contar = (cantidad: number, singular: string, plural: string) => `${cantidad} ${cantidad === 1 ? singular : plural}`;

export default function VistaPreviaInformeScreen() {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const { bottom } = useSafeAreaInsets(); // botones del celular: el pie va encima de ellos
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { perfilDocente } = useAuth();
  const { descargarInforme, descargarWordInforme, compartirInforme, eliminarInforme, generandoPdf } = useInformes();
  const [datos, setDatos] = useState<InformeCompleto | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    InformeService.obtenerInformeCompleto(id)
      .then(setDatos)
      .finally(() => setCargando(false));
  }, [id]);

  // Ejecuta descargar/compartir y avisa si algo falla
  const ejecutar = async (accion: (informeId: string) => Promise<void>) => {
    try {
      await accion(id);
    } catch (error) {
      console.error('[VistaPrevia] Error con el PDF:', error);
      alerta('Error', 'No se pudo generar el informe.');
    }
  };

  const manejarEliminar = () => {
    alerta('Eliminar informe', '¿Seguro que deseas eliminar este informe?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await eliminarInforme(id);
          router.back();
        },
      },
    ]);
  };

  if (cargando) {
    return <ActivityIndicator style={{ flex: 1 }} color={tema.acento} />;
  }

  if (!datos) {
    return (
      <SafeAreaView style={styles.contenedor}>
        <Text style={styles.textoVacio}>No se encontró el informe.</Text>
      </SafeAreaView>
    );
  }

  const { informe, unidades, evidencias, plantilla } = datos;
  const adjuntos = informe.contenido?.contenido.adjuntos ?? [];
  // los PDF y documentos adjuntos no van dentro del informe: se comparten aparte
  const compartirAdjunto = (uri: string) =>
    Sharing.shareAsync(uri).catch(() => alerta('No se pudo compartir', 'El archivo ya no está en el celular.'));
  const nombresUnidades = unidades.map((u) => u.nombreUnidad).join(', ');
  const fotos = evidencias.filter((e) => e.tipoArchivo === 'IMAGE' && e.rutaArchivoLocal);

  // Resumen de evidencias por tipo de actividad
  const sesiones = evidencias.filter((e) => e.tipoActividad === 'Sesión de clase').length;
  const evaluaciones = evidencias.filter((e) => e.tipoActividad === 'Evaluación').length;
  const otras = evidencias.length - sesiones - evaluaciones;

  return (
    <SafeAreaView style={styles.contenedor} edges={['top', 'left', 'right']}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.botonHeader} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={tema.texto} />
        </TouchableOpacity>
        <Text style={styles.titulo}>Vista previa del informe</Text>
        <TouchableOpacity style={styles.botonHeader} onPress={manejarEliminar}>
          <Ionicons name="trash-outline" size={21} color={tema.peligro} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.contenido, { paddingBottom: 110 + bottom }]}>
        {/* TARJETA DE ESTADO */}
        <View style={styles.tarjetaEstado}>
          <View style={styles.filaEstado}>
            <Text style={styles.tituloEstado}>Informe generado</Text>
            <Text style={styles.etiquetaListo}>Listo</Text>
          </View>
          <Text style={styles.cursoEstado}>{informe.nombreCurso}</Text>
          <Text style={styles.detalleEstado}>
            {nombresUnidades} · Generado: {formatearFecha(informe.creadoEn)}
          </Text>
        </View>

        {/* HOJA DEL INFORME */}
        <View style={styles.hoja}>
          <Text style={styles.universidad}>{plantilla.nombreInstitucion}</Text>
          <Text style={styles.tituloHoja}>INFORME N° {informe.numeroInforme}</Text>
          <View style={styles.divisor} />

          <Text style={styles.textoHoja}>Docente: {perfilDocente?.nombreCompleto ?? informe.remitenteNombre}</Text>
          <Text style={styles.textoHoja}>Curso: {informe.nombreCurso}</Text>
          <Text style={styles.textoHoja}>Unidad: {nombresUnidades}</Text>
          <Text style={styles.textoHoja}>Ciclo: {informe.ciclo} · {informe.semestre}</Text>

          <Text style={styles.seccionHoja}>1. Resumen de evidencias</Text>
          {evidencias.length === 0 ? (
            <Text style={styles.vineta}>• Sin evidencias registradas</Text>
          ) : (
            <>
              {sesiones > 0 && <Text style={styles.vineta}>• {contar(sesiones, 'sesión de clase registrada', 'sesiones de clase registradas')}</Text>}
              {evaluaciones > 0 && <Text style={styles.vineta}>• {contar(evaluaciones, 'evaluación adjunta', 'evaluaciones adjuntas')}</Text>}
              {otras > 0 && <Text style={styles.vineta}>• {contar(otras, 'otra actividad', 'otras actividades')}</Text>}
            </>
          )}

          <Text style={styles.seccionHoja}>2. Estadísticas de notas</Text>
          {unidades.map((u) => (
            <View key={u.id}>
              {unidades.length > 1 && <Text style={styles.subUnidad}>{u.nombreUnidad}</Text>}
              <Text style={styles.vineta}>• {u.cantidadAprobados + u.cantidadDesaprobados} estudiantes evaluados</Text>
              <Text style={styles.vineta}>• {u.porcentajeAprobados}% aprobados · {u.porcentajeDesaprobados}% desaprobados</Text>
              {u.porcentajeDesaprobados >= LIMITE_PLAN_MEJORA && (
                <Text style={styles.alerta}>⚠ Requiere Plan de Mejora Académica</Text>
              )}
            </View>
          ))}

          <Text style={styles.seccionHoja}>3. Evidencias fotográficas</Text>
          {fotos.length === 0 ? (
            <Text style={styles.vineta}>• Sin fotografías</Text>
          ) : (
            <View style={styles.filaFotos}>
              {fotos.map((e) => (
                <Image key={e.id} source={{ uri: e.rutaArchivoLocal! }} style={styles.foto} />
              ))}
            </View>
          )}

          {adjuntos.length > 0 && (
            <>
              <Text style={styles.seccionHoja}>4. Adjuntos (toca para compartir)</Text>
              {adjuntos.map((a) => (
                <TouchableOpacity key={a.uri} onPress={() => compartirAdjunto(a.uri)}>
                  <Text style={styles.vineta}>• {a.nombre}</Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      </ScrollView>

            {/* BOTONES */}
      <View style={[styles.pie, { paddingBottom: 20 + bottom }]}>
        <TouchableOpacity style={[styles.botonDescargar, generandoPdf && styles.deshabilitado]} onPress={() => ejecutar(descargarInforme)} disabled={generandoPdf}>
          {generandoPdf ? (
            <ActivityIndicator color={tema.botonTexto} />
          ) : (
            <Text style={styles.textoDescargar} numberOfLines={1} adjustsFontSizeToFit>
              Descargar PDF
            </Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.botonDescargar, generandoPdf && styles.deshabilitado]} onPress={() => ejecutar(descargarWordInforme)} disabled={generandoPdf}>
          <Text style={styles.textoDescargar} numberOfLines={1} adjustsFontSizeToFit>
            Descargar Word
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.botonCompartir, generandoPdf && styles.deshabilitado]} onPress={() => ejecutar(compartirInforme)} disabled={generandoPdf}>
          <Text style={styles.textoCompartir} numberOfLines={1} adjustsFontSizeToFit>
            Compartir
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const crear_styles = (t: Tema) => StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: t.superficie },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  botonHeader: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  titulo: { fontFamily: fuentes.textoFuerte, fontSize: 17, color: t.texto },
  contenido: { paddingHorizontal: 20, paddingBottom: 110, gap: 16 },
  // Tarjeta "Informe generado"
  tarjetaEstado: { backgroundColor: t.fondo, borderWidth: 1, borderColor: t.borde, borderRadius: 14, padding: 14, gap: 4 },
  filaEstado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tituloEstado: { fontFamily: fuentes.textoFuerte, fontSize: 15, color: t.texto },
  etiquetaListo: { fontFamily: fuentes.textoFuerte, fontSize: 11, color: t.texto, backgroundColor: t.fondo, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  cursoEstado: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario },
  detalleEstado: { fontFamily: fuentes.texto, fontSize: 11, color: t.textoSecundario },
  // Hoja del informe
  hoja: { borderWidth: 1, borderColor: t.borde, borderRadius: 10, padding: 20, gap: 4 },
  universidad: { fontFamily: fuentes.texto, fontSize: 9, color: t.textoSecundario, textAlign: 'center' },
  tituloHoja: { fontFamily: fuentes.textoFuerte, fontSize: 11, color: t.texto, textAlign: 'center', marginTop: 8 },
  divisor: { height: 1, backgroundColor: t.fondo, marginVertical: 10 },
  textoHoja: { fontFamily: fuentes.texto, fontSize: 11, color: t.texto },
  seccionHoja: { fontFamily: fuentes.textoFuerte, fontSize: 11, color: t.texto, marginTop: 10 },
  subUnidad: { fontFamily: fuentes.textoFuerte, fontSize: 10, color: t.texto, marginTop: 4 },
  vineta: { fontFamily: fuentes.texto, fontSize: 10, color: t.textoSecundario, marginLeft: 8 },
  alerta: { fontFamily: fuentes.texto, fontSize: 10, color: t.texto, marginLeft: 8 },
  filaFotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  foto: { width: 64, height: 48, borderRadius: 4, backgroundColor: t.fondo },
  textoVacio: { fontFamily: fuentes.texto, fontSize: 15, color: t.textoSecundario, textAlign: 'center', marginTop: 40 },
  // Botones inferiores
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, padding: 20, backgroundColor: t.superficie },
  botonDescargar: { flex: 1, height: 48, borderRadius: 12, backgroundColor: t.botonFondo, justifyContent: 'center', alignItems: 'center' },
  textoDescargar: { color: t.botonTexto, fontFamily: fuentes.texto, fontSize: 15, },
  botonCompartir: { flex: 1, height: 48, borderRadius: 12, backgroundColor: t.fondo, borderWidth: 1, borderColor: t.borde, justifyContent: 'center', alignItems: 'center' },
  textoCompartir: { color: t.texto, fontFamily: fuentes.texto, fontSize: 15, },
  deshabilitado: { opacity: 0.6 },
});