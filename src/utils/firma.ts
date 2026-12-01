import { Directory, File, Paths } from 'expo-file-system';

// La firma digital del docente es una imagen guardada en la carpeta de la app (una por cuenta).
// El nombre lleva la hora para que <Image> no muestre la anterior desde su caché al cambiarla.

const prefijo = (cuentaId: string) => `firma-${cuentaId}-`;

const firmasDe = (cuentaId: string) =>
  new Directory(Paths.document)
    .list()
    .filter((x): x is File => x instanceof File && x.name.startsWith(prefijo(cuentaId)));

/** Ruta de la firma guardada, o null si el docente aún no la sube */
export const firmaGuardada = (cuentaId: string): string | null => firmasDe(cuentaId).at(-1)?.uri ?? null;

/** Copia la imagen elegida (ruta temporal de la galería) y borra la firma anterior */
export const guardarFirma = (cuentaId: string, uriTemporal: string): string => {
  const anteriores = firmasDe(cuentaId);
  const extension = uriTemporal.split('.').pop()?.toLowerCase() === 'png' ? 'png' : 'jpg';
  const destino = new File(Paths.document, `${prefijo(cuentaId)}${Date.now()}.${extension}`);
  new File(uriTemporal).copy(destino);
  anteriores.forEach((f) => f.delete());
  return destino.uri;
};
