// Textos que el informe arma solo con los datos registrados, para que no salga con huecos.
// El docente los ve ya escritos en el asistente y puede cambiarlos. Funciones puras.
import type { DatosInforme } from '../services/informeDatosService';
import { calcularResumenUnidad, LIMITE_PLAN_MEJORA } from './estadisticas';
import { unidadEnRomano } from './informeTexto';

const pct = (n: number) => `${n.toFixed(1)} %`;

export const METODOLOGIA_POR_DEFECTO = [
  'Clases expositivas y participativas con apoyo de diapositivas y material audiovisual.',
  'Aprendizaje basado en problemas y estudio de casos aplicados a la especialidad.',
  'Prácticas guiadas y trabajos aplicados, individuales y en equipo.',
  'Evaluación por criterios: conocimiento, desempeño y producto.',
].join('\n');

/** Totales de todos los cursos (última unidad con notas de cada uno) */
const totales = (datos: DatosInforme) => {
  const ultimos = datos.cursos.map((c) => c.resultados.at(-1)).filter((r) => r !== undefined);
  const aprobados = ultimos.reduce((s, r) => s + r.aprobados, 0);
  const desaprobados = ultimos.reduce((s, r) => s + r.desaprobados, 0);
  return { cursos: ultimos.length, aprobados, desaprobados, ...calcularResumenUnidad(aprobados, desaprobados) };
};

/** Resumen / conclusiones: una línea por curso y unidad, más el total */
export const resumenAutomatico = (datos: DatosInforme): string => {
  const lineas = datos.cursos.flatMap(({ curso, resultados }) =>
    resultados.map(
      (r) =>
        `En ${curso.nombre} (${unidadEnRomano(r.nombreUnidad)}) se evaluó a ${r.total} estudiantes: ${r.aprobados} aprobados (${pct(r.porcentajeAprobados)}) y ${r.desaprobados} desaprobados (${pct(r.porcentajeDesaprobados)}).`
    )
  );
  const t = totales(datos);
  if (t.cursos > 1) lineas.push(`En total se evaluó a ${t.total} estudiantes en ${t.cursos} cursos, con un ${pct(t.porcentajeAprobados)} de aprobación.`);
  const evidencias = datos.cursos.reduce((s, c) => s + c.evidencias.length, 0);
  if (evidencias) lineas.push(`Se registraron ${evidencias} evidencias de aprendizaje, que se adjuntan como sustento.`);
  if (datos.extracurriculares.length) lineas.push(`Además, se participó en ${datos.extracurriculares.length} actividades extracurriculares.`);
  return lineas.join('\n');
};

/** Recomendaciones según los resultados (Plan de Mejora si se pasa el límite del Art. 62°) */
export const recomendacionAutomatica = (datos: DatosInforme): string => {
  const criticos = datos.cursos.flatMap(({ curso, resultados }) =>
    resultados.filter((r) => r.requierePlanMejora).map((r) => `${curso.nombre} (${unidadEnRomano(r.nombreUnidad)}, ${pct(r.porcentajeDesaprobados)} de desaprobación)`)
  );
  return [
    ...(criticos.length
      ? [
          `Formular un Plan de Mejora Académica en ${criticos.join('; ')}, por superar el ${LIMITE_PLAN_MEJORA} % de desaprobación (Art. 62°).`,
          'Programar sesiones de reforzamiento y tutoría para los estudiantes desaprobados.',
        ]
      : ['Mantener las estrategias metodológicas empleadas, ya que la desaprobación se mantuvo por debajo del límite reglamentario.']),
    'Hacer seguimiento a la asistencia y a la entrega oportuna de trabajos para prevenir la desaprobación.',
    'Continuar registrando las evidencias de aprendizaje por unidad como sustento del proceso de evaluación.',
  ].join('\n');
};

/** Cierre del análisis de resultados: comparación entre cursos */
export const analisisGeneral = (datos: DatosInforme): string | null => {
  const filas = datos.cursos.map((c) => ({ nombre: c.curso.nombre, r: c.resultados.at(-1) })).filter((f) => f.r && f.r.total);
  if (filas.length < 2) return null;
  const mejor = filas.reduce((a, b) => (b.r!.porcentajeAprobados > a.r!.porcentajeAprobados ? b : a));
  const peor = filas.reduce((a, b) => (b.r!.porcentajeAprobados < a.r!.porcentajeAprobados ? b : a));
  const t = totales(datos);
  return `En conjunto, el ${pct(t.porcentajeAprobados)} de los ${t.total} estudiantes evaluados aprobó. El mayor rendimiento se dio en ${mejor.nombre} (${pct(mejor.r!.porcentajeAprobados)} de aprobación) y el menor en ${peor.nombre} (${pct(peor.r!.porcentajeAprobados)}).`;
};
