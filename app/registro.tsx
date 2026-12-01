// app/registro.tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { alerta } from '../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fuentes, inclinacionTitulo, Tema } from '../constants/tema';
import { RequisitosContrasena } from '../src/components/cuenta/RequisitosContrasena';
import { BotonPrincipal } from '../src/components/ui/BotonPrincipal';
import { CampoTexto } from '../src/components/ui/CampoTexto';
import { useEstilos, useTema } from '../src/hooks/useTema';
import { useAuth } from '../src/context/AuthContext';
import {
  validarContrasena,
  validarCorreoDocente,
  validarNombre,
} from '../src/utils/validaciones';

export default function RegistroScreen() {
  const router = useRouter();
  const { registrarse } = useAuth();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [cargando, setCargando] = useState(false);
  const enCurso = useRef(false);

  // Paso 1: Datos Personales
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [gradoAcademico, setGradoAcademico] = useState('');

  // Paso 2: Credenciales
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');

  const tema = useTema();
  const estilos = useEstilos(crearEstilos);

  const manejarAvanzarPaso1 = () => {
    const problema = validarNombre(nombreCompleto);
    if (problema) {
      alerta('Revisa tus datos', problema);
      return;
    }
    setPaso(2);
  };

  const manejarAtras = () => {
    if (paso === 2) setPaso(1);
    else router.back();
  };

  const manejarRegistroFinal = async () => {
    if (enCurso.current) return;

    if (!correoElectronico.trim() || !contrasena.trim() || !confirmarContrasena.trim()) {
      alerta('Atención', 'Por favor completa todos los campos obligatorios.');
      return;
    }

    // Validación estricta de correo institucional para docentes (.edu.pe y alfanumérico)
    const errorCorreo = validarCorreoDocente(correoElectronico);
    if (errorCorreo) {
      alerta('Correo no permitido', errorCorreo);
      return;
    }

    const problemaContrasena = validarContrasena(contrasena);
    if (problemaContrasena) {
      alerta('Contraseña débil', problemaContrasena);
      return;
    }

    if (contrasena !== confirmarContrasena) {
      alerta('Error', 'Las contraseñas no coinciden. Por favor verifica.');
      return;
    }

    enCurso.current = true;
    setCargando(true);
    try {
      await registrarse({
        nombreCompleto: nombreCompleto.trim(),
        gradoAcademico: gradoAcademico.trim() || 'Mg.',
        correoElectronico: correoElectronico.trim().toLowerCase(),
        contrasena,
      });

      router.replace('/(tabs)');
    } catch (error: any) {
      alerta('Error de Registro', error.message || 'No se pudo crear la cuenta.');
    } finally {
      enCurso.current = false;
      setCargando(false);
    }
  };

  const esRegistroInvalido =
    cargando ||
    validarCorreoDocente(correoElectronico) !== null ||
    validarContrasena(contrasena) !== null ||
    contrasena !== confirmarContrasena;

  const coinciden = confirmarContrasena.length > 0 && confirmarContrasena === contrasena;

  return (
    <SafeAreaView style={estilos.safeArea}>
      <KeyboardAvoidingView style={estilos.contenedorFlex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={estilos.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity onPress={manejarAtras} style={estilos.botonAtras}>
            <Ionicons name="arrow-back" size={24} color={tema.texto} />
          </TouchableOpacity>

          <Text style={estilos.paso}>Paso {paso} de 2</Text>
          <Text style={estilos.titulo}>{paso === 1 ? 'Tus datos' : 'Tu acceso'}</Text>
          <Text style={estilos.subtitulo}>
            {paso === 1 ? 'Así aparecerás en tus informes.' : 'Usa tu correo institucional.'}
          </Text>

          {paso === 1 && (
            <View>
              <CampoTexto
                etiqueta="Nombre completo *"
                value={nombreCompleto}
                maxLength={120}
                onChangeText={setNombreCompleto}
                placeholder="Ej. Eder N. Figueroa Piscoya"
              />
              <CampoTexto
                etiqueta="Grado académico"
                value={gradoAcademico}
                maxLength={40}
                onChangeText={setGradoAcademico}
                placeholder="Mg. / Dr. / Ing."
              />
              <BotonPrincipal texto="Siguiente" onPress={manejarAvanzarPaso1} />
            </View>
          )}

          {paso === 2 && (
            <View>
              <CampoTexto
                etiqueta="Correo institucional (.edu.pe) *"
                value={correoElectronico}
                autoCorrect={false}
                maxLength={254}
                onChangeText={setCorreoElectronico}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="efigueroa12@untrm.edu.pe"
                ayuda="Debe terminar en .edu.pe e incluir letras y números."
              />
              <CampoTexto
                etiqueta="Contraseña *"
                value={contrasena}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={128}
                onChangeText={setContrasena}
                clave
              />
              <RequisitosContrasena valor={contrasena} />
              <View style={{ marginTop: 18 }}>
                <CampoTexto
                  etiqueta={
                    confirmarContrasena
                      ? coinciden ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden'
                      : 'Confirmar contraseña *'
                  }
                  value={confirmarContrasena}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={128}
                  onChangeText={setConfirmarContrasena}
                  clave
                />
              </View>
              <BotonPrincipal
                texto="Crear cuenta"
                onPress={manejarRegistroFinal}
                deshabilitado={esRegistroInvalido}
                cargando={cargando}
              />
            </View>
          )}

          <View style={estilos.contenedorPuntos}>
            <View style={[estilos.punto, paso === 1 && estilos.puntoActivo]} />
            <View style={[estilos.punto, paso === 2 && estilos.puntoActivo]} />
          </View>

          <View style={estilos.contenedorLoginLink}>
            <Text style={estilos.textoYaCuenta}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
              <Text style={estilos.textoIniciarSesion}>Iniciar sesión</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const crearEstilos = (t: Tema) => ({
  safeArea: { flex: 1, backgroundColor: t.fondo },
  contenedorFlex: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center' as const, paddingHorizontal: 28, paddingVertical: 24 },
  botonAtras: { position: 'absolute' as const, top: 12, left: 16, zIndex: 10, padding: 8 },
  paso: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.textoSecundario, marginTop: 40 },
  titulo: {
    fontFamily: fuentes.titulo,
    fontSize: 32,
    color: t.texto,
    letterSpacing: -0.5,
    transform: inclinacionTitulo,
    marginTop: 6,
  },
  subtitulo: { fontFamily: fuentes.texto, fontSize: 15, color: t.textoSecundario, marginTop: 6, marginBottom: 28 },
  contenedorPuntos: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 8,
    marginTop: 28,
    marginBottom: 18,
  },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: t.borde },
  puntoActivo: { width: 22, backgroundColor: t.texto },
  contenedorLoginLink: { flexDirection: 'row' as const, justifyContent: 'center' as const, alignItems: 'center' as const },
  textoYaCuenta: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario },
  textoIniciarSesion: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.acento },
});
