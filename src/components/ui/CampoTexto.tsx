import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import { fuentes, radios, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../hooks/useTema';

type Props = TextInputProps & {
  etiqueta: string;
  ayuda?: string;
  /** Muestra el botón del ojo y oculta el texto. */
  clave?: boolean;
};

/** Campo de formulario del nuevo estilo: borde gris y azul solo cuando está enfocado. */
export const CampoTexto = ({ etiqueta, ayuda, clave, style, onFocus, onBlur, ...props }: Props) => {
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);
  const [enfocado, setEnfocado] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View style={estilos.grupo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.fila}>
        <TextInput
          {...props}
          secureTextEntry={clave && !visible}
          placeholderTextColor={tema.textoSecundario}
          onFocus={(e) => { setEnfocado(true); onFocus?.(e); }}
          onBlur={(e) => { setEnfocado(false); onBlur?.(e); }}
          style={[estilos.input, clave && estilos.inputClave, enfocado && estilos.enfocado, style]}
        />
        {clave && (
          <TouchableOpacity onPress={() => setVisible(!visible)} style={estilos.ojo} activeOpacity={0.7}>
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={20} color={tema.textoSecundario} />
          </TouchableOpacity>
        )}
      </View>
      {!!ayuda && <Text style={estilos.ayuda}>{ayuda}</Text>}
    </View>
  );
};

const crearEstilos = (t: Tema) => ({
  grupo: { marginBottom: 18 },
  etiqueta: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: t.texto, marginBottom: 8 },
  fila: { position: 'relative' as const, justifyContent: 'center' as const },
  input: {
    fontFamily: fuentes.texto,
    fontSize: 16,
    color: t.texto,
    backgroundColor: t.superficie,
    borderWidth: 1,
    borderColor: t.borde,
    borderRadius: radios.campo,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  inputClave: { paddingRight: 48 },
  enfocado: { borderColor: t.acento },
  ojo: { position: 'absolute' as const, right: 12, padding: 4 },
  ayuda: { fontFamily: fuentes.texto, fontSize: 12, color: t.textoSecundario, marginTop: 6 },
});
