import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { alerta } from '../../src/components/ui/Alerta';
import { BotonPrincipal } from '../../src/components/ui/BotonPrincipal';
import { CampoTexto } from '../../src/components/ui/CampoTexto';
import { useAuth } from '../../src/context/AuthContext';
import { CATALOGO, definicionDelCatalogo, TipoCatalogo } from '../../src/data/catalogoPlantillas';
import { Curso } from '../../src/models/Curso';
import { UNIDADES_INFORME } from '../../src/models/Informe';
import { Adjunto, ContenidoInforme, DefinicionPlantilla, InformeConPlantilla, LadoMargen, TipoSeccion } from '../../src/models/Plantilla';
import { CursoService } from '../../src/services/cursoService';
import { DatosInforme, informeDatosService } from '../../src/services/informeDatosService';
import { InformeService } from '../../src/services/informeService';
import { plantillaService } from '../../src/services/plantillaService';
import { guardarAdjunto } from '../../src/utils/adjuntos';
import { firmaGuardada, guardarFirma } from '../../src/utils/firma';
import { reemplazarMarcadores } from '../../src/utils/informeTexto';
import { METODOLOGIA_POR_DEFECTO, recomendacionAutomatica, resumenAutomatico } from '../../src/utils/textosAutomaticos';

import { fuentes, inclinacionTitulo, radios, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

type Opcion = { id: string; plantillaId: string | null; nombre: string; descripcion?: string; definicion: DefinicionPlantilla };

// El mismo formulario de siempre, repartido en pasos cortos para que no abrume.
const PASOS = [
  { titulo: '¿Qué informe harás?', ayuda: 'Elige el tipo. Ya viene con los logos de la UNTRM y la FISME.' },
  { titulo: '¿De qué cursos?', ayuda: 'Marca los cursos y la unidad que vas a informar.' },
  { titulo: '¿Para quién es?', ayuda: 'Solo revisa estos datos. Casi todo ya está lleno.' },
  { titulo: 'Últimos detalles', ayuda: 'Todo es opcional. Puedes generar el informe ahora mismo.' },
];

const ICONOS_CATALOGO: Record<TipoCatalogo, keyof typeof Ionicons.glyphMap> = {
  unidad: 'layers-outline',
  fin_ciclo: 'ribbon-outline',
};

// Nombres claros para los campos del oficio (en la plantilla vienen como "A", "DE", "REF.")
const ETIQUETAS: Record<string, string> = {
  a: '¿A quién va dirigido?',
  asunto: 'Asunto',
  numero: 'Número de informe',
  fecha: 'Fecha',
  de: 'Tu nombre y cargo',
  ref: 'Referencia',
};
const CAMPOS_PRINCIPALES = ['a', 'asunto'];

const TEXTOS_LIBRES: { tipo: TipoSeccion; etiqueta: string; ayuda?: string }[] = [
  { tipo: 'apertura', etiqueta: 'Párrafo de apertura' },
  { tipo: 'resumen', etiqueta: 'Resumen o conclusiones', ayuda: 'Ya lo escribimos con tus notas. Cámbialo si quieres; un punto por línea.' },
  { tipo: 'recomendacion', etiqueta: 'Recomendaciones', ayuda: 'Sugeridas según tus resultados. Un punto por línea.' },
];

// La firma siempre va al pie; además puede ir en el margen de cada página (opcional)
const FIRMA_EN_MARGEN: { valor: LadoMargen | null; etiqueta: string }[] = [
  { valor: null, etiqueta: 'No' },
  { valor: 'izquierda', etiqueta: 'Izquierda' },
  { valor: 'derecha', etiqueta: 'Derecha' },
];

export default function NuevoInformeScreen() {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const router = useRouter();
  const { cursoId } = useLocalSearchParams<{ cursoId?: string }>();
  const { cuentaId, perfilDocente } = useAuth();

  const [paso, setPaso] = useState(0);
  const [opciones, setOpciones] = useState<Opcion[]>([]);
  const [opcionId, setOpcionId] = useState<string | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoIds, setCursoIds] = useState<string[]>(cursoId ? [cursoId] : []);
  const [unidades, setUnidades] = useState<string[]>(['Unidad 1']);
  const [datos, setDatos] = useState<DatosInforme | null>(null);
  const [anterior, setAnterior] = useState<InformeConPlantilla | null>(null);

  const [campos, setCampos] = useState<Record<string, string>>({});
  const [textos, setTextos] = useState<Partial<Record<TipoSeccion, string>>>({});
  const [metodologias, setMetodologias] = useState<Record<string, string>>({});
  const [verMasCampos, setVerMasCampos] = useState(false);
  const [firma, setFirma] = useState<string | null>(null);
  const [conFirma, setConFirma] = useState(true);
  const [firmaMargen, setFirmaMargen] = useState<LadoMargen | null>(null);
  const [adjuntos, setAdjuntos] = useState<Adjunto[]>([]);
  // último texto automático puesto en cada campo: si el docente no lo tocó, se actualiza al cambiar cursos o unidades
  const automaticos = useRef<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  const opcion = opciones.find((o) => o.id === opcionId) ?? null;
  const tiposEnPlantilla = useMemo(() => new Set(opcion?.definicion.secciones.map((s) => s.tipo)), [opcion]);
  const propias = opciones.filter((o) => o.plantillaId);
  const delCatalogo = opciones.filter((o) => !o.plantillaId);

  useEffect(() => {
    if (cuentaId) setFirma(firmaGuardada(cuentaId));
  }, [cuentaId]);

  useEffect(() => {
    if (!perfilDocente) return;
    (async () => {
      const guardadas = await plantillaService.listar();
      const lista: Opcion[] = [
        ...CATALOGO.map((c) => ({
          id: `catalogo-${c.tipo}`,
          plantillaId: null,
          nombre: c.tipo === 'fin_ciclo' ? 'Informe final' : c.nombre,
          descripcion: c.tipo === 'fin_ciclo' ? 'Resumen de todo el ciclo' : 'Resultados y evidencias de una unidad',
          definicion: definicionDelCatalogo(c.tipo, 'B'),
        })),
        ...guardadas
          .sort((a, b) => Number(b.esPredeterminada) - Number(a.esPredeterminada))
          .map((p) => ({ id: p.id, plantillaId: p.id, nombre: p.nombre, definicion: p.definicion })),
      ];
      setOpciones(lista);
      setOpcionId(guardadas.find((p) => p.esPredeterminada)?.id ?? lista[0]?.id ?? null);
      setCursos(await CursoService.obtenerCursosPorDocente(perfilDocente.id));
      setAnterior(await InformeService.obtenerUltimoContenido(perfilDocente.id));
    })().catch((e) => console.error('[NuevoInforme] Error al cargar:', e));
  }, [perfilDocente]);

  useEffect(() => {
    if (!perfilDocente) return;
    informeDatosService
      .reunir({ perfilDocenteId: perfilDocente.id, cursoIds, unidades: UNIDADES_INFORME.filter((u) => unidades.includes(u)) })
      .then(setDatos)
      .catch((e) => console.error('[NuevoInforme] Error al reunir datos:', e));
  }, [perfilDocente, cursoIds, unidades]);

  useEffect(() => {
    if (!opcion || !datos) return;
    const valores = datos.valores;
    const autocompletado: Record<string, string> = {};
    for (const c of opcion.definicion.campos) {
      autocompletado[c.clave] =
        c.clave === 'numero'
          ? datos.numeroSugerido
          : c.clave === 'fecha'
            ? datos.fecha
            : c.clave === 'de'
              ? `${valores.docente}\nDocente de la Universidad`
              : c.clave === 'a'
                ? anterior?.contenido.campos.a ?? c.valor
                : reemplazarMarcadores(c.valor, valores);
    }
    setCampos(autocompletado);
    const apertura = opcion.definicion.secciones.find((s) => s.tipo === 'apertura')?.texto;
    setTextos({ apertura: apertura ? reemplazarMarcadores(apertura, valores) : undefined });
  }, [opcionId, datos?.valores.unidades, datos?.valores.semestre, anterior]);

  // Resumen, recomendaciones y metodologías ya escritos con los datos, para que el informe no salga vacío
  useEffect(() => {
    if (!datos) return;
    const sugeridos: Record<string, string> = {
      resumen: resumenAutomatico(datos),
      recomendacion: recomendacionAutomatica(datos),
      ...Object.fromEntries(datos.cursos.map((dc) => [`metodologia:${dc.curso.id}`, METODOLOGIA_POR_DEFECTO])),
    };
    const sinTocar = (clave: string, actual?: string) => !actual?.trim() || actual === automaticos.current[clave];
    setTextos((t) => ({
      ...t,
      resumen: sinTocar('resumen', t.resumen) ? sugeridos.resumen : t.resumen,
      recomendacion: sinTocar('recomendacion', t.recomendacion) ? sugeridos.recomendacion : t.recomendacion,
    }));
    setMetodologias((m) => {
      const nuevas = { ...m };
      for (const dc of datos.cursos) if (sinTocar(`metodologia:${dc.curso.id}`, m[dc.curso.id])) nuevas[dc.curso.id] = METODOLOGIA_POR_DEFECTO;
      return nuevas;
    });
    automaticos.current = sugeridos;
  }, [datos]);

  const alternar = (lista: string[], valor: string) => (lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]);

  const usarAnterior = () => {
    if (!anterior) return;
    const previo = anterior.contenido;
    setCampos((c) => ({ ...c, a: previo.campos.a ?? c.a, de: previo.campos.de ?? c.de, ref: previo.campos.ref ?? c.ref }));
    setTextos((t) => ({ ...t, resumen: previo.textos?.resumen, recomendacion: previo.textos?.recomendacion }));
    setMetodologias((m) => ({ ...m, ...previo.metodologias }));
    alerta('Datos cargados', 'Usamos los datos de tu último informe. Revísalos antes de seguir.');
  };

  const elegirFirma = async () => {
    if (!cuentaId) return;
    const resultado = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (resultado.canceled) return;
    try {
      setFirma(guardarFirma(cuentaId, resultado.assets[0].uri));
      setConFirma(true);
    } catch (error) {
      console.error('[NuevoInforme] Error al guardar la firma:', error);
      alerta('No se pudo guardar', 'Intenta con otra imagen de tu firma.');
    }
  };

  const agregarAdjuntos = async () => {
    const resultado = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: true, copyToCacheDirectory: true });
    if (resultado.canceled) return;
    try {
      setAdjuntos((lista) => [...lista, ...resultado.assets.map((a) => guardarAdjunto(a.uri, a.name))]);
    } catch (error) {
      console.error('[NuevoInforme] Error al guardar el adjunto:', error);
      alerta('No se pudo adjuntar', 'Intenta con otro archivo.');
    }
  };

  /** Revisa lo que pide cada paso antes de avanzar. Devuelve el problema o null. */
  const problemaDelPaso = (n: number): string | null => {
    if (n === 1 && !cursoIds.length) return 'Marca al menos un curso.';
    if (n === 1 && !unidades.length) return 'Marca al menos una unidad.';
    if (n === 2 && !campos.a?.trim()) return 'Escribe a quién va dirigido el informe.';
    if (n === 2 && campos.asunto !== undefined && !campos.asunto.trim()) return 'Escribe el asunto del informe.';
    return null;
  };

  const siguiente = () => {
    const problema = problemaDelPaso(paso);
    if (problema) {
      alerta('Falta un dato', problema);
      return;
    }
    if (paso < PASOS.length - 1) setPaso(paso + 1);
    else generar();
  };

  const atras = () => (paso > 0 ? setPaso(paso - 1) : router.back());

  const generar = async () => {
    if (!perfilDocente || !opcion || !datos) return;

    const contenido: ContenidoInforme = {
      campos,
      textos,
      metodologias,
      firma: conFirma && firma ? firma : undefined,
      firmaMargen: conFirma && firma && firmaMargen ? firmaMargen : undefined,
      adjuntos: tiposEnPlantilla.has('documentacion') && adjuntos.length ? adjuntos : undefined,
    };
    const guardado: InformeConPlantilla = {
      plantillaNombre: opcion.nombre,
      definicion: opcion.definicion,
      cursoIds,
      unidades: datos.unidades,
      contenido,
      resultados: Object.fromEntries(
        datos.cursos.map((dc) => [
          dc.curso.id,
          dc.resultados.map((r) => ({ nombreUnidad: r.nombreUnidad, aprobados: r.aprobados, desaprobados: r.desaprobados })),
        ])
      ),
    };

    setGuardando(true);
    try {
      const id = await InformeService.crearInformeConPlantilla({ perfilDocenteId: perfilDocente.id, plantillaId: opcion.plantillaId, datos, guardado });
      router.replace({ pathname: '/informe/[id]', params: { id } });
    } catch (error) {
      console.error('[NuevoInforme] Error al guardar:', error);
      alerta('Error', 'No se pudo guardar el informe.');
    } finally {
      setGuardando(false);
    }
  };

  if (!perfilDocente) {
    // Sin perfil no hay plantillas que cargar: mostrar el motivo en vez de quedarse cargando
    return (
      <View style={styles.centro}>
        <Text style={styles.avisoTitulo}>No encontramos tu perfil de docente.</Text>
        <Text style={styles.ayuda}>Cierra sesión y vuelve a entrar para crearlo.</Text>
      </View>
    );
  }

  if (!opcion) {
    return <ActivityIndicator style={{ flex: 1, backgroundColor: tema.fondo }} color={tema.acento} />;
  }

  const tarjetaOpcion = (o: Opcion, icono: keyof typeof Ionicons.glyphMap) => {
    const activa = o.id === opcionId;
    return (
      <TouchableOpacity key={o.id} style={[styles.tarjeta, activa && styles.tarjetaActiva]} onPress={() => setOpcionId(o.id)} activeOpacity={0.85}>
        <View style={[styles.icono, activa && styles.iconoActivo]}>
          <Ionicons name={icono} size={22} color={activa ? tema.botonTexto : tema.texto} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.tarjetaTitulo}>{o.nombre}</Text>
          {!!o.descripcion && <Text style={styles.tarjetaAyuda}>{o.descripcion}</Text>}
        </View>
        <Ionicons name={activa ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={activa ? tema.acento : tema.borde} />
      </TouchableOpacity>
    );
  };

  const campoOficio = (clave: string) => {
    const definicion = opcion.definicion.campos.find((c) => c.clave === clave);
    if (!definicion) return null;
    const largo = clave === 'a' || clave === 'de' || clave === 'asunto' || clave === 'ref';
    return (
      <CampoTexto
        key={clave}
        etiqueta={ETIQUETAS[clave] ?? definicion.etiqueta}
        value={campos[clave] ?? ''}
        onChangeText={(t) => setCampos((prev) => ({ ...prev, [clave]: t }))}
        multiline={largo}
        style={largo ? styles.campoLargo : undefined}
      />
    );
  };

  const camposSecundarios = opcion.definicion.campos.map((c) => c.clave).filter((c) => !CAMPOS_PRINCIPALES.includes(c));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={atras} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={tema.texto} />
        </TouchableOpacity>
        <Text style={styles.pasoTexto}>Paso {paso + 1} de {PASOS.length}</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.progreso}>
        {PASOS.map((_, i) => (
          <View key={i} style={[styles.segmento, i <= paso && styles.segmentoActivo]} />
        ))}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Text style={styles.titulo}>{PASOS[paso].titulo}</Text>
          <Text style={styles.subtitulo}>{PASOS[paso].ayuda}</Text>

          {paso === 0 && (
            <>
              {delCatalogo.map((o) => tarjetaOpcion(o, ICONOS_CATALOGO[o.id.replace('catalogo-', '') as TipoCatalogo]))}
              {propias.length > 0 && (
                <>
                  <Text style={styles.grupo}>Tus plantillas</Text>
                  {propias.map((o) => tarjetaOpcion(o, 'document-outline'))}
                </>
              )}
            </>
          )}

          {paso === 1 && (
            <>
              {cursos.length === 0 && <Text style={styles.ayuda}>Aún no tienes cursos registrados.</Text>}
              {cursos.map((c) => {
                const elegido = cursoIds.includes(c.id);
                const sinNotas = datos?.cursos.find((d) => d.curso.id === c.id)?.resultados.length === 0;
                return (
                  <TouchableOpacity key={c.id} style={[styles.tarjeta, elegido && styles.tarjetaActiva]} onPress={() => setCursoIds((l) => alternar(l, c.id))} activeOpacity={0.85}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tarjetaTitulo}>{c.nombre}</Text>
                      {elegido && sinNotas && <Text style={styles.tarjetaAyuda}>Aún no tiene notas en esta unidad.</Text>}
                    </View>
                    <Ionicons name={elegido ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={elegido ? tema.acento : tema.borde} />
                  </TouchableOpacity>
                );
              })}

              <Text style={styles.grupo}>Unidad</Text>
              <View style={styles.chips}>
                {UNIDADES_INFORME.map((u) => {
                  const activa = unidades.includes(u);
                  return (
                    <TouchableOpacity key={u} style={[styles.chip, activa && styles.chipActivo]} onPress={() => setUnidades((l) => alternar(l, u))}>
                      <Text style={[styles.textoChip, activa && styles.textoChipActivo]}>{u}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {paso === 2 && (
            <>
              {anterior && (
                <TouchableOpacity style={styles.atajo} onPress={usarAnterior} activeOpacity={0.85}>
                  <Ionicons name="refresh-outline" size={18} color={tema.acento} />
                  <Text style={styles.textoAtajo}>Usar los datos de mi último informe</Text>
                </TouchableOpacity>
              )}
              {CAMPOS_PRINCIPALES.map(campoOficio)}
              {camposSecundarios.length > 0 && (
                <>
                  <TouchableOpacity style={styles.verMas} onPress={() => setVerMasCampos(!verMasCampos)}>
                    <Text style={styles.textoVerMas}>{verMasCampos ? 'Ocultar' : 'Ver'} datos que ya llenamos por ti</Text>
                    <Ionicons name={verMasCampos ? 'chevron-up' : 'chevron-down'} size={18} color={tema.textoSecundario} />
                  </TouchableOpacity>
                  {verMasCampos && camposSecundarios.map(campoOficio)}
                </>
              )}
            </>
          )}

          {paso === 3 && (
            <>
              <Text style={styles.grupo}>Tu firma</Text>
              {firma ? (
                <View style={styles.tarjetaFirma}>
                  <View style={styles.papel}>
                    <Image source={{ uri: firma }} style={styles.imagenFirma} resizeMode="contain" />
                  </View>
                  <View style={styles.filaFirma}>
                    <Text style={styles.tarjetaTitulo}>Poner mi firma</Text>
                    <Switch value={conFirma} onValueChange={setConFirma} trackColor={{ true: tema.acento, false: tema.borde }} thumbColor="#FFFFFF" />
                  </View>
                  {conFirma && (
                    <View>
                      <Text style={styles.tarjetaTitulo}>También en el margen</Text>
                      <Text style={styles.tarjetaAyuda}>Además de la firma al pie, va al costado de cada página, a media hoja.</Text>
                      <View style={[styles.chips, { marginTop: 8 }]}>
                        {FIRMA_EN_MARGEN.map((p) => {
                          const activa = firmaMargen === p.valor;
                          return (
                            <TouchableOpacity key={p.etiqueta} style={[styles.chip, activa && styles.chipActivo]} onPress={() => setFirmaMargen(p.valor)}>
                              <Text style={[styles.textoChip, activa && styles.textoChipActivo]}>{p.etiqueta}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}
                  <TouchableOpacity onPress={elegirFirma}>
                    <Text style={styles.textoAtajo}>Cambiar firma</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.subirFirma} onPress={elegirFirma} activeOpacity={0.85}>
                  <Ionicons name="create-outline" size={26} color={tema.texto} />
                  <Text style={styles.tarjetaTitulo}>Subir mi firma</Text>
                  <Text style={[styles.tarjetaAyuda, { textAlign: 'center' }]}>
                    Una imagen de tu firma (mejor PNG con fondo blanco). Se guarda para tus próximos informes.
                  </Text>
                </TouchableOpacity>
              )}

              {tiposEnPlantilla.has('documentacion') && (
                <>
                  <Text style={styles.grupo}>Adjuntos</Text>
                  {adjuntos.map((a, i) => (
                    <View key={a.uri} style={styles.filaAdjunto}>
                      <Ionicons name={a.esImagen ? 'image-outline' : 'document-attach-outline'} size={20} color={tema.texto} />
                      <Text style={[styles.tarjetaTitulo, { flex: 1, fontSize: 14 }]} numberOfLines={1}>
                        {a.nombre}
                      </Text>
                      <TouchableOpacity onPress={() => setAdjuntos((l) => l.filter((_, k) => k !== i))} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Ionicons name="close-circle" size={22} color={tema.textoSecundario} />
                      </TouchableOpacity>
                    </View>
                  ))}
                  <TouchableOpacity style={styles.subirFirma} onPress={agregarAdjuntos} activeOpacity={0.85}>
                    <Ionicons name="attach-outline" size={26} color={tema.texto} />
                    <Text style={styles.tarjetaTitulo}>Agregar adjuntos</Text>
                    <Text style={[styles.tarjetaAyuda, { textAlign: 'center' }]}>
                      Sílabos, registros, fotos o PDF. Se listan en «Documentación adjunta» y las fotos van como anexos al final.
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {TEXTOS_LIBRES.filter((t) => tiposEnPlantilla.has(t.tipo)).map((item) => (
                <CampoTexto
                  key={item.tipo}
                  etiqueta={item.etiqueta}
                  ayuda={item.ayuda}
                  multiline
                  style={styles.campoTexto}
                  value={textos[item.tipo] ?? ''}
                  onChangeText={(t) => setTextos((prev) => ({ ...prev, [item.tipo]: t }))}
                />
              ))}

              {tiposEnPlantilla.has('actividades_por_curso') &&
                datos?.cursos.map(({ curso }) => (
                  <CampoTexto
                    key={curso.id}
                    etiqueta={`Metodología: ${curso.nombre}`}
                    multiline
                    style={styles.campoLargo}
                    placeholder="Ej. Clases magistrales, aprendizaje basado en problemas..."
                    value={metodologias[curso.id] ?? ''}
                    onChangeText={(t) => setMetodologias((prev) => ({ ...prev, [curso.id]: t }))}
                  />
                ))}
            </>
          )}
        </ScrollView>

        <View style={styles.pie}>
          <BotonPrincipal
            texto={paso === PASOS.length - 1 ? 'Generar informe' : 'Siguiente'}
            onPress={siguiente}
            cargando={guardando}
            style={{ marginTop: 0 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const crear_styles = (t: Tema) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: t.fondo },
    centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: t.fondo },
    avisoTitulo: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: t.texto, textAlign: 'center', marginBottom: 8 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 50 },
    pasoTexto: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.textoSecundario },
    progreso: { flexDirection: 'row', gap: 6, paddingHorizontal: 20 },
    segmento: { flex: 1, height: 4, borderRadius: 2, backgroundColor: t.borde },
    segmentoActivo: { backgroundColor: t.acento },
    contenido: { padding: 20, paddingBottom: 32 },
    titulo: { fontFamily: fuentes.titulo, fontSize: 26, color: t.texto, letterSpacing: -0.5, transform: inclinacionTitulo, marginTop: 8 },
    subtitulo: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario, marginTop: 6, marginBottom: 22, lineHeight: 20 },
    grupo: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.textoSecundario, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 14, marginBottom: 10 },
    ayuda: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario, textAlign: 'center' },
    tarjeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      borderRadius: radios.tarjeta,
      borderWidth: 1.5,
      borderColor: t.borde,
      backgroundColor: t.superficie,
      marginBottom: 10,
    },
    tarjetaActiva: { borderColor: t.acento },
    icono: { width: 44, height: 44, borderRadius: 14, backgroundColor: t.fondo, alignItems: 'center', justifyContent: 'center' },
    iconoActivo: { backgroundColor: t.botonFondo },
    tarjetaTitulo: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: t.texto },
    tarjetaAyuda: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, marginTop: 3 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: radios.boton, borderWidth: 1, borderColor: t.borde, backgroundColor: t.superficie },
    chipActivo: { backgroundColor: t.botonFondo, borderColor: t.botonFondo },
    textoChip: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.texto },
    textoChipActivo: { color: t.botonTexto },
    atajo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'flex-start',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: radios.boton,
      borderWidth: 1,
      borderColor: t.borde,
      backgroundColor: t.superficie,
      marginBottom: 18,
    },
    textoAtajo: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.acento },
    verMas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, marginBottom: 8 },
    textoVerMas: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.textoSecundario },
    campoLargo: { minHeight: 84, textAlignVertical: 'top' },
    campoTexto: { minHeight: 110, textAlignVertical: 'top' },
    tarjetaFirma: { borderRadius: radios.tarjeta, borderWidth: 1, borderColor: t.borde, backgroundColor: t.superficie, padding: 16, gap: 12, marginBottom: 18 },
    // La firma se ve sobre "papel" blanco en ambos temas, como saldrá en el informe
    papel: { backgroundColor: '#FFFFFF', borderRadius: radios.campo, height: 96, alignItems: 'center', justifyContent: 'center', padding: 8 },
    imagenFirma: { width: '100%', height: '100%' },
    filaFirma: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    subirFirma: {
      alignItems: 'center',
      gap: 6,
      padding: 22,
      borderRadius: radios.tarjeta,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: t.borde,
      backgroundColor: t.superficie,
      marginBottom: 18,
    },
    filaAdjunto: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radios.campo,
      borderWidth: 1,
      borderColor: t.borde,
      backgroundColor: t.superficie,
      marginBottom: 8,
    },
    pie: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: t.borde, backgroundColor: t.fondo },
  });
