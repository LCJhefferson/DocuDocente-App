import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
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

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Blanco y negro; el azul solo marca la pestaña activa (icono y punto)
        tabBarActiveTintColor: tema.texto,
        tabBarInactiveTintColor: tema.textoSecundario,
        tabBarStyle: [styles.tabBar, { backgroundColor: tema.superficie, borderTopColor: tema.borde }],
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

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === 'ios' ? 84 : 66,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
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
