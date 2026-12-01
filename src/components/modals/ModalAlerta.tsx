import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { fuentes, radios, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../../src/hooks/useTema';

export type TipoAlerta = 'exito' | 'error' | 'advertencia' | 'confirmacion';

interface ModalAlertaProps {
  visible: boolean;
  tipo?: TipoAlerta;
  titulo: string;
  mensaje: string;
  textoBotonPrincipal?: string;
  textoBotonCancelar?: string;
  onClose: () => void;
  onConfirmar?: () => void;
}

export const ModalAlerta: React.FC<ModalAlertaProps> = ({
  visible,
  tipo = 'exito',
  titulo,
  mensaje,
  textoBotonPrincipal = 'Aceptar',
  textoBotonCancelar = 'Cancelar',
  onClose,
  onConfirmar,
}) => {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const obtenerConfiguracionTipo = () => {
    switch (tipo) {
      case 'exito':
        return {
          icono: 'checkmark-sharp' as const,
          colorIcono: tema.texto,
          colorFondoIcono: tema.fondo,
          colorBoton: tema.botonFondo,
        };
      case 'error':
        return {
          icono: 'close-sharp' as const,
          colorIcono: tema.peligro,
          colorFondoIcono: tema.fondo,
          colorBoton: tema.peligro,
        };
      case 'advertencia':
        return {
          icono: 'warning-outline' as const,
          colorIcono: tema.texto,
          colorFondoIcono: tema.fondo,
          colorBoton: tema.botonFondo,
        };
      case 'confirmacion':
        return {
          icono: 'help-outline' as const,
          colorIcono: tema.acento,
          colorFondoIcono: tema.fondo,
          colorBoton: tema.botonFondo,
        };
      default:
        return {
          icono: 'information-outline' as const,
          colorIcono: tema.acento,
          colorFondoIcono: tema.fondo,
          colorBoton: tema.botonFondo,
        };
    }
  };

  const config = obtenerConfiguracionTipo();
  const esConfirmacion = tipo === 'confirmacion' || !!onConfirmar;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.tarjetaModal}>
          <View style={[styles.contenedorIcono, { backgroundColor: config.colorFondoIcono }]}>
            <View style={[styles.circuloInternoIcono, { backgroundColor: config.colorIcono }]}>
              <Ionicons name={config.icono} size={32} color={tema.botonTexto} />
            </View>
          </View>

          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.mensaje}>{mensaje}</Text>

          <View style={styles.contenedorBotones}>
            {esConfirmacion && (
              <TouchableOpacity
                style={[styles.boton, styles.botonCancelar]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={styles.textoBotonCancelar}>{textoBotonCancelar}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.boton, { backgroundColor: config.colorBoton }, esConfirmacion && { flex: 1 }]}
              onPress={() => {
                if (onConfirmar) {
                  onConfirmar();
                } else {
                  onClose();
                }
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.textoBotonPrincipal}>{textoBotonPrincipal}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const crear_styles = (t: Tema) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  tarjetaModal: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: t.superficie,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  contenedorIcono: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  circuloInternoIcono: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titulo: {
    fontFamily: fuentes.textoFuerte, fontSize: 20,
    color: t.texto,
    textAlign: 'center',
    marginBottom: 8,
  },
  mensaje: {
    fontFamily: fuentes.texto, fontSize: 14,
    color: t.textoSecundario,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  contenedorBotones: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  boton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: radios.boton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonCancelar: {
    flex: 1,
    backgroundColor: t.fondo,
  },
  textoBotonCancelar: {
    color: t.texto,
    fontFamily: fuentes.textoFuerte, fontSize: 15,
  },
  textoBotonPrincipal: {
    color: t.botonTexto,
    fontFamily: fuentes.textoFuerte, fontSize: 15,
  },
});