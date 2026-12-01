import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { alerta } from '../../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResultadoAnalisis } from '../../src/components/plantillas/ResultadoAnalisis';
import { TipoCatalogo, definicionDelCatalogo, titulosNumerados } from '../../src/data/catalogoPlantillas';
import { DefinicionPlantilla, NormaFormato, Plantilla } from '../../src/models/Plantilla';
import { importarWordService } from '../../src/services/importarWordService';
import { plantillaService } from '../../src/services/plantillaService';
import { AnalisisDocx } from '../../src/utils/analizarDocx';
import { esLogoIncluido, fuenteLogo, guardarLogoPermanente } from '../../src/utils/logos';
import { definicionDesdeEncabezado } from '../../src/utils/plantillaBase';

import { fuentes, radios, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

// Una sola plantilla oficial (logos UNTRM + FISME); solo cambia el tipo de informe
const TIPOS_OFICIAL: { tipo: TipoCatalogo; nombre: string }[] = [
  { tipo: 'unidad', nombre: 'De unidad' },
  { tipo: 'fin_ciclo', nombre: 'Final' },
];

export default function PlantillasScreen() {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const [plantillas, setPlantillas] = useState<Plantilla[]>([]);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [plantillaPreview, setPlantillaPreview] = useState<Plantilla | null>(null);

  // Estados del Formulario
  const [nombreInstitucion, setNombreInstitucion] = useState('');
  const [nombreFacultad, setNombreFacultad] = useState('');
  const [tituloAnoEncabezado, setTituloAnoEncabezado] = useState('');
  const [logoUri, setLogoUri] = useState('');
  const [formatoSeleccionado, setFormatoSeleccionado] = useState<NormaFormato>('Oficio');

  const formatosDisponibles: NormaFormato[] = ['Oficio', 'APA 7'];

  // Subir una plantilla en Word
  const [analisisWord, setAnalisisWord] = useState<AnalisisDocx | null>(null);
  const [nombreWord, setNombreWord] = useState('');
  const [importando, setImportando] = useState(false);

  const [tipoOficial, setTipoOficial] = useState<TipoCatalogo>('unidad');
  const usaPropia = plantillas.some((p) => p.esPredeterminada);

  const cargarPlantillas = useCallback(async () => {
    try {
      setPlantillas(await plantillaService.listar());
    } catch (error) {
      console.error('[Plantillas] Error al cargar:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarPlantillas();
    }, [cargarPlantillas])
  );

  const seleccionarLogo = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setLogoUri(result.assets[0].uri);
    }
  };

  const guardarNuevaPlantilla = async () => {
    if (!nombreInstitucion || !nombreFacultad || !tituloAnoEncabezado) {
      alerta('Error', 'Completa los campos de texto obligatorios.');
      return;
    }

    try {
      await plantillaService.guardar({
        nombre: nombreFacultad.trim(),
        tipo: 'personalizada',
        definicion: definicionDesdeEncabezado({
          institucion: nombreInstitucion,
          facultad: nombreFacultad,
          lema: tituloAnoEncabezado,
          logo: logoUri ? guardarLogoPermanente(logoUri) : null,
          norma: formatoSeleccionado,
        }),
        esPredeterminada: true,
      });
      await cargarPlantillas();

      setNombreInstitucion(''); setNombreFacultad(''); setTituloAnoEncabezado(''); setLogoUri(''); setFormatoSeleccionado('Oficio');
      setMostrarFormulario(false);
      alerta('Éxito', 'Plantilla guardada y asignada como predeterminada.');
    } catch (error) {
      console.error('[Plantillas] Error al guardar:', error);
      alerta('Error', 'No se pudo guardar la plantilla.');
    }
  };

  const hacerPredeterminada = async (id: string) => {
    await plantillaService.marcarPredeterminada(id);
    await cargarPlantillas();
  };

  const eliminarPlantilla = (item: Plantilla) => {
    alerta('Eliminar plantilla', `¿Eliminar "${item.nombre}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await plantillaService.eliminar(item.id);
          await cargarPlantillas();
        },
      },
    ]);
  };

  const plantillaOficial = (tipo: TipoCatalogo): Plantilla => ({
    id: `catalogo-${tipo}`,
    nombre: 'Plantilla oficial UNTRM · FISME',
    tipo,
    definicion: definicionDelCatalogo(tipo, 'B'),
    esPredeterminada: false,
    creadoEn: '',
  });

  // Ninguna propia queda como predeterminada: Nuevo informe vuelve a usar la oficial
  const volverAOficial = async () => {
    await plantillaService.marcarPredeterminada('oficial');
    await cargarPlantillas();
  };

  const subirWord = async () => {
    setImportando(true);
    try {
      const resultado = await importarWordService.elegirYAnalizar();
      if (resultado) {
        setNombreWord(resultado.nombre);
        setAnalisisWord(resultado.analisis);
      }
    } catch (error: any) {
      console.error('[Plantillas] Error al analizar Word:', error);
      alerta('No se pudo analizar', error?.message || 'Revisa que el archivo sea un Word (.docx).');
    } finally {
      setImportando(false);
    }
  };

  const guardarImportada = async (nombre: string, definicion: DefinicionPlantilla) => {
    try {
      await plantillaService.guardar({ nombre, tipo: 'importada', definicion, esPredeterminada: true });
      setAnalisisWord(null);
      await cargarPlantillas();
      alerta('Plantilla guardada', `"${nombre}" quedó como tu plantilla predeterminada.`);
    } catch (error) {
      console.error('[Plantillas] Error al guardar importada:', error);
      alerta('Error', 'No se pudo guardar la plantilla.');
    }
  };

  const abrirPrevisualizacion = (item: Plantilla) => {
    setPlantillaPreview(item);
    setModalVisible(true);
  };

  const renderItem = ({ item }: { item: Plantilla }) => (
    <View style={[styles.cardList, item.esPredeterminada && { borderColor: tema.acento }]}>
      <View style={styles.cardInfo}>
        <Text style={[styles.cardTitle, { color: tema.texto }]}>{item.nombre}</Text>
        <Text style={[styles.cardSubtitle, { color: tema.texto }]}>
          {item.definicion.cabecera.textoIzquierdo.join(' ')}
        </Text>
        <Text style={[styles.cardFormatText, { color: tema.textoSecundario }]}>
          Formato: {item.definicion.formato.norma}
        </Text>
        {item.esPredeterminada && (
          <View style={[styles.badge, { backgroundColor: tema.fondo }]}>
            <Text style={[styles.badgeText, { color: tema.acento }]}>Predeterminada</Text>
          </View>
        )}
      </View>
      
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity 
          style={[styles.btnVer, { backgroundColor: tema.fondo }]} 
          onPress={() => abrirPrevisualizacion(item)}
        >
          <Text style={[styles.btnVerText, { color: tema.texto }]}>Ver</Text>
        </TouchableOpacity>
        
        {!item.esPredeterminada && (
          <TouchableOpacity 
            style={[styles.btnActionList, { backgroundColor: tema.botonFondo }]} 
            onPress={() => hacerPredeterminada(item.id)}
          >
            <Text style={styles.btnActionListText}>Usar</Text>
          </TouchableOpacity>
        )}

        {!item.esPredeterminada && (
          <TouchableOpacity 
            style={[styles.btnVer, { backgroundColor: tema.fondo }]} 
            onPress={() => eliminarPlantilla(item)} 
            accessibilityLabel="Eliminar plantilla"
          >
            <Ionicons name="trash-outline" size={16} color={tema.peligro} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tema.fondo }]} edges={['top', 'left', 'right']}>
      <View style={[styles.header, { backgroundColor: tema.fondo }]}>
        <Text style={[styles.title, { color: tema.texto }]}>Plantillas</Text>
        <Text style={[styles.subtitle, { color: tema.textoSecundario }]}>
          Tus informes salen con este encabezado. No tienes que configurar nada.
        </Text>
      </View>

      {!mostrarFormulario ? (
        <View style={styles.listContainer}>
          <FlatList
            data={plantillas}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListHeaderComponent={
              <View>
                {/* PLANTILLA OFICIAL: una sola, ya con los dos logos */}
                <View style={styles.oficial}>
                  <View style={styles.papelLogos}>
                    <Image source={fuenteLogo('untrm')} style={styles.logoUntrm} resizeMode="contain" />
                    <Image source={fuenteLogo('fisme')} style={styles.logoFisme} resizeMode="contain" />
                  </View>
                  <Text style={styles.oficialTitulo}>Plantilla oficial UNTRM · FISME</Text>
                  <Text style={styles.oficialEstado}>
                    {usaPropia ? 'Ahora usas una plantilla tuya' : '✓ Lista para usar en tus informes'}
                  </Text>

                  <View style={styles.segmento}>
                    {TIPOS_OFICIAL.map((t) => (
                      <TouchableOpacity
                        key={t.tipo}
                        style={[styles.segmentoOpcion, tipoOficial === t.tipo && styles.segmentoActivo]}
                        onPress={() => setTipoOficial(t.tipo)}
                      >
                        <Text style={[styles.segmentoTexto, tipoOficial === t.tipo && styles.segmentoTextoActivo]}>
                          Informe {t.nombre.toLowerCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={styles.filaBotones}>
                    <TouchableOpacity style={styles.botonPildora} onPress={() => abrirPrevisualizacion(plantillaOficial(tipoOficial))}>
                      <Ionicons name="eye-outline" size={16} color={tema.texto} />
                      <Text style={styles.textoPildora}>Ver ejemplo</Text>
                    </TouchableOpacity>
                    {usaPropia && (
                      <TouchableOpacity style={[styles.botonPildora, styles.botonPildoraNegra]} onPress={volverAOficial}>
                        <Text style={[styles.textoPildora, { color: tema.botonTexto }]}>Usar esta</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* OTRO FORMATO: secundario, para quien no es de la FISME */}
                <Text style={[styles.seccionTitulo, { color: tema.textoSecundario }]}>¿Tu facultad usa otro formato?</Text>
                <View style={styles.filaBotones}>
                  <TouchableOpacity style={styles.botonPildora} onPress={() => setMostrarFormulario(true)}>
                    <Ionicons name="add" size={16} color={tema.texto} />
                    <Text style={styles.textoPildora}>Crear la mía</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.botonPildora, importando && { opacity: 0.5 }]} onPress={subirWord} disabled={importando}>
                    <Ionicons name="document-text-outline" size={16} color={tema.texto} />
                    <Text style={styles.textoPildora}>{importando ? 'Analizando…' : 'Subir un Word'}</Text>
                  </TouchableOpacity>
                </View>
                {plantillas.length > 0 && (
                  <Text style={[styles.seccionTitulo, { color: tema.textoSecundario, marginTop: 22 }]}>Mis plantillas</Text>
                )}
              </View>
            }
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          />
        </View>
      ) : (
        <ScrollView style={[styles.container, { backgroundColor: tema.fondo }]} contentContainerStyle={styles.content}>
          <TouchableOpacity style={styles.btnBack} onPress={() => setMostrarFormulario(false)}>
            <Text style={[styles.btnBackText, { color: tema.texto }]}>← Cancelar y volver</Text>
          </TouchableOpacity>

          <View style={[styles.formCard, { backgroundColor: tema.superficie }]}>
            
            {/* SELECTOR DE FORMATO */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: tema.texto }]}>Formato del Documento:</Text>
              <View style={styles.formatRow}>
                {formatosDisponibles.map((fmt) => (
                  <TouchableOpacity 
                    key={fmt} 
                    style={[
                      styles.formatBtn, 
                      { backgroundColor: tema.fondo, borderColor: tema.borde },
                      formatoSeleccionado === fmt && [styles.formatBtnActive, { backgroundColor: tema.fondo, borderColor: tema.borde }]
                    ]} 
                    onPress={() => setFormatoSeleccionado(fmt)}
                  >
                    <Text style={[
                      styles.formatBtnText, 
                      { color: tema.textoSecundario },
                      formatoSeleccionado === fmt && [styles.formatBtnTextActive, { color: tema.acento }]
                    ]}>
                      {fmt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: tema.texto }]}>Nombre de la Institución:</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: tema.fondo, borderColor: tema.borde, color: tema.texto }]} 
                value={nombreInstitucion} 
                onChangeText={setNombreInstitucion} 
                placeholderTextColor={tema.textoSecundario}
                multiline 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: tema.texto }]}>Nombre de la Facultad:</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: tema.fondo, borderColor: tema.borde, color: tema.texto }]} 
                value={nombreFacultad} 
                onChangeText={setNombreFacultad} 
                placeholderTextColor={tema.textoSecundario}
                multiline 
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: tema.texto }]}>Título o Año del Encabezado:</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: tema.fondo, borderColor: tema.borde, color: tema.texto }]} 
                value={tituloAnoEncabezado} 
                onChangeText={setTituloAnoEncabezado} 
                placeholderTextColor={tema.textoSecundario}
                multiline 
              />
            </View>

            {/* CAJA DE SUBIDA DE LOGO */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: tema.texto }]}>Logo de la Institución:</Text>
              <TouchableOpacity 
                style={[styles.uploadBox, { backgroundColor: tema.fondo, borderColor: tema.borde }]} 
                onPress={seleccionarLogo}
              >
                {logoUri ? (
                  <Image source={{ uri: logoUri }} style={styles.uploadedLogo} resizeMode="contain" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload-outline" size={32} color={tema.textoSecundario} />
                    <Text style={[styles.uploadText, { color: tema.textoSecundario }]}>Subir Logo</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

          </View>
          <TouchableOpacity 
            style={[styles.btnGuardar, { backgroundColor: tema.botonFondo }]} 
            onPress={guardarNuevaPlantilla}
          >
            <Text style={styles.btnPrimaryText}>Guardar Plantilla Predeterminada</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <ResultadoAnalisis
        visible={!!analisisWord}
        nombreInicial={nombreWord}
        analisis={analisisWord}
        onCancelar={() => setAnalisisWord(null)}
        onGuardar={guardarImportada}
      />

      {/* --- MODAL DE PREVISUALIZACIÓN --- */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: tema.fondo }]}>
            <TouchableOpacity style={styles.btnCerrarModal} onPress={() => setModalVisible(false)}>
              <Text style={styles.btnCerrarModalText}>Cerrar Previsualización</Text>
            </TouchableOpacity>

            {plantillaPreview && (
              <ScrollView style={styles.paperScroll} contentContainerStyle={styles.paperContainer}>
                
                {/* ENCABEZADO SIMULADO */}
                <View style={styles.headerOficialContainer}>
                  <View style={styles.headerTopRow}>
                    {plantillaPreview.definicion.cabecera.logoIzquierdo ? (
                      <Image
                        source={fuenteLogo(plantillaPreview.definicion.cabecera.logoIzquierdo)}
                        style={plantillaPreview.definicion.cabecera.logoIzquierdo === 'untrm' ? styles.logoHorizontal : styles.logoOficial}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.logoPlaceholder}><Text style={{fontSize:8, color:tema.textoSecundario}}>LOGO</Text></View>
                    )}
                    {!esLogoIncluido(plantillaPreview.definicion.cabecera.logoIzquierdo ?? '') && (
                      <>
                        <View style={styles.separatorVertical}></View>
                        <View style={styles.universidadCol}>
                          <Text style={styles.univTextBold}>{plantillaPreview.definicion.cabecera.textoIzquierdo.join('\n').toUpperCase()}</Text>
                        </View>
                      </>
                    )}
                    <View style={styles.facultadCol}>
                      <Text style={styles.facultadText}>{plantillaPreview.definicion.cabecera.textoDerecho.join('\n')}</Text>
                    </View>
                    {plantillaPreview.definicion.cabecera.logoDerecho && (
                      <Image source={fuenteLogo(plantillaPreview.definicion.cabecera.logoDerecho)} style={styles.logoOficial} resizeMode="contain" />
                    )}
                  </View>
                  {plantillaPreview.definicion.cabecera.lema && (
                    <Text style={styles.anioText}>"{plantillaPreview.definicion.cabecera.lema}"</Text>
                  )}
                  <View style={styles.lineaDelgada} />
                </View>

                {/* CUERPO SIMULADO */}
                <View style={styles.bodyApa}>
                   {titulosNumerados(plantillaPreview.definicion).map((titulo) => (
                     <Text key={titulo} style={styles.seccionPreview}>{titulo}</Text>
                   ))}
                   <Text style={styles.apaPlaceholderText}>Formato: {plantillaPreview.definicion.formato.norma}</Text>
                </View>

                {/* PIE DE PÁGINA OFICIAL */}
                <View style={styles.footerOficialContainer}>
                  <View style={styles.lineaGruesaFooter} />
                  <View style={styles.lineaDelgadaFooter} />
                  {plantillaPreview.definicion.pie.lineas.map((linea, i) => (
                    <Text key={i} style={i === 0 ? styles.footerInfoText : styles.footerInfoTextBold}>{linea}</Text>
                  ))}
                </View>

              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const crear_styles = (t: Tema) => StyleSheet.create({
  safeArea: { flex: 1 },
  header: { padding: 16, zIndex: 10 },
  title: { fontFamily: fuentes.titulo, letterSpacing: -0.4, transform: [{ skewX: '-10deg' }], fontSize: 28, },
  subtitle: { fontFamily: fuentes.texto, fontSize: 13, marginTop: 4 },
  listContainer: { flex: 1, paddingHorizontal: 16 },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  
  seccionTitulo: { fontFamily: fuentes.textoFuerte, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 8, marginBottom: 8 },
  cardCatalogo: { padding: 16, borderRadius: 12, marginBottom: 12, elevation: 1, gap: 6 },
  seccionPreview: { fontFamily: 'serif', fontSize: 10, fontWeight: 'bold', color: t.texto, alignSelf: 'flex-start', marginBottom: 6 },
  cardList: { padding: 16, borderRadius: radios.tarjeta, marginBottom: 12, borderWidth: 1.5, borderColor: t.borde, backgroundColor: t.superficie, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  oficial: { backgroundColor: t.superficie, borderRadius: radios.tarjeta, borderWidth: 1, borderColor: t.borde, padding: 16, gap: 12, marginBottom: 24 },
  // Los logos se ven sobre "papel" blanco en ambos temas, como en el informe
  papelLogos: { backgroundColor: '#FFFFFF', borderRadius: radios.campo, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 80 },
  logoUntrm: { width: 150, height: 48 },
  logoFisme: { width: 52, height: 52 },
  oficialTitulo: { fontFamily: fuentes.textoFuerte, fontSize: 17, color: t.texto },
  oficialEstado: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, marginTop: -6 },
  segmento: { flexDirection: 'row', backgroundColor: t.fondo, borderRadius: radios.boton, padding: 4 },
  segmentoOpcion: { flex: 1, paddingVertical: 10, borderRadius: radios.boton, alignItems: 'center' },
  segmentoActivo: { backgroundColor: t.botonFondo },
  segmentoTexto: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.textoSecundario },
  segmentoTextoActivo: { color: t.botonTexto },
  filaBotones: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  botonPildora: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 16, borderRadius: radios.boton, borderWidth: 1, borderColor: t.borde, backgroundColor: t.superficie },
  botonPildoraNegra: { backgroundColor: t.botonFondo, borderColor: t.botonFondo },
  textoPildora: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.texto },
  cardInfo: { flex: 1, paddingRight: 10 },
  cardTitle: { fontFamily: fuentes.textoFuerte, fontSize: 13, marginBottom: 2 },
  cardSubtitle: { fontFamily: fuentes.texto, fontSize: 12, marginBottom: 2 },
  cardFormatText: { fontFamily: fuentes.texto, fontSize: 11, fontStyle: 'italic', marginBottom: 6 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: fuentes.textoFuerte, fontSize: 10, },
  
  actionButtonsRow: { flexDirection: 'row', gap: 6 },
  btnVer: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  btnVerText: { fontFamily: fuentes.textoFuerte, fontSize: 12, },
  btnActionList: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  btnActionListText: { fontFamily: fuentes.textoFuerte, fontSize: 12, color: t.botonTexto },
  
  formCard: { padding: 16, borderRadius: 12, elevation: 2, marginBottom: 20 },
  inputGroup: { marginBottom: 18 },
  label: { fontFamily: fuentes.textoFuerte, fontSize: 13, marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontFamily: fuentes.texto, fontSize: 13 },
  
  formatRow: { flexDirection: 'row', gap: 8 },
  formatBtn: { flex: 1, paddingVertical: 10, borderWidth: 1, borderRadius: 8, alignItems: 'center' },
  formatBtnActive: { borderWidth: 1.5 },
  formatBtnText: { fontFamily: fuentes.texto, fontSize: 12, },
  formatBtnTextActive: { fontWeight: 'bold' },

  uploadBox: { height: 120, borderWidth: 2, borderStyle: 'dashed', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  uploadText: { marginTop: 8, fontFamily: fuentes.texto, fontSize: 13, },
  uploadedLogo: { width: 100, height: 100, borderRadius: 8 },
  
  btnPrimary: { paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  btnPrimaryText: { color: t.botonTexto, fontFamily: fuentes.textoFuerte, fontSize: 15 },
  btnWord: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, paddingVertical: 12, borderRadius: 8, marginTop: 10 },
  btnWordText: { fontFamily: fuentes.textoFuerte, fontSize: 14 },
  btnGuardar: { paddingVertical: 16, borderRadius: 8, alignItems: 'center', elevation: 3 },
  btnBack: { alignSelf: 'flex-start', marginBottom: 15, padding: 5 },
  btnBackText: { fontFamily: fuentes.textoFuerte, fontSize: 14 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxWidth: 500, borderRadius: 12, overflow: 'hidden', maxHeight: '85%' },
  btnCerrarModal: { backgroundColor: t.botonFondo, padding: 15, alignItems: 'center' },
  btnCerrarModalText: { color: t.botonTexto, fontWeight: 'bold' },
  
  paperScroll: { backgroundColor: t.superficie },
  paperContainer: { padding: 24, minHeight: 450, justifyContent: 'space-between' },
  
  headerOficialContainer: { width: '100%' },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  logoOficial: { width: 45, height: 45, marginRight: 10 },
  logoHorizontal: { width: 130, height: 38, marginRight: 10 },
  logoPlaceholder: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: t.fondo, marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  separatorVertical: { width: 1, height: 45, backgroundColor: t.fondo, marginRight: 10 },
  universidadCol: { flex: 1 },
  univTextBold: { fontSize: 8, fontWeight: 'bold', color: t.texto, fontFamily: 'serif' },
  facultadCol: { alignItems: 'flex-end', flex: 1.2 },
  facultadText: { fontSize: 8, fontWeight: 'bold', color: t.texto, fontFamily: 'serif', textAlign: 'right' },
  anioText: { fontSize: 9, fontStyle: 'italic', fontWeight: 'bold', textAlign: 'center', marginBottom: 10, fontFamily: 'serif' },
  lineaDelgada: { height: 1, backgroundColor: t.botonFondo, width: '100%' },
  
  bodyApa: { flex: 1, justifyContent: 'flex-start', alignItems: 'flex-start', marginVertical: 24 },
  apaPlaceholderText: { fontFamily: 'serif', color: t.textoSecundario, fontSize: 12, textAlign: 'center' },

  footerOficialContainer: { width: '100%', alignItems: 'center', marginTop: 'auto' },
  lineaGruesaFooter: { height: 3, backgroundColor: t.botonFondo, width: '100%', marginBottom: 2 },
  lineaDelgadaFooter: { height: 1, backgroundColor: t.botonFondo, width: '100%', marginBottom: 8 },
  footerInfoText: { fontSize: 9, color: t.texto, fontFamily: 'serif' },
  footerInfoTextBold: { fontSize: 9, fontWeight: 'bold', color: t.texto, fontFamily: 'serif' },
});