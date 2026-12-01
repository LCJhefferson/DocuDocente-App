import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { fuentes, Tema } from '../../../constants/tema';
import { useEstilos, useTema } from '../../hooks/useTema';
import { requisitosContrasena } from '../../utils/validaciones';

/** Lista de requisitos: gris pendiente, negro con check cumplido (sin colores extra). */
export const RequisitosContrasena = ({ valor }: { valor: string }) => {
  const tema = useTema();
  const estilos = useEstilos(crearEstilos);
  return (
    <View style={estilos.lista}>
      {requisitosContrasena(valor).map((r) => (
        <View key={r.texto} style={estilos.fila} accessible accessibilityLabel={`${r.texto}: ${r.cumple ? 'cumplido' : 'pendiente'}`}>
          <Ionicons
            name={r.cumple ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={r.cumple ? tema.texto : tema.textoSecundario}
          />
          <Text style={[estilos.texto, r.cumple && estilos.cumplido]}>{r.texto}</Text>
        </View>
      ))}
    </View>
  );
};

const crearEstilos = (t: Tema) => ({
  lista: { marginTop: 2, gap: 7 },
  fila: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  texto: { fontFamily: fuentes.texto, fontSize: 13, color: t.textoSecundario, flexShrink: 1 },
  cumplido: { color: t.texto },
});
