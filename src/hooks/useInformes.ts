import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { EntradaCrearInforme, EntradaResultadoUnidad, Informe, InformeCompleto } from '../models/Informe';
import { InformeService } from '../services/informeService';
import { alerta } from '../components/ui/Alerta';
import { compartirPdf, generarPdfInforme } from '../services/pdfService';
import { generarWordInforme, TIPO_WORD } from '../services/wordService';
import { abrirArchivo, guardarEnDescargas } from '../utils/descargas';
/**
 * Lógica del módulo de informes para las pantallas:
 * historial, crear, eliminar y exportar a PDF.
 */
export const useInformes = () => {
  const { perfilDocente } = useAuth();
  const [informes, setInformes] = useState<Informe[]>([]);
  const [cargando, setCargando] = useState(false);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  // Recarga el historial del docente conectado
  const cargarInformes = useCallback(async () => {
    if (!perfilDocente) return;
    setCargando(true);
    try {
      setInformes(await InformeService.obtenerInformesPorDocente(perfilDocente.id));
    } finally {
      setCargando(false);
    }
  }, [perfilDocente]);

  // Crea el informe y devuelve su id (para abrir la vista previa)
  const crearInforme = async (
    datos: Omit<EntradaCrearInforme, 'perfilDocenteId' | 'remitenteNombre'>,
    unidades: EntradaResultadoUnidad[]
  ): Promise<string> => {
    if (!perfilDocente) throw new Error('No hay un docente con sesión iniciada.');

    const id = await InformeService.crearInforme(
      {
        ...datos,
        perfilDocenteId: perfilDocente.id,
        remitenteNombre: `${perfilDocente.gradoAcademico} ${perfilDocente.nombreCompleto}`,
      },
      unidades
    );
    await cargarInformes();
    return id;
  };

  const eliminarInforme = async (informeId: string) => {
    await InformeService.eliminarInforme(informeId);
    await cargarInformes();
  };

  // Busca el informe completo y ejecuta una acción con él (mostrando "cargando")
  const conInforme = async (informeId: string, accion: (datos: InformeCompleto) => Promise<void>) => {
    setGenerandoPdf(true);
    try {
      const datos = await InformeService.obtenerInformeCompleto(informeId);
      if (!datos) throw new Error('No se encontró el informe.');
      await accion(datos);
    } finally {
      setGenerandoPdf(false);
    }
  };

  // Genera el PDF y abre el menú para compartirlo (WhatsApp, Drive, correo...)
  const compartirInforme = (informeId: string) =>
    conInforme(informeId, async (datos) => compartirPdf(await generarPdfInforme(datos)));

  // Guarda el archivo en Descargas sin abrir otra app; "Abrir" es opcional
  const descargar = async (uri: string, mime: string) => {
    const nombre = uri.split('/').pop()!;
    if (!(await guardarEnDescargas(uri, nombre, mime))) return;
    alerta('Informe guardado', `${nombre} quedó en tu carpeta de Descargas. Lo encuentras en Archivos.`, [
      { text: 'Listo', style: 'cancel' },
      { text: 'Abrir', onPress: () => abrirArchivo(uri, mime) },
    ]);
  };

  const descargarInforme = (informeId: string) =>
    conInforme(informeId, async (datos) => descargar(await generarPdfInforme(datos), 'application/pdf'));

  const descargarWordInforme = (informeId: string) =>
    conInforme(informeId, async (datos) => descargar(await generarWordInforme(datos), TIPO_WORD));

  return {
    informes,
    cargando,
    generandoPdf,
    cargarInformes,
    crearInforme,
    eliminarInforme,
    compartirInforme,
    descargarInforme,
    descargarWordInforme,
  };
};
  