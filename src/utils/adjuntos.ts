import { Directory, File, Paths } from 'expo-file-system';
import { Adjunto } from '../models/Plantilla';

// Los adjuntos del informe se copian a la carpeta de la app: el caché del selector se borra solo.
export const guardarAdjunto = (uriTemporal: string, nombre: string): Adjunto => {
  const carpeta = new Directory(Paths.document, 'adjuntos');
  if (!carpeta.exists) carpeta.create();
  const destino = new File(carpeta, `${Date.now()}-${nombre.replace(/[^\w.\-áéíóúñÁÉÍÓÚÑ ]+/g, '_')}`);
  new File(uriTemporal).copy(destino);
  return { nombre, uri: destino.uri, esImagen: /\.(png|jpe?g|webp|heic)$/i.test(nombre) };
};
