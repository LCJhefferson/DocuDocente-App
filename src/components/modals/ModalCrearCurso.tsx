import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { alerta } from '../ui/Alerta';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

import { fuentes, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../../src/hooks/useTema';

interface ModalCrearCursoProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (datos: {
    nombre: string;
    codigo: string;
    ciclo: string;
    semestre: string;
  }) => void;
}

export const ModalCrearCurso: React.FC<ModalCrearCursoProps> = ({
  visible,
  onClose,
  onSubmit,
}) => {
  const tema = useTema();
  const styles = useEstilos(crear_styles);
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [ciclo, setCiclo] = useState('');
  const [semestre, setSemestre] = useState('');

  const handleGuardar = () => {
    if (!nombre.trim() || !codigo.trim() || !ciclo.trim() || !semestre.trim()) {
      alerta('Campos incompletos', 'Por favor, completa todos los campos para crear el curso.');
      return;
    }

    onSubmit({
      nombre: nombre.trim(),
      codigo: codigo.trim(),
      ciclo: ciclo.trim(),
      semestre: semestre.trim(),
    });

    // Limpiar campos y cerrar modal
    setNombre('');
    setCodigo('');
    setCiclo('');
    setSemestre('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[
          styles.pantallaCompleta,
          {
            backgroundColor: tema.superficie,
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        {/* CABECERA */}
        <View style={styles.encabezadoModal}>
          <TouchableOpacity
            style={[
              styles.botonVolver,
              {
                backgroundColor: tema.superficie,
                borderColor: tema.borde,
              },
            ]}
            onPress={onClose}
          >
            <Ionicons name="chevron-back" size={24} color={tema.texto} />
          </TouchableOpacity>
          <Text style={[styles.tituloModal, { color: tema.texto }]}>
            Registrar Nuevo Curso
          </Text>
        </View>

        <View style={styles.formularioContainer}>
          {/* CAMPO NOMBRE */}
          <View style={styles.grupoCampo}>
            <Text style={[styles.label, { color: tema.texto }]}>
              Nombre del Curso
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.fondo,
                  borderColor: tema.borde,
                  color: tema.texto,
                },
              ]}
              placeholder="Ej: Programación Móvil"
              placeholderTextColor={tema.textoSecundario}
              value={nombre}
              onChangeText={setNombre}
            />
          </View>

          {/* CAMPO CÓDIGO */}
          <View style={styles.grupoCampo}>
            <Text style={[styles.label, { color: tema.texto }]}>
              Código
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.fondo,
                  borderColor: tema.borde,
                  color: tema.texto,
                },
              ]}
              placeholder="Ej: IS-042"
              placeholderTextColor={tema.textoSecundario}
              value={codigo}
              onChangeText={setCodigo}
            />
          </View>

          {/* CAMPO CICLO */}
          <View style={styles.grupoCampo}>
            <Text style={[styles.label, { color: tema.texto }]}>
              Ciclo
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.fondo,
                  borderColor: tema.borde,
                  color: tema.texto,
                },
              ]}
              placeholder="Ej: VII Ciclo"
              placeholderTextColor={tema.textoSecundario}
              value={ciclo}
              onChangeText={setCiclo}
            />
          </View>

          {/* CAMPO SEMESTRE */}
          <View style={styles.grupoCampo}>
            <Text style={[styles.label, { color: tema.texto }]}>
              Semestre Académico
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.fondo,
                  borderColor: tema.borde,
                  color: tema.texto,
                },
              ]}
              placeholder="Ej: 2026-I"
              placeholderTextColor={tema.textoSecundario}
              value={semestre}
              onChangeText={setSemestre}
            />
          </View>

          {/* BOTÓN GUARDAR */}
          <TouchableOpacity
            style={[
              styles.botonGuardar,
              { backgroundColor: tema.botonFondo },
            ]}
            onPress={handleGuardar}
          >
            <Text style={styles.textoBotonGuardar}>Guardar Curso</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const crear_styles = (t: Tema) => StyleSheet.create({
  pantallaCompleta: {
    flex: 1,
    paddingHorizontal: 20,
  },
  encabezadoModal: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  botonVolver: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tituloModal: {
    fontFamily: fuentes.textoFuerte, fontSize: 20,
  },
  formularioContainer: {
    marginTop: 20,
  },
  grupoCampo: {
    marginBottom: 18,
  },
  label: {
    fontFamily: fuentes.textoFuerte, fontSize: 14,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fuentes.texto, fontSize: 14,
  },
  botonGuardar: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  textoBotonGuardar: {
    color: t.botonTexto,
    fontFamily: fuentes.textoFuerte, fontSize: 16,
  },
});