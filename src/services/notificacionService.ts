import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOMBRE_APP } from '../../constants/tema';

// Notificaciones locales programadas: las agenda el propio teléfono, no necesitan servidor
// y funcionan sin internet (las push remotas no funcionan en Expo Go desde el SDK 53).

const CANAL = 'recordatorios';
let canalListo = false; // en Expo Go crear el canal puede fallar; entonces se usa el predeterminado
const ID_RESPALDO = 'recordatorio-respaldo';
/** Días sin copia en Supabase antes de recordar al docente. */
export const DIAS_SIN_RESPALDO = 3;

// Mostrar la notificación aunque la app esté abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Pide permiso (Android 13+ lo exige) y crea el canal. Devuelve si quedó autorizado. */
export const prepararNotificaciones = async (): Promise<boolean> => {
  if (Platform.OS === 'android' && !canalListo) {
    try {
      await Notifications.setNotificationChannelAsync(CANAL, {
        name: 'Recordatorios',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      canalListo = true;
    } catch (error) {
      console.warn('[Notificaciones] No se pudo crear el canal, se usará el predeterminado:', error);
    }
  }
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
};

/**
 * Programa el recordatorio de copia para dentro de `segundos` (por defecto, DIAS_SIN_RESPALDO días).
 * Reemplaza el anterior: siempre queda uno solo.
 */
export const programarRecordatorioRespaldo = async (segundos = DIAS_SIN_RESPALDO * 24 * 60 * 60) => {
  await Notifications.cancelScheduledNotificationAsync(ID_RESPALDO).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: ID_RESPALDO,
    content: {
      title: 'Respalda tus evidencias',
      body: `Hace ${DIAS_SIN_RESPALDO} días que no subes tu copia a la nube. Abre ${NOMBRE_APP} y toca Sincronizar para no perder nada.`,
      data: { tipo: 'respaldo' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(segundos)),
      repeats: false,
      ...(canalListo ? { channelId: CANAL } : {}),
    },
  });
};

/** Al abrir la app: si no hay recordatorio pendiente (primera vez o ya se mostró), lo agenda. */
export const asegurarRecordatorioRespaldo = async () => {
  const pendientes = await Notifications.getAllScheduledNotificationsAsync();
  if (!pendientes.some((n) => n.identifier === ID_RESPALDO)) await programarRecordatorioRespaldo();
};
