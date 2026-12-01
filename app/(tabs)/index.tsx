import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { alerta } from '../../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CursoCard } from '../../src/components/cursos/CursoCard';
import { MenuDocente } from '../../src/components/MenuDocente';
import { ModalCrearCurso } from '../../src/components/modals/ModalCrearCurso';
import { ModalOpcionesCurso } from '../../src/components/modals/ModalOpcionesCurso';
import { useAuth } from '../../src/context/AuthContext';
import { fuentes, inclinacionTitulo, radios, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';
import { Curso } from '../../src/models/Curso';
import { CursoService } from '../../src/services/cursoService';

export default function CursosScreen() {
  const router = useRouter();
  const { perfilDocente } = useAuth();
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);

  const [cursosList, setCursosList] = useState<Curso[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  const [modalCrearVisible, setModalCrearVisible] = useState(false);
  const [modalOpcionesVisible, setModalOpcionesVisible] = useState(false);
  const [modoInicialEdicion, setModoInicialEdicion] = useState(false);
  const [modalMenuVisible, setModalMenuVisible] = useState(false);
  const [cursoSeleccionado, setCursoSeleccionado] = useState<Curso | null>(null);

  const cargarCursos = useCallback(async () => {
    try {
      setCargando(true);
      const docenteId = perfilDocente?.id || 'perfil_default';
      const data = await CursoService.obtenerCursosPorDocente(docenteId, busqueda);
      setCursosList(data);
    } catch (error) {
      console.error('Error al cargar cursos:', error);
    } finally {
      setCargando(false);
    }
  }, [busqueda, perfilDocente]);

  useEffect(() => {
    cargarCursos();
  }, [cargarCursos]);

  useFocusEffect(
    useCallback(() => {
      cargarCursos();
    }, [cargarCursos])
  );

  const manejarCrearCurso = async (datos: {
    nombre: string;
    codigo: string;
    ciclo: string;
    semestre: string;
  }) => {
    const docenteId = perfilDocente?.id || 'perfil_default';
    try {
      await CursoService.crearCurso({
        perfilDocenteId: docenteId,
        ...datos,
      });
      cargarCursos();
    } catch (error) {
      alerta('Error', 'No se pudo crear el curso en la base de datos.');
    }
  };

  const manejarActualizarCurso = async (
    cursoId: string,
    datos: { nombre: string; codigo: string; ciclo: string; semestre: string }
  ) => {
    await CursoService.actualizarCurso(cursoId, datos);
    if (cursoSeleccionado) {
      setCursoSeleccionado({ ...cursoSeleccionado, ...datos });
    }
    cargarCursos();
  };

  const manejarEliminarCurso = async (curso: Curso) => {
    try {
      await CursoService.eliminarCurso(curso.id, perfilDocente?.id);
      setModalOpcionesVisible(false);
      setCursoSeleccionado(null);
      cargarCursos();
    } catch (error: any) {
      alerta('Error', error.message || 'No se pudo eliminar el curso.');
    }
  };

  const confirmarEliminarDirecto = (curso: Curso) => {
    alerta(
      '¿Eliminar curso?',
      `Esta acción eliminará el curso "${curso.nombre}" permanentemente y no se podrá deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, eliminar',
          style: 'destructive',
          onPress: () => manejarEliminarCurso(curso),
        },
      ]
    );
  };

  const abrirEditarCurso = (curso: Curso) => {
    setCursoSeleccionado(curso);
    setModoInicialEdicion(true);
    setModalOpcionesVisible(true);
  };

  const irAEvidenciasCurso = (curso: Curso) => {
    router.push({
      pathname: '/curso/[id]',
      params: { id: curso.id, nombre: curso.nombre },
    });
  };

  const manejarIrAGenerarReporte = (cursoId: string) => {
    setModalOpcionesVisible(false);
    setModoInicialEdicion(false);
    setCursoSeleccionado(null);
    router.push({
      pathname: '/(tabs)/two',
      params: { cursoId },
    });
  };

  return (
    <SafeAreaView style={estilos.contenedorPadre} edges={['top', 'left', 'right']}>
      <View style={estilos.encabezado}>
        <TouchableOpacity style={estilos.botonIconoHeader} onPress={() => setModalMenuVisible(true)}>
          <Ionicons name="menu" size={26} color={tema.texto} />
        </TouchableOpacity>
      </View>

      <Text style={estilos.titulo}>Mis cursos</Text>
      <Text style={estilos.subtitulo}>
        {cursosList.length} {cursosList.length === 1 ? 'curso registrado' : 'cursos registrados'}
      </Text>

      <View style={estilos.contenedorBuscador}>
        <Ionicons name="search-outline" size={19} color={tema.textoSecundario} style={estilos.iconoBuscador} />
        <TextInput
          style={estilos.entradaBuscador}
          placeholder="Buscar curso"
          placeholderTextColor={tema.textoSecundario}
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>

      {cargando ? (
        <ActivityIndicator size="large" color={tema.acento} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={cursosList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={estilos.listaContenedor}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={estilos.vacioContenedor}>
              <Ionicons name="school-outline" size={34} color={tema.textoSecundario} />
              <Text style={estilos.textoVacio}>No tienes cursos registrados aún.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <CursoCard
              curso={item}
              onPress={() => irAEvidenciasCurso(item)}
              onEditar={abrirEditarCurso}
              onGenerarReporte={(curso) => manejarIrAGenerarReporte(curso.id)}
              onEliminar={confirmarEliminarDirecto}
            />
          )}
        />
      )}

      <TouchableOpacity style={estilos.botonNuevoCurso} onPress={() => setModalCrearVisible(true)} activeOpacity={0.85}>
        <Ionicons name="add" size={22} color={tema.botonTexto} />
        <Text style={estilos.textoBotonNuevo}>Nuevo curso</Text>
      </TouchableOpacity>

      <MenuDocente
        visible={modalMenuVisible}
        onClose={() => setModalMenuVisible(false)}
        onSincronizacionCompletada={cargarCursos}
      />

      <ModalCrearCurso
        visible={modalCrearVisible}
        onClose={() => setModalCrearVisible(false)}
        onSubmit={manejarCrearCurso}
      />

      <ModalOpcionesCurso
        visible={modalOpcionesVisible}
        curso={cursoSeleccionado}
        modoInicialEdicion={modoInicialEdicion}
        onClose={() => {
          setModalOpcionesVisible(false);
          setModoInicialEdicion(false);
          setCursoSeleccionado(null);
        }}
        onUpdate={manejarActualizarCurso}
        onDelete={manejarEliminarCurso}
        onGenerarReporte={manejarIrAGenerarReporte}
      />
    </SafeAreaView>
  );
}

const crearEstilos = (t: Tema) => ({
  contenedorPadre: { flex: 1, paddingHorizontal: 20, backgroundColor: t.fondo },
  encabezado: { flexDirection: 'row' as const, alignItems: 'center' as const, marginTop: 6 },
  botonIconoHeader: { padding: 6, marginLeft: -6 },
  titulo: {
    fontFamily: fuentes.titulo,
    fontSize: 30,
    color: t.texto,
    letterSpacing: -0.5,
    transform: inclinacionTitulo,
    marginTop: 14,
  },
  subtitulo: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario, marginTop: 4, marginBottom: 18 },
  contenedorBuscador: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.superficie,
    borderWidth: 1,
    borderColor: t.borde,
    borderRadius: radios.boton,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 16,
  },
  iconoBuscador: { marginRight: 10 },
  entradaBuscador: { flex: 1, fontFamily: fuentes.texto, fontSize: 15, color: t.texto },
  listaContenedor: { paddingBottom: 100 },
  vacioContenedor: { alignItems: 'center' as const, marginTop: 60, gap: 10 },
  textoVacio: { fontFamily: fuentes.texto, fontSize: 15, color: t.textoSecundario },
  botonNuevoCurso: {
    position: 'absolute' as const,
    bottom: 24,
    right: 20,
    zIndex: 99,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.botonFondo,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: radios.boton,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  textoBotonNuevo: { fontFamily: fuentes.textoFuerte, color: t.botonTexto, fontSize: 15, marginLeft: 8 },
});
