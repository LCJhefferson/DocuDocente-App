import { RequisitosContrasena } from '../src/components/cuenta/RequisitosContrasena';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { alerta } from '../src/components/ui/Alerta';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fuentes, inclinacionTitulo, radios, Tema } from '../constants/tema';
import { BotonPrincipal } from '../src/components/ui/BotonPrincipal';
import { CampoTexto } from '../src/components/ui/CampoTexto';
import { useEstilos, useTema } from '../src/hooks/useTema';
import { AuthService } from '../src/services/authService';
import { esCorreoValido, validarContrasena } from '../src/utils/validaciones';

type Paso = 'correo' | 'codigo';

export default function RecuperarScreen() {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>('correo');
  const [correo, setCorreo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [procesando, setProcesando] = useState(false);
  const enCurso = useRef(false);
  const revision = useRef(0);
  const [verificando, setVerificando] = useState(false);
  const [verificadoHasta, setVerificadoHasta] = useState<number | null>(null);
  const [errorCodigo, setErrorCodigo] = useState('');
  const tema = useTema();
  const styles = useEstilos(crearEstilos);

  useEffect(() => {
    if (verificadoHasta === null) return;
    const temporizador = setTimeout(() => {
      setVerificadoHasta(null);
      setErrorCodigo('El código venció. Solicita uno nuevo.');
    }, Math.max(0, verificadoHasta - Date.now()));
    return () => clearTimeout(temporizador);
  }, [verificadoHasta]);

  useEffect(() => () => { revision.current += 1; }, []);

  const actualizarCodigo = async (texto: string) => {
    const valor = texto.replace(/\D/g, '').slice(0, 6);
    const turno = ++revision.current;
    setCodigo(valor); setVerificadoHasta(null); setErrorCodigo(''); setVerificando(false);
    if (valor.length !== 6) return;
    setVerificando(true);
    try {
      const vencimiento = await AuthService.verificarCodigoRecuperacion(correo, valor);
      if (turno === revision.current) setVerificadoHasta(vencimiento);
    } catch (error) {
      if (turno === revision.current) setErrorCodigo(error instanceof Error ? error.message : 'No se pudo verificar el código.');
    } finally {
      if (turno === revision.current) setVerificando(false);
    }
  };

  const puedeCambiar = verificadoHasta !== null && validarContrasena(nueva) === null && nueva === confirmar;
  const deshabilitado = procesando || verificando || (paso === 'codigo' ? !puedeCambiar : !esCorreoValido(correo));

  const ejecutar = async (accion: () => Promise<void>) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setProcesando(true);
    try {
      await accion();
    } catch (error: any) {
      alerta('No se pudo completar', error?.message || 'Inténtalo de nuevo.');
    } finally {
      enCurso.current = false;
      setProcesando(false);
    }
  };

  const enviarCodigo = () =>
    ejecutar(async () => {
      await AuthService.solicitarRecuperacion(correo);
      revision.current += 1;
      setCodigo(''); setVerificadoHasta(null); setErrorCodigo(''); setVerificando(false);
      setPaso('codigo');
      alerta('Código enviado', `Revisa tu bandeja de entrada (y spam) en ${correo.trim()}.`);
    });

  const cambiarContrasena = () =>
    ejecutar(async () => {
      if (verificadoHasta === null || verificadoHasta <= Date.now()) throw new Error('El código venció. Solicita uno nuevo.');
      if (!puedeCambiar) throw new Error('Verifica el código y completa una contraseña válida que coincida con la confirmación.');
      if (!/^\d{6}$/.test(codigo.trim())) throw new Error('El código tiene 6 dígitos.');
      const problema = validarContrasena(nueva);
      if (problema) throw new Error(problema);
      if (nueva !== confirmar) throw new Error('Las contraseñas no coinciden.');
      await AuthService.restablecerContrasena(correo, codigo, nueva);
      alerta('Contraseña actualizada', 'Ya puedes iniciar sesión con tu nueva contraseña.', [
        { text: 'Ir al inicio de sesión', onPress: () => router.replace('/login') },
      ]);
    });

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.contenedor} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.botonAtras} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="arrow-back" size={24} color={tema.texto} />
          </TouchableOpacity>

          <Text style={styles.titulo}>Recuperar contraseña</Text>
          <Text style={styles.subtitulo}>
            {paso === 'correo'
              ? 'Escribe el correo con el que te registraste (Gmail, Outlook u otro) y te enviaremos un código de 6 dígitos.'
              : `Ingresa el código que enviamos a ${correo.trim()} y crea tu nueva contraseña.`}
          </Text>

          {paso === 'correo' ? (
            <CampoTexto
              etiqueta="Correo electrónico"
              editable={!procesando}
              value={correo}
              maxLength={254}
              onChangeText={setCorreo}
              placeholder="nombre@gmail.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          ) : (
            <>
              <View style={styles.grupoInput}>
                <Text style={styles.label}>Código de verificación</Text>
                <View style={styles.codigoContenedor}>
                  <View style={styles.codigoFila} pointerEvents="none" accessible={false}>
                    {Array.from({ length: 6 }, (_, i) => (
                      <View key={i} style={[styles.casilla, verificadoHasta !== null && styles.casillaVerificada]}>
                        <Text style={styles.digito}>{codigo[i] ?? ''}</Text>
                      </View>
                    ))}
                  </View>
                  <TextInput
                    style={styles.codigoEntrada}
                    value={codigo}
                    onChangeText={actualizarCodigo}
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    autoCorrect={false}
                    caretHidden
                    editable={!procesando}
                    maxLength={6}
                    accessibilityLabel="Código de verificación de seis dígitos"
                    accessibilityHint="Puedes escribir o pegar el código recibido por correo."
                  />
                </View>
                <View style={styles.estadoCodigo} accessibilityLiveRegion="polite">
                  {verificando ? <ActivityIndicator size="small" color={tema.acento} /> : verificadoHasta !== null ? <Ionicons name="checkmark" size={18} color={tema.acento} /> : null}
                  <Text style={[styles.estadoTexto, verificadoHasta !== null && styles.verde, !!errorCodigo && styles.error]}>
                    {verificando ? 'Verificando código…' : verificadoHasta !== null ? 'Código verificado' : errorCodigo || 'Ingresa los 6 dígitos del correo.'}
                  </Text>
                </View>
              </View>
              <CampoTexto etiqueta="Nueva contraseña" value={nueva} autoCorrect={false} maxLength={128} onChangeText={setNueva} autoCapitalize="none" clave />
              <RequisitosContrasena valor={nueva} />
              <View style={{ marginTop: 18 }}>
                <CampoTexto
                  etiqueta={confirmar ? (confirmar === nueva ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden') : 'Confirmar contraseña'}
                  value={confirmar}
                  autoCorrect={false}
                  maxLength={128}
                  onChangeText={setConfirmar}
                  autoCapitalize="none"
                  clave
                />
              </View>
            </>
          )}

          <BotonPrincipal
            texto={paso === 'correo' ? 'Enviar código' : 'Cambiar contraseña'}
            onPress={paso === 'correo' ? enviarCodigo : cambiarContrasena}
            deshabilitado={deshabilitado}
            cargando={procesando}
          />

          {paso === 'codigo' && (
            <TouchableOpacity onPress={enviarCodigo} disabled={procesando || verificando} style={styles.enlace}>
              <Text style={styles.textoEnlace}>¿No te llegó? Reenviar código</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const crearEstilos = (t: Tema) => ({
  safeArea: { flex: 1, backgroundColor: t.fondo },
  contenedor: { flex: 1 },
  scrollContainer: { flexGrow: 1, paddingHorizontal: 28, paddingVertical: 24 },
  botonAtras: { alignSelf: 'flex-start' as const, marginBottom: 28 },
  titulo: { fontFamily: fuentes.titulo, fontSize: 28, color: t.texto, letterSpacing: -0.5, transform: inclinacionTitulo, marginBottom: 10 },
  subtitulo: { fontFamily: fuentes.texto, fontSize: 15, color: t.textoSecundario, lineHeight: 22, marginBottom: 30 },
  grupoInput: { marginBottom: 22 },
  label: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.texto, marginBottom: 4 },
  codigoContenedor: { position: 'relative' as const, marginTop: 8, height: 54 },
  codigoFila: { flexDirection: 'row' as const, gap: 8, height: 54 },
  casilla: {
    flex: 1,
    borderWidth: 1,
    borderColor: t.borde,
    borderRadius: radios.campo,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.superficie,
  },
  casillaVerificada: { borderColor: t.acento },
  digito: { fontFamily: fuentes.textoFuerte, fontSize: 22, color: t.texto },
  codigoEntrada: { position: 'absolute' as const, top: 0, right: 0, bottom: 0, left: 0, opacity: 0 },
  estadoCodigo: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, marginTop: 10 },
  estadoTexto: { flex: 1, fontFamily: fuentes.texto, fontSize: 12, color: t.textoSecundario },
  verde: { color: t.acento },
  error: { color: t.peligro },
  enlace: { alignItems: 'center' as const, marginTop: 24 },
  textoEnlace: { fontFamily: fuentes.textoFuerte, fontSize: 14, color: t.acento },
});
