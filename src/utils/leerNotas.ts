// Lee el registro de notas en el formato que tenga el docente y cuenta aprobados y desaprobados.
//  - Excel (.xlsx, .xls), LibreOffice (.ods), CSV o texto: la librería xlsx
//  - Word (.docx): la primera tabla con notas
//  - PDF con texto: utils/pdfTexto
// La columna de notas se busca sola: primero la de la unidad ("II Und.", "Unidad 2", "U2"),
// luego la de promedio o nota final, y si no hay encabezados, la columna con más notas de 0 a 20.
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { tablasDesdePdf } from './pdfTexto';

export type Tabla = unknown[][];

const ROMANOS = ['I', 'II', 'III', 'IV', 'V'];
const texto = (c: unknown) => String(c ?? '').replace(/\s+/g, ' ').trim();

/** "14", "14,5", 15.5 -> número; lo demás -> NaN */
export const valorNota = (c: unknown): number => {
  if (typeof c === 'number') return c;
  const t = texto(c).replace(',', '.');
  return /^\d{1,2}(\.\d+)?$/.test(t) ? Number(t) : NaN;
};
const esNota = (c: unknown) => {
  const v = valorNota(c);
  return v >= 0 && v <= 20;
};

/** "A" -> 0, "F" -> 5, "AA" -> 26 */
export const indiceDeColumna = (letras: string) => letras.toUpperCase().split('').reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;
export const letraDeColumna = (i: number): string => (i >= 26 ? letraDeColumna(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

const tablaDesdeDocx = async (bytes: Uint8Array): Promise<Tabla> => {
  const xml = (await (await JSZip.loadAsync(bytes)).file('word/document.xml')?.async('string')) ?? '';
  const celda = (tc: string) =>
    [...tc.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')).join('');
  const tablas = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].map((t) =>
    [...t[1].matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map((tr) => [...tr[0].matchAll(/<w:tc>([\s\S]*?)<\/w:tc>/g)].map((tc) => celda(tc[1])))
  );
  // la tabla con más notas es el registro (las otras suelen ser la cabecera del documento)
  const notas = (t: string[][]) => t.flat().filter(esNota).length;
  return tablas.sort((a, b) => notas(b) - notas(a))[0] ?? [];
};

/** Cualquier archivo de notas -> tabla de celdas */
export const tablaDesdeArchivo = async (nombre: string, bytes: Uint8Array): Promise<Tabla> => {
  const inicio = String.fromCharCode(...bytes.subarray(0, 5));
  if (inicio === '%PDF-' || /\.pdf$/i.test(nombre)) {
    // la tabla sigue en las páginas con las mismas columnas; una página con otras columnas
    // es la parte derecha de una hoja que no entró a lo ancho (faltas, promedio…)
    const [primera = [], ...resto] = tablasDesdePdf(bytes).filter((t) => t.length);
    const ancho = (t: string[][]) => Math.max(0, ...t.map((f) => f.length));
    return [...primera, ...resto.filter((t) => ancho(t) === ancho(primera)).flat()];
  }
  if (/\.docx$/i.test(nombre) || (inicio.startsWith('PK') && !/\.(xlsx|xlsm|ods)$/i.test(nombre) && (await JSZip.loadAsync(bytes)).file('word/document.xml'))) {
    return tablaDesdeDocx(bytes);
  }
  const libro = XLSX.read(bytes, { type: 'array', raw: false });
  // la hoja con más notas (un registro puede traer una hoja de portada o de instrucciones)
  const hojas = libro.SheetNames.map((n) => XLSX.utils.sheet_to_json<unknown[]>(libro.Sheets[n], { header: 1, defval: '' }));
  return hojas.sort((a, b) => b.flat().filter(esNota).length - a.flat().filter(esNota).length)[0] ?? [];
};

export type ResultadoNotas = {
  aprobados: number;
  desaprobados: number;
  columna: string; // cómo se llama la columna usada, para mostrársela al docente
};

const NO_ES_NOTA = /falta|asist|%|c[oó]d|dni|n[°ºo]\.?\s*$|^n[°º]|nro|item|ítem|edad|cel|tel|orden|secci|ciclo|grupo|cr[eé]d/i;

/**
 * Cuenta aprobados y desaprobados de la unidad pedida.
 * @param columnaManual letra escrita por el docente (A, B, C…); solo se usa si no hay encabezado de la unidad
 */
export const contarNotas = (tabla: Tabla, unidad: string, corte: number, columnaManual = ''): ResultadoNotas | null => {
  const n = Number(unidad.match(/\d+/)?.[0] ?? 1);
  const romano = ROMANOS[n - 1] ?? 'I';
  const deUnidad = new RegExp(`^(${romano}|${n})\\s*(°|º)?\\s*(und|unid|u\\b)|^unidad\\s*(${romano}|${n})\\b|^u\\s*(${romano}|${n})$|^(nota|prom(edio)?)\\s*(${romano}|${n})\\s*(und|unid|u)`, 'i');
  const deUnidadCualquiera = /^(i{1,3}|iv|v|\d)\s*(°|º)?\s*(und|unid|u\b)|^unidad\s*(i{1,3}|iv|v|\d)\b|^u\s*(i{1,3}|iv|v|\d)$/i;
  const deFinal = /prom|final|^pf$|^nf$|nota|calif|resultado/i;

  // fila de encabezados: la que más se parece a títulos de un registro (entre las 40 primeras)
  const puntaje = (fila: unknown[]) =>
    fila.filter((c) => deUnidadCualquiera.test(texto(c)) || deFinal.test(texto(c)) || /estudiante|alumno|apellido|nombre|c[oó]digo/i.test(texto(c))).length;
  let filaEnc = -1;
  tabla.slice(0, 40).forEach((fila, i) => {
    if (Array.isArray(fila) && puntaje(fila) >= 2 && (filaEnc < 0 || puntaje(fila) > puntaje(tabla[filaEnc]))) filaEnc = i;
  });
  const encabezado = filaEnc >= 0 ? (tabla[filaEnc] as unknown[]).map(texto) : [];
  const cuerpo = tabla.slice(filaEnc + 1).filter(Array.isArray) as unknown[][];
  const nombre = (i: number, motivo: string) => encabezado[i] || `${motivo} (columna ${letraDeColumna(i)})`;

  let col = encabezado.findIndex((h) => deUnidad.test(h));
  let columna = col >= 0 ? nombre(col, '') : '';
  const manual = columnaManual.trim().match(/^[a-z]{1,2}/i)?.[0];
  if (col < 0 && manual) {
    col = indiceDeColumna(manual);
    columna = nombre(col, 'Elegida por ti');
  }
  if (col < 0) {
    // sin columna de la unidad: el promedio o la nota final, si es la única columna así
    const finales = encabezado.map((h, i) => (deFinal.test(h) && !NO_ES_NOTA.test(h) ? i : -1)).filter((i) => i >= 0);
    const conNotas = (i: number) => cuerpo.filter((f) => esNota(f[i])).length;
    const elegido = finales.filter((i) => conNotas(i) > 0).sort((a, b) => conNotas(b) - conNotas(a) || b - a)[0];
    if (elegido !== undefined && !encabezado.some((h) => deUnidadCualquiera.test(h))) {
      col = elegido;
      columna = nombre(col, 'Promedio');
    }
  }
  if (col < 0 && !encabezado.some((h) => deUnidadCualquiera.test(h))) {
    // sin encabezados útiles: la columna con más notas de 0 a 20, que no sea un correlativo 1, 2, 3…
    const ancho = Math.max(0, ...cuerpo.map((f) => f.length));
    const candidatas = Array.from({ length: ancho }, (_, i) => i).filter((i) => {
      if (NO_ES_NOTA.test(encabezado[i] ?? '')) return false;
      const valores = cuerpo.map((f) => valorNota(f[i])).filter((v) => !isNaN(v));
      const llenas = cuerpo.filter((f) => texto(f[i])).length;
      const correlativo = valores.length > 2 && valores.every((v, k) => v === k + 1 || v === valores[0] + k);
      return valores.length >= 3 && valores.filter((v) => v <= 20).length / llenas >= 0.8 && !correlativo;
    });
    const cuenta = (i: number) => cuerpo.filter((f) => esNota(f[i])).length;
    col = candidatas.sort((a, b) => cuenta(b) - cuenta(a) || b - a)[0] ?? -1;
    if (col >= 0) columna = nombre(col, 'Notas');
  }
  if (col < 0) return null;

  // una columna toda en cero es una unidad que aún no se califica
  const notas = cuerpo.map((f) => f[col]).filter(esNota).map(valorNota);
  if (!notas.some((v) => v > 0)) return null;

  let aprobados = 0;
  let desaprobados = 0;
  for (const fila of cuerpo) {
    if (!esNota(fila[col])) continue;
    if (valorNota(fila[col]) >= corte) aprobados++;
    else desaprobados++;
  }
  return aprobados + desaprobados ? { aprobados, desaprobados, columna } : null;
};
