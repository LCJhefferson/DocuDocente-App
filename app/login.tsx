import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { alerta } from '../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fuentes, Tema } from '../constants/tema';
import { Cargando } from '../src/components/Cargando';
import { Logotipo } from '../src/components/Logotipo';
import { BotonPrincipal } from '../src/components/ui/BotonPrincipal';
import { CampoTexto } from '../src/components/ui/CampoTexto';
import { useAuth } from '../src/context/AuthContext';
import { useEstilos } from '../src/hooks/useTema';

export default function LoginScreen() {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [procesando, setProcesando] = useState(false);

  const { iniciarSesion } = useAuth();
  const router = useRouter();
  const estilos = useEstilos(crearEstilos);

  const handleLogin = async () => {
    if (!usuario.trim() || !contrasena.trim()) {
      alerta('Atención', 'Por favor ingrese su usuario y contraseña.');
      return;
    }

    try {
      setProcesando(true);
      await iniciarSesion({
        correoElectronico: usuario.trim(),
        contrasena: contrasena.trim(),
      });
    } catch (error: any) {
      setProcesando(false);
      alerta('Error de Autenticación', error?.message || 'No se pudo iniciar sesión.');
    }
  };

  return (
    <SafeAreaView style={estilos.safeArea}>
      <KeyboardAvoidingView style={estilos.contenedor} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={estilos.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={estilos.contenedorLogo}>
            <Logotipo tamano={52} />
            <Text style={estilos.subtitulo}>Ingresa con tu cuenta de docente</Text>
          </View>

          <CampoTexto
            etiqueta="Correo electrónico"
            value={usuario}
            onChangeText={setUsuario}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <CampoTexto etiqueta="Contraseña" value={contrasena} onChangeText={setContrasena} clave />

          <BotonPrincipal texto="Iniciar sesión" onPress={handleLogin} deshabilitado={procesando} />

          <View style={estilos.contenedorEnlaces}>
            <TouchableOpacity onPress={() => router.push('/recuperar')} activeOpacity={0.7}>
              <Text style={estilos.textoOlvide}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            <View style={estilos.contenedorRegistro}>
              <Text style={estilos.textoSinCuenta}>¿No tienes cuenta? </Text>
              <TouchableOpacity
                onPress={() => router.push('/registro')}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={estilos.textoCrearCuenta}>Crear cuenta</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <Modal visible={procesando} transparent animationType="fade">
          <View style={estilos.overlayCarga}>
            <Cargando mensaje="Autenticando y sincronizando expedientes..." />
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const crearEstilos = (t: Tema) => ({
  safeArea: { flex: 1, backgroundColor: t.fondo },
  contenedor: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center' as const, paddingHorizontal: 28, paddingBottom: 24 },
  contenedorLogo: { alignItems: 'center' as const, marginBottom: 44, marginTop: 10, gap: 10 },
  subtitulo: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario },
  contenedorEnlaces: { alignItems: 'center' as const, marginTop: 28, gap: 14 },
  textoOlvide: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.texto },
  contenedorRegistro: { flexDirection: 'row' as const, alignItems: 'center' as const, paddingVertical: 4 },
  textoSinCuenta: { fontFamily: fuentes.texto, fontSize: 14, color: t.textoSecundario },
  textoCrearCuenta: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.acento },
  overlayCarga: { flex: 1, backgroundColor: t.fondo },
});
