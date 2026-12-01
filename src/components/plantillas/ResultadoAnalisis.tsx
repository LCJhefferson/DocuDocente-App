import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { marcaSeccion } from '../../data/catalogoPlantillas';
import { DefinicionPlantilla, TipoSeccion } from '../../models/Plantilla';
import { AnalisisDocx } from '../../utils/analizarDocx';
import { fuenteLogo } from '../../utils/logos';

import { fuentes, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../../src/hooks/useTema';

const NOMBRE_TIPO: Record<TipoSeccion, string> = {
  apertura: 'Apertura',
  datos_generales: 'Datos generales',
  cursos: 'Tabla de cursos',
  criterios: 'Criterios',
  resultados_unidad: 'Resultados por unidad',
  actividades_por_curso: 'Actividades por curso',
  evidencias: 'Evidencias',
  analisis: 'Análisis',
  resumen: 'Resumen',
  recomendacion: 'Recomendación',
  otras_actividades: 'Otras actividades',
  documentacion: 'Documentación',
  cierre: 'Cierre y firma',
  texto: 'Texto libre',
};

type Props = {
  visible: boolean;
  nombreInicial: string;
  analisis: AnalisisDocx | null;
  onCancelar: () => void;
  onGuardar: (nombre: string, definicion: DefinicionPlantilla) => void;
};

const lineas = (texto: string) => texto.split('\n').map((l) => l.trim()).filter(Boolean);

/** "Resultado del análisis": el docente revisa y corrige lo detectado antes de guardar */
export const ResultadoAnalisis = ({ visible, nombreInicial, analisis, onCancelar, onGuardar }: Props) => {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const [nombre, setNombre] = useState(nombreInicial);
  const [def, setDef] = useState<DefinicionPlantilla | null>(analisis?.definicion ?? null);

  useEffect(() => {
    setNombre(nombreInicial);
    setDef(analisis ? (JSON.parse(JSON.stringify(analisis.definicion)) as DefinicionPlantilla) : null);
  }, [analisis, nombreInicial]);

  if (!analisis || !def) return null;

  const cambiarCabecera = (cambios: Partial<DefinicionPlantilla['cabecera']>) => setDef({ ...def, cabecera: { ...def.cabecera, ...cambios } });
  const cambiarCampo = (i: number, valor: string) => setDef({ ...def, campos: def.campos.map((c, j) => (j === i ? { ...c, valor } : c)) });
  const quitarSeccion = (i: number) => setDef({ ...def, secciones: def.secciones.filter((_, j) => j !== i) });
  const { hallazgos } = analisis;
  let numero = 0;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancelar}>
      <ScrollView style={styles.fondo} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
        <Text style={styles.titulo}>Resultado del análisis</Text>
        <Text style={styles.ayuda}>Revisa lo que encontramos en tu Word y corrige lo que haga falta.</Text>

        <Text style={styles.seccion}>Nombre de la plantilla</Text>
        <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />

        <Text style={styles.seccion}>Formato</Text>
        <View style={styles.tarjeta}>
          <Text style={styles.norma}>{hallazgos.norma}</Text>
          <Text style={styles.ayuda}>{hallazgos.motivoNorma}</Text>
        </View>

        <Text style={styles.seccion}>Cabecera</Text>
        <View style={styles.tarjeta}>
          <View style={styles.fila}>
            {def.cabecera.logoIzquierdo ? <Image source={fuenteLogo(def.cabecera.logoIzquierdo)} style={styles.logo} resizeMode="contain" /> : <Text style={styles.ayuda}>Sin logo izquierdo</Text>}
            {def.cabecera.logoDerecho ? <Image source={fuenteLogo(def.cabecera.logoDerecho)} style={styles.logo} resizeMode="contain" /> : null}
          </View>
          <Text style={styles.etiqueta}>Texto izquierdo</Text>
          <TextInput style={styles.input} multiline value={def.cabecera.textoIzquierdo.join('\n')} onChangeText={(v) => cambiarCabecera({ textoIzquierdo: lineas(v) })} />
          <Text style={styles.etiqueta}>Texto derecho</Text>
          <TextInput style={styles.input} multiline value={def.cabecera.textoDerecho.join('\n')} onChangeText={(v) => cambiarCabecera({ textoDerecho: lineas(v) })} />
          <Text style={styles.etiqueta}>Lema del año</Text>
          <TextInput style={styles.input} multiline value={def.cabecera.lema ?? ''} onChangeText={(v) => cambiarCabecera({ lema: v.trim() || null })} />
        </View>

        {def.pie.lineas.length > 0 && (
          <>
            <Text style={styles.seccion}>Pie de página</Text>
            <View style={styles.tarjeta}>
              {def.pie.lineas.map((l) => (
                <Text key={l} style={styles.textoChico}>{l}</Text>
              ))}
            </View>
          </>
        )}

        {def.campos.length > 0 && (
          <>
            <Text style={styles.seccion}>Datos del oficio (se autocompletarán con estos valores)</Text>
            {def.campos.map((c, i) => (
              <View key={c.clave} style={styles.campo}>
                <Text style={styles.etiqueta}>{c.etiqueta}</Text>
                <TextInput style={styles.input} multiline value={c.valor} onChangeText={(v) => cambiarCampo(i, v)} />
              </View>
            ))}
          </>
        )}

        <Text style={styles.seccion}>Estructura ({def.secciones.length} partes)</Text>
        {def.secciones.map((s, i) => {
          const marca = s.titulo ? marcaSeccion(def.numeracion, numero++) : '';
          return (
            <View key={`${s.tipo}-${i}`} style={styles.filaSeccion}>
              <View style={{ flex: 1 }}>
                <Text style={styles.textoSeccion}>{s.titulo ? `${marca} ${s.titulo}` : NOMBRE_TIPO[s.tipo]}</Text>
                <Text style={styles.tipo}>{NOMBRE_TIPO[s.tipo]}</Text>
              </View>
              <TouchableOpacity onPress={() => quitarSeccion(i)} accessibilityLabel="Quitar sección" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle-outline" size={22} color={tema.textoSecundario} />
              </TouchableOpacity>
            </View>
          );
        })}

        {hallazgos.marcadores.length > 0 && (
          <>
            <Text style={styles.seccion}>Marcadores encontrados</Text>
            <Text style={styles.textoChico}>{hallazgos.marcadores.join('   ')}</Text>
          </>
        )}

        {hallazgos.avisos.map((a) => (
          <View key={a} style={styles.aviso}>
            <Ionicons name="information-circle-outline" size={16} color={tema.texto} />
            <Text style={styles.textoAviso}>{a}</Text>
          </View>
        ))}

        <TouchableOpacity style={styles.boton} onPress={() => onGuardar(nombre.trim() || nombreInicial, def)}>
          <Text style={styles.textoBoton}>Guardar como plantilla</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botonSecundario} onPress={onCancelar}>
          <Text style={styles.textoSecundario}>Cancelar</Text>
        </TouchableOpacity>
      </ScrollView>
    </Modal>
  );
};

const crear_styles = (t: Tema) => StyleSheet.create({
  fondo: { flex: 1, backgroundColor: t.fondo },
  contenido: { padding: 16, paddingTop: 40, paddingBottom: 48 },
  titulo: { fontFamily: fuentes.titulo, letterSpacing: -0.4, transform: [{ skewX: '-10deg' }], fontSize: 20, color: t.texto },
  ayuda: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, marginTop: 4 },
  seccion: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.texto, marginTop: 20, marginBottom: 8 },
  tarjeta: { backgroundColor: t.superficie, borderRadius: 12, padding: 14, gap: 6 },
  norma: { fontFamily: fuentes.textoFuerte, fontSize: 16, color: t.acento },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 120, height: 48 },
  etiqueta: { fontFamily: fuentes.textoFuerte, fontSize: 12, color: t.textoSecundario, marginTop: 6 },
  input: { borderWidth: 1, borderColor: t.borde, borderRadius: 8, padding: 10, fontFamily: fuentes.texto, fontSize: 13, backgroundColor: t.superficie },
  campo: { marginBottom: 10 },
  textoChico: { fontFamily: fuentes.texto, fontSize: 12, color: t.texto },
  filaSeccion: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.superficie, borderRadius: 10, padding: 12, marginBottom: 6, gap: 8 },
  textoSeccion: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.texto },
  tipo: { fontFamily: fuentes.texto, fontSize: 11, color: t.textoSecundario, marginTop: 2 },
  aviso: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: t.fondo, borderRadius: 8, padding: 8, marginTop: 8 },
  textoAviso: { flex: 1, fontFamily: fuentes.texto, fontSize: 12, color: t.texto },
  boton: { backgroundColor: t.botonFondo, paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 24 },
  textoBoton: { color: t.botonTexto, fontFamily: fuentes.textoFuerte, fontSize: 15 },
  botonSecundario: { paddingVertical: 14, alignItems: 'center' },
  textoSecundario: { color: t.texto, fontFamily: fuentes.textoFuerte, fontSize: 14 },
});
