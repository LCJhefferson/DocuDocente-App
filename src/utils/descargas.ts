import AsyncStorage from '@react-native-async-storage/async-storage';
import { EncodingType, readAsStringAsync, StorageAccessFramework as SAF, writeAsStringAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

// Guarda un archivo generado (PDF/Word en caché) en una carpeta pública del teléfono, sin abrir otra app.
// Android pide elegir la carpeta UNA sola vez (sugiere Descargas) y la recuerda.

const CLAVE_CARPETA = 'carpeta-descargas';

const pedirCarpeta = async (): Promise<string | null> => {
  const permiso = await SAF.requestDirectoryPermissionsAsync(SAF.getUriForDirectoryInRoot('Download'));
  if (!permiso.granted) return null;
  await AsyncStorage.setItem(CLAVE_CARPETA, permiso.directoryUri);
  return permiso.directoryUri;
};

const escribirEn = async (carpeta: string, uriCache: string, nombre: string, mime: string) => {
  const base64 = await readAsStringAsync(uriCache, { encoding: EncodingType.Base64 });
  const destino = await SAF.createFileAsync(carpeta, nombre.replace(/\.\w+$/, ''), mime); // Android pone la extensión
  await writeAsStringAsync(destino, base64, { encoding: EncodingType.Base64 });
};

/** Devuelve true si quedó guardado; false si el docente no eligió carpeta. */
export const guardarEnDescargas = async (uriCache: string, nombre: string, mime: string): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    await Sharing.shareAsync(uriCache, { mimeType: mime }); // iOS: "Guardar en Archivos" desde la hoja
    return true;
  }
  const guardada = await AsyncStorage.getItem(CLAVE_CARPETA);
  if (guardada) {
    try {
      await escribirEn(guardada, uriCache, nombre, mime);
      return true;
    } catch {
      await AsyncStorage.removeItem(CLAVE_CARPETA); // permiso revocado o carpeta borrada: se vuelve a pedir
    }
  }
  const carpeta = await pedirCarpeta();
  if (!carpeta) return false;
  await escribirEn(carpeta, uriCache, nombre, mime);
  return true;
};

/** Abre el archivo con la app que el docente elija (Word, lector de PDF, Drive...). */
export const abrirArchivo = (uriCache: string, mime: string) => Sharing.shareAsync(uriCache, { mimeType: mime });
