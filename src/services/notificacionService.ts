import { and, count, inArray, isNotNull, isNull } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOMBRE_APP } from '../../constants/tema';
import { db } from '../database/client';
import { eliminacionesPendientes, evidencias } from '../database/schema';

// Notificaciones locales programadas: las agenda el propio teléfono, no necesitan servidor
// y funcionan sin internet (las push remotas no funcionan en Expo Go desde el SDK 53).

const CANAL = 'recordatorios';
let canalListo = false; // en Expo Go crear el canal puede fallar; entonces se usa el predeterminado
const ID_RESPALDO = 'recordatorio-respaldo';
const ID_QUINCENAL = 'recordatorio-quincenal';
/** Hora del aviso diario de respaldo (19:00, después de clases). */
const HORA_RESPALDO = 19;
/** Cada cuántos días se recuerda revisar evidencias e informes (no guardamos fechas de entrega). */
export const DIAS_RECORDATORIO_INFORMES = 15;

// Mostrar la notificación aunque la app esté abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const canal = () => (canalListo ? { channelId: CANAL } : {});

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

/** Cuántas cosas faltan subir: fotos sin copia en la nube + eliminaciones sin procesar. */
const contarPendientes = async (idsDocente: string[]) => {
  const [fotos] = await db
    .select({ n: count() })
    .from(evidencias)
    .where(and(inArray(evidencias.perfilDocenteId, idsDocente), isNotNull(evidencias.rutaArchivoLocal), isNull(evidencias.urlRemota)));
  const [borrados] = await db.select({ n: count() }).from(eliminacionesPendientes);
  return { fotos: fotos.n, borrados: borrados.n };
};

/**
 * Aviso diario de respaldo: si hay algo sin subir, deja agendado un aviso cada día a las 19:00;
 * si todo está en la nube, lo cancela. Se llama al abrir la app, al salir de ella y al sincronizar.
 */
export const actualizarRecordatorioRespaldo = async (idsDocente: string[]) => {
  await Notifications.cancelScheduledNotificationAsync(ID_RESPALDO).catch(() => {});
  const { fotos, borrados } = await contarPendientes(idsDocente);
  if (!fotos && !borrados) return;

  await Notifications.scheduleNotificationAsync({
    identifier: ID_RESPALDO,
    content: {
      title: 'Tienes evidencias sin respaldar',
      body: fotos
        ? `${fotos} ${fotos === 1 ? 'evidencia aún no está' : 'evidencias aún no están'} en la nube. Abre ${NOMBRE_APP} y toca Sincronizar para no perder nada.`
        : `Tienes cambios sin subir a la nube. Abre ${NOMBRE_APP} y toca Sincronizar.`,
      data: { tipo: 'respaldo' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: HORA_RESPALDO, minute: 0, ...canal() },
  });
};

/** Recordatorio fijo cada DIAS_RECORDATORIO_INFORMES días para revisar evidencias e informes. */
const programarRecordatorioQuincenal = () =>
  Notifications.scheduleNotificationAsync({
    identifier: ID_QUINCENAL,
    content: {
      title: '¿Cómo van tus informes?',
      body: `Pasaron ${DIAS_RECORDATORIO_INFORMES} días. Sube las evidencias de estas semanas y revisa si ya te toca entregar un informe.`,
      data: { tipo: 'quincenal' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: DIAS_RECORDATORIO_INFORMES * 24 * 60 * 60,
      repeats: true,
      ...canal(),
    },
  });

/** Al abrir la app: revisa el respaldo y agenda el quincenal si aún no existe. */
export const asegurarRecordatorios = async (idsDocente: string[]) => {
  await actualizarRecordatorioRespaldo(idsDocente);
  const pendientes = await Notifications.getAllScheduledNotificationsAsync();
  if (!pendientes.some((n) => n.identifier === ID_QUINCENAL)) await programarRecordatorioQuincenal();
};
