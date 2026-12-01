import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { dropAndRecreateDatabaseDev } from '../database/client';
import { PerfilDocenteService } from '../services/perfilDocenteService';
import { DIAS_SIN_RESPALDO, programarRecordatorioRespaldo } from '../services/notificacionService';
import { syncService } from '../services/supabase/syncService';

import { fuentes, Tema } from '../../constants/tema';
import { useEstilos, useTema } from '../../src/hooks/useTema';

interface MenuDocenteProps {
  visible: boolean;
  onClose: () => void;
  onSincronizacionCompletada?: () => void;
}

export const MenuDocente: React.FC<MenuDocenteProps> = ({
  visible,
  onClose,
  onSincronizacionCompletada,
}) => {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const { cuentaId, perfilDocente, recargarPerfil, cerrarSesion } = useAuth();
  const { themeMode, setThemeMode, isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  // Vista actual del menú lateral
  const [vistaActual, setVistaActual] = useState<'menu' | 'perfil' | 'apariencia' | 'sincronizacion'>('menu');

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [gradoAcademico, setGradoAcademico] = useState('');
  const [cargando, setCargando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);

  useEffect(() => {
    if (perfilDocente) {
      setNombreCompleto(perfilDocente.nombreCompleto || '');
      setGradoAcademico(perfilDocente.gradoAcademico || 'Mg.');
    }
    if (visible) {
      setVistaActual('menu');
    }
  }, [perfilDocente, visible]);

  const guardarCambios = async () => {
    if (!cuentaId) return;
    if (!nombreCompleto.trim()) {
      Alert.alert('Atención', 'El Nombre Completo es obligatorio.');
      return;
    }

    setCargando(true);
    try {
      await PerfilDocenteService.actualizarPerfil(cuentaId, {
        nombreCompleto: nombreCompleto.trim(),
        gradoAcademico: gradoAcademico.trim() || 'Mg.',
      });
      await recargarPerfil();
      Alert.alert('Éxito', 'Perfil actualizado correctamente.');
      setVistaActual('menu');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'No se pudieron guardar los cambios.');
    } finally {
      setCargando(false);
    }
  };

  const manejarSincronizacion = async () => {
    if (!cuentaId) return;
    setSincronizando(true);
    try {
      const docenteIdLocal = perfilDocente?.id || cuentaId;
      const res = await syncService.sincronizarTodo(cuentaId, docenteIdLocal);
      // Copia hecha: el próximo recordatorio vuelve a contar desde hoy
      programarRecordatorioRespaldo().catch(() => {});

      if (onSincronizacionCompletada) {
        onSincronizacionCompletada();
      }

      Alert.alert(
        'Sincronización Completa',
        `Subidos a Supabase:\nCursos: ${res.cursosSubidos}\nEvidencias: ${res.evidenciasSubidas}\n\nDescargados a Local:\nCursos: ${res.cursosDescargados}\nEvidencias: ${res.evidenciasDescargadas}\n\nEliminaciones procesadas: ${res.eliminacionesProcesadas}`
      );
    } catch (error: any) {
      Alert.alert('Error de Sincronización', error.message || 'No se pudo sincronizar con Supabase.');
    } finally {
      setSincronizando(false);
    }
  };

  const manejarRestablecerBD = () => {
    Alert.alert(
      'Restablecer Base de Datos Local',
      'Esta acción eliminará las tablas locales de SQLite y las volverá a crear desde cero. ¿Deseas continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restablecer',
          style: 'destructive',
          onPress: async () => {
            try {
              await dropAndRecreateDatabaseDev();
              await recargarPerfil();
              if (onSincronizacionCompletada) {
                onSincronizacionCompletada();
              }
              Alert.alert('Base de Datos Restablecida', 'La base de datos local se ha reiniciado correctamente.');
              onClose();
            } catch (error: any) {
              Alert.alert('Error', 'No se pudo reiniciar la base de datos.');
            }
          },
        },
      ]
    );
  };

  const manejarCerrarSesion = () => {
    Alert.alert('Cerrar Sesión', '¿Está seguro de que desea salir de su cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          onClose();
          await cerrarSesion();
        },
      },
    ]);
  };

  const paddingTopSeguro = Math.max(insets.top + 12, 24);
  const paddingBottomSeguro = Math.max(insets.bottom + 12, 24);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay} edges={['top', 'bottom', 'left', 'right']}>
        {/* Panel lateral izquierdo (desliza desde la izquierda) */}
        <View
          style={[
            styles.contenedorMenu,
            {
              backgroundColor: tema.superficie,
              paddingTop: paddingTopSeguro,
              paddingBottom: paddingBottomSeguro,
            },
          ]}
        >
          {/* ENCABEZADO */}
          <View
            style={[
              styles.headerMenu,
              { borderBottomColor: tema.borde },
            ]}
          >
            {vistaActual !== 'menu' ? (
              <TouchableOpacity
                onPress={() => setVistaActual('menu')}
                style={[styles.botonCerrar, { backgroundColor: tema.fondo }]}
              >
                <Ionicons name="arrow-back" size={20} color={tema.acento} />
              </TouchableOpacity>
            ) : (
              <View
                style={[
                  styles.avatarContainer,
                  { backgroundColor: tema.fondo },
                ]}
              >
                <Ionicons name="person" size={22} color={tema.acento} />
              </View>
            )}

            <View style={styles.headerInfo}>
              <Text style={[styles.nombreDocente, { color: tema.texto }]}>
                {vistaActual === 'menu' ? (perfilDocente?.nombreCompleto || 'Docente UNTRM') : 
                 vistaActual === 'perfil' ? 'Perfil y Datos' :
                 vistaActual === 'apariencia' ? 'Apariencia y Tema' : 'Sincronización'}
              </Text>
              <Text style={[styles.gradoDocente, { color: tema.textoSecundario }]}>
                {vistaActual === 'menu' ? 'Menú Principal' : 'Regresar al menú'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[styles.botonCerrar, { backgroundColor: tema.fondo }]}
            >
              <Ionicons name="close" size={20} color={tema.textoSecundario} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* VISTA 1: MENÚ PRINCIPAL (TODAS LAS OPCIONES AQUÍ) */}
            {vistaActual === 'menu' && (
              <View style={styles.listaOpciones}>
                <TouchableOpacity
                  style={[styles.menuItem, { backgroundColor: tema.fondo, borderColor: tema.borde }]}
                  onPress={() => setVistaActual('perfil')}
                  activeOpacity={0.8}
                >
                  <View style={styles.menuItemLeft}>
                    <Ionicons name="person-outline" size={20} color={tema.acento} />
                    <Text style={[styles.menuItemText, { color: tema.texto }]}>Perfil</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={tema.textoSecundario} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.menuItem, { backgroundColor: tema.fondo, borderColor: tema.borde }]}
                  onPress={() => setVistaActual('apariencia')}
                  activeOpacity={0.8}
                >
                  <View style={styles.menuItemLeft}>
                    <Ionicons name="color-palette-outline" size={20} color={tema.acento} />
                    <Text style={[styles.menuItemText, { color: tema.texto }]}>Apariencia</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={tema.textoSecundario} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.menuItem, { backgroundColor: tema.fondo, borderColor: tema.borde }]}
                  onPress={() => setVistaActual('sincronizacion')}
                  activeOpacity={0.8}
                >
                  <View style={styles.menuItemLeft}>
                    <Ionicons name="cloud-download-outline" size={20} color={tema.acento} />
                    <Text style={[styles.menuItemText, { color: tema.texto }]}>Sincronización</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={tema.textoSecundario} />
                </TouchableOpacity>

                {/* RESTABLECER BD EN EL MENÚ PRINCIPAL */}
                <TouchableOpacity
                  style={[styles.menuItemAccion, { backgroundColor: tema.fondo, borderColor: tema.borde }]}
                  onPress={manejarRestablecerBD}
                  activeOpacity={0.8}
                >
                  <View style={styles.menuItemLeft}>
                    <Ionicons name="refresh-circle-outline" size={20} color={tema.texto} />
                    <Text style={[styles.textoAccionItem, { color: tema.texto }]}>Restablecer Base de Datos (Dev)</Text>
                  </View>
                </TouchableOpacity>

                {/* CERRAR SESIÓN EN EL MENÚ PRINCIPAL */}
                <TouchableOpacity
                  style={[styles.menuItemAccion, { backgroundColor: tema.fondo, borderColor: tema.borde }]}
                  onPress={manejarCerrarSesion}
                  activeOpacity={0.8}
                >
                  <View style={styles.menuItemLeft}>
                    <Ionicons name="log-out-outline" size={20} color={tema.peligro} />
                    <Text style={[styles.textoAccionItem, { color: tema.peligro }]}>Cerrar Sesión</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* VISTA 2: PERFIL (Solo información personal y guardar) */}
            {vistaActual === 'perfil' && (
              <View style={styles.subVistaContainer}>
                <Text style={[styles.etiqueta, { color: tema.texto }]}>Nombre Completo *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.superficie,
                      borderColor: tema.borde,
                      color: tema.texto,
                    },
                  ]}
                  value={nombreCompleto}
                  onChangeText={setNombreCompleto}
                  placeholder="Ej: Dr. Juan Pérez"
                  placeholderTextColor={tema.textoSecundario}
                />

                <Text style={[styles.etiqueta, { color: tema.texto }]}>Grado Académico</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.superficie,
                      borderColor: tema.borde,
                      color: tema.texto,
                    },
                  ]}
                  value={gradoAcademico}
                  onChangeText={setGradoAcademico}
                  placeholder="Mg. / Dr. / Ing."
                  placeholderTextColor={tema.textoSecundario}
                />

                <TouchableOpacity
                  style={[styles.botonAccion, { backgroundColor: tema.botonFondo }]}
                  onPress={guardarCambios}
                  disabled={cargando}
                >
                  {cargando ? (
                    <ActivityIndicator color={tema.botonTexto} size="small" />
                  ) : (
                    <Text style={[styles.textoBotonAccion, { color: tema.botonTexto }]}>
                      Guardar Cambios
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* VISTA 3: APARIENCIA */}
            {vistaActual === 'apariencia' && (
              <View style={styles.subVistaContainer}>
                <Text style={[styles.descripcionSub, { color: tema.textoSecundario }]}>
                  Elige cómo deseas que se vea Zass en tu dispositivo.
                </Text>
                <View style={styles.contenedorOpcionesTema}>
                  <TouchableOpacity
                    style={[
                      styles.botonTemaOpcion,
                      { backgroundColor: tema.superficie, borderColor: tema.borde },
                      themeMode === 'system' && { backgroundColor: tema.fondo, borderColor: tema.borde },
                    ]}
                    onPress={() => setThemeMode('system')}
                  >
                    <Ionicons name="phone-portrait-outline" size={16} color={themeMode === 'system' ? tema.acento : tema.textoSecundario} />
                    <Text style={[styles.textoTemaOpcion, themeMode === 'system' && { color: tema.acento, fontWeight: '700' }]}>Sistema</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.botonTemaOpcion,
                      { backgroundColor: tema.superficie, borderColor: tema.borde },
                      themeMode === 'light' && { backgroundColor: tema.fondo, borderColor: tema.borde },
                    ]}
                    onPress={() => setThemeMode('light')}
                  >
                    <Ionicons name="sunny-outline" size={16} color={themeMode === 'light' ? tema.acento : tema.textoSecundario} />
                    <Text style={[styles.textoTemaOpcion, themeMode === 'light' && { color: tema.acento, fontWeight: '700' }]}>Claro</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.botonTemaOpcion,
                      { backgroundColor: tema.superficie, borderColor: tema.borde },
                      themeMode === 'dark' && { backgroundColor: tema.fondo, borderColor: tema.borde },
                    ]}
                    onPress={() => setThemeMode('dark')}
                  >
                    <Ionicons name="moon-outline" size={16} color={themeMode === 'dark' ? tema.acento : tema.textoSecundario} />
                    <Text style={[styles.textoTemaOpcion, themeMode === 'dark' && { color: tema.acento, fontWeight: '700' }]}>Oscuro</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* VISTA 4: SINCRONIZACIÓN */}
            {vistaActual === 'sincronizacion' && (
              <View style={styles.subVistaContainer}>
                <Text style={[styles.descripcionSub, { color: tema.textoSecundario }]}>
                  Respalda o descarga tus cursos y evidencias en la nube de Supabase.
                </Text>
                <TouchableOpacity
                  style={styles.botonSincronizar}
                  onPress={manejarSincronizacion}
                  disabled={sincronizando}
                >
                  {sincronizando ? (
                    <ActivityIndicator color={tema.botonTexto} size="small" />
                  ) : (
                    <Ionicons name="cloud-download-outline" size={18} color={tema.botonTexto} />
                  )}
                  <Text style={styles.textoBotonSincronizar}>
                    {sincronizando ? 'Sincronizando todo...' : 'Sincronizar con Supabase'}
                  </Text>
                </TouchableOpacity>
                <Text style={{ fontFamily: fuentes.texto, fontSize: 12, color: tema.textoSecundario, marginTop: 10 }}>
                  Si pasan {DIAS_SIN_RESPALDO} días sin respaldar, te enviaremos un recordatorio.
                </Text>
                {__DEV__ && (
                  <TouchableOpacity
                    onPress={() =>
                      programarRecordatorioRespaldo(10)
                        .then(() => Alert.alert('Prueba programada', 'El recordatorio llegará en 10 segundos.'))
                        .catch(() => Alert.alert('Sin permiso', 'Activa las notificaciones de la app en Ajustes.'))
                    }
                    style={{ marginTop: 10 }}
                  >
                    <Text style={{ fontFamily: fuentes.textoFuerte, fontSize: 13, color: tema.acento }}>
                      Probar recordatorio (10 s)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

          </ScrollView>
        </View>

        {/* Fondo táctil para cerrar al pulsar fuera */}
        <TouchableOpacity style={styles.fondoTectil} activeOpacity={1} onPress={onClose} />
      </SafeAreaView>
    </Modal>
  );
};

const crear_styles = (t: Tema) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    flexDirection: 'row',
    justifyContent: 'flex-start', // Abre desde la izquierda (del otro lado)
  },
  fondoTectil: {
    flex: 1,
  },
  contenedorMenu: {
    width: '88%',
    maxWidth: 390,
    height: '100%',
    paddingHorizontal: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  headerMenu: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  nombreDocente: {
    fontFamily: fuentes.textoFuerte, fontSize: 15,
  },
  gradoDocente: {
    fontFamily: fuentes.texto, fontSize: 11,
    marginTop: 2,
  },
  botonCerrar: {
    padding: 6,
    borderRadius: 18,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  listaOpciones: {
    gap: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemText: {
    fontFamily: fuentes.textoFuerte, fontSize: 14,
  },
  subVistaContainer: {
    gap: 12,
    paddingTop: 4,
  },
  descripcionSub: {
    fontFamily: fuentes.texto, fontSize: 12,
    marginBottom: 8,
    lineHeight: 16,
  },
  contenedorOpcionesTema: {
    flexDirection: 'row',
    gap: 6,
  },
  botonTemaOpcion: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
  },
  textoTemaOpcion: {
    fontFamily: fuentes.textoFuerte, fontSize: 12,
    color: t.textoSecundario,
  },
  etiqueta: {
    fontFamily: fuentes.textoFuerte, fontSize: 11,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: fuentes.texto, fontSize: 14,
  },
  botonAccion: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  textoBotonAccion: {
    fontFamily: fuentes.textoFuerte, fontSize: 13,
  },
  botonSincronizar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.botonFondo,
    borderRadius: 10,
    paddingVertical: 12,
  },
  textoBotonSincronizar: {
    color: t.botonTexto,
    fontFamily: fuentes.textoFuerte, fontSize: 13,
  },
  menuItemAccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    borderRadius: 12,
    padding: 14,
  },
  textoAccionItem: {
    fontFamily: fuentes.textoFuerte, fontSize: 14,
  },
});