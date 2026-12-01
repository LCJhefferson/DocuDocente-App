import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fuentes } from '../../constants/tema';
import { useTheme } from '../../src/context/ThemeContext';

type NombreIcono = keyof typeof Ionicons.glyphMap;

// Pestañas en el orden en que aparecen en la barra
const PESTANAS: { name: string; title: string; icono: NombreIcono }[] = [
  { name: 'extracurriculares', title: 'Extracurriculares', icono: 'basketball-outline' },
  { name: 'index', title: 'Curso', icono: 'school-outline' },
  { name: 'two', title: 'Informes', icono: 'document-text-outline' },
  { name: 'plantillas', title: 'Plantillas', icono: 'copy-outline' },
];

export default function TabLayout() {
  const { tema } = useTheme();
  // Alto de la barra del sistema: ~48 con botones, ~16 con gestos, 0 si no hay.
  // Se suma a la barra para que los botones del celular no tapen las pestañas.
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Blanco y negro; el azul solo marca la pestaña activa (icono y punto)
        tabBarActiveTintColor: tema.texto,
        tabBarInactiveTintColor: tema.textoSecundario,
        tabBarStyle: [
          styles.tabBar,
          { height: ALTO_BARRA + bottom, paddingBottom: bottom + 6, backgroundColor: tema.superficie, borderTopColor: tema.borde },
        ],
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      {PESTANAS.map(({ name, title, icono }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused }) => (
              <View style={styles.contenedorIcono}>
                <Ionicons name={icono} size={21} color={focused ? tema.acento : tema.textoSecundario} />
                <View style={[styles.punto, { backgroundColor: focused ? tema.acento : 'transparent' }]} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const ALTO_BARRA = 60;

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabBarLabel: {
    fontFamily: fuentes.textoFuerte,
    fontSize: 10.5,
    marginTop: 2,
  },
  contenedorIcono: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  punto: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
