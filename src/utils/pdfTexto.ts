// Saca la tabla de un PDF con texto (registro de notas exportado desde Excel, Word, el sistema académico…).
// Lee cada texto con su posición en la hoja y arma filas (misma altura) y columnas (mismo centro).
// Función pura: recibe los bytes del archivo, así se puede probar fuera del celular.
// ponytail: no lee PDF escaneados (son imágenes sin texto) ni fuentes sin tabla ToUnicode con códigos raros.
import { unzlibSync, inflateSync } from 'fflate';

type Matriz = [number, number, number, number, number, number];
type Trozo = { x: number; y: number; ancho: number; alto: number; texto: string };
type Fuente = { bytes: number; mapa: Map<number, string> | null; anchos: Map<number, number>; porDefecto: number };
const SIN_FUENTE: Fuente = { bytes: 1, mapa: null, anchos: new Map(), porDefecto: 500 };

const latin1 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};
const aBytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const por = (a: Matriz, b: Matriz): Matriz => [
  a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5],
];

const descomprimir = (datos: Uint8Array) => {
  try {
    return unzlibSync(datos);
  } catch {
    return inflateSync(datos); // algunos PDF guardan el flujo sin la cabecera zlib
  }
};

/** Objetos del PDF: número -> texto del diccionario, y número -> flujo ya descomprimido */
const leerObjetos = (pdf: string) => {
  const dicts = new Map<number, string>();
  const flujos = new Map<number, string>();
  for (const m of pdf.matchAll(/(\d+)\s+\d+\s+obj\b/g)) {
    const inicio = m.index! + m[0].length;
    const fin = pdf.indexOf('endobj', inicio);
    if (fin < 0) continue;
    const cuerpo = pdf.slice(inicio, fin);
    const s = cuerpo.search(/\bstream\r?\n/);
    const num = Number(m[1]);
    dicts.set(num, s < 0 ? cuerpo : cuerpo.slice(0, s));
    if (s < 0) continue;
    const desde = s + cuerpo.slice(s).match(/^stream\r?\n/)![0].length;
    let crudo = cuerpo.slice(desde, cuerpo.lastIndexOf('endstream'));
    const largo = Number(cuerpo.slice(0, s).match(/\/Length\s+(\d+)\b(?!\s+\d+\s+R)/)?.[1]);
    if (largo && largo <= crudo.length) crudo = crudo.slice(0, largo);
    try {
      flujos.set(num, /\/FlateDecode/.test(cuerpo.slice(0, s)) ? latin1(descomprimir(aBytes(crudo))) : crudo);
    } catch {
      /* flujo de imagen u otro filtro: no tiene texto */
    }
  }
  // PDF 1.5+: varios diccionarios (fuentes, páginas) van comprimidos dentro de un /ObjStm
  for (const [num, dict] of [...dicts]) {
    if (!/\/Type\s*\/ObjStm/.test(dict) || !flujos.has(num)) continue;
    const datos = flujos.get(num)!;
    const n = Number(dict.match(/\/N\s+(\d+)/)?.[1] ?? 0);
    const primero = Number(dict.match(/\/First\s+(\d+)/)?.[1] ?? 0);
    const pares = datos.slice(0, primero).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n; i++) {
      const desde = primero + pares[2 * i + 1];
      const hasta = i + 1 < n ? primero + pares[2 * i + 3] : datos.length;
      dicts.set(pares[2 * i], datos.slice(desde, hasta));
    }
  }
  return { dicts, flujos };
};

/** Tabla ToUnicode: código de la fuente -> letra */
const leerCMap = (cmap: string): Pick<Fuente, 'bytes' | 'mapa'> => {
  const mapa = new Map<number, string>();
  const hexATexto = (h: string) => {
    let t = '';
    for (let i = 0; i + 4 <= h.length; i += 4) t += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
    return h.length === 2 ? String.fromCharCode(parseInt(h, 16)) : t;
  };
  for (const bloque of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
    for (const m of bloque[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]*)>/gi)) mapa.set(parseInt(m[1], 16), hexATexto(m[2]));
  for (const bloque of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
    for (const m of bloque[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(<[0-9a-f]*>|\[[^\]]*\])/gi)) {
      const [a, b] = [parseInt(m[1], 16), parseInt(m[2], 16)];
      const lista = m[3].startsWith('[') ? [...m[3].matchAll(/<([0-9a-f]*)>/gi)].map((x) => hexATexto(x[1])) : null;
      const base = lista ? 0 : parseInt(m[3].slice(1, -1), 16);
      for (let c = a; c <= b && c - a < 65536; c++) mapa.set(c, lista ? lista[c - a] ?? '' : String.fromCharCode(base + c - a));
    }
  const rango = cmap.match(/begincodespacerange\s*<([0-9a-f]+)>/i)?.[1];
  return { bytes: rango && rango.length <= 2 ? 1 : 2, mapa };
};

/** <FEFF00D3> -> "Ó" */
const textoUtf16 = (h: string) => {
  let t = '';
  for (let i = h.startsWith('FEFF') || h.startsWith('feff') ? 4 : 0; i + 4 <= h.length; i += 4) t += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
  return t;
};

const ref = (texto: string, clave: string) => Number(texto.match(new RegExp(`/${clave}\\s+(\\d+)\\s+\\d+\\s+R`))?.[1]);

/** Lexer mínimo del flujo de contenido: números, nombres, cadenas, arreglos y operadores */
function* fichas(c: string): Generator<string | number | { cad: string } | { dic: string } | { arr: (number | { cad: string })[] } | { op: string }> {
  let i = 0;
  const leerCadena = (): string => {
    let prof = 1, s = '';
    i++;
    while (i < c.length && prof > 0) {
      const ch = c[i];
      if (ch === '\\') {
        const sig = c[i + 1];
        const esc: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
        if (/[0-7]/.test(sig)) {
          const oct = c.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)![0];
          s += String.fromCharCode(parseInt(oct, 8));
          i += 1 + oct.length;
          continue;
        }
        s += esc[sig] ?? (sig === '\n' || sig === '\r' ? '' : sig);
        i += 2;
        continue;
      }
      if (ch === '(') prof++;
      if (ch === ')' && --prof === 0) break;
      s += ch;
      i++;
    }
    i++;
    return s;
  };
  const leerHex = () => {
    const fin = c.indexOf('>', i);
    const h = c.slice(i + 1, fin).replace(/\s/g, '');
    i = fin + 1;
    let s = '';
    for (let k = 0; k < h.length; k += 2) s += String.fromCharCode(parseInt((h.slice(k, k + 2) + '0').slice(0, 2), 16));
    return s;
  };
  while (i < c.length) {
    const ch = c[i];
    if (/\s/.test(ch)) i++;
    else if (ch === '%') i = c.indexOf('\n', i) < 0 ? c.length : c.indexOf('\n', i);
    else if (ch === '(') yield { cad: leerCadena() };
    else if (ch === '<' && c[i + 1] === '<') {
      // diccionario en línea (BDC): solo interesa su /ActualText
      const desde = i;
      let prof = 0;
      do {
        if (c.startsWith('<<', i)) { prof++; i += 2; } else if (c.startsWith('>>', i)) { prof--; i += 2; } else i++;
      } while (prof > 0 && i < c.length);
      yield { dic: c.slice(desde, i) };
    } else if (ch === '<') yield { cad: leerHex() };
    else if (ch === '[') {
      i++;
      const arr: (number | { cad: string })[] = [];
      while (i < c.length && c[i] !== ']') {
        if (c[i] === '(') arr.push({ cad: leerCadena() });
        else if (c[i] === '<') arr.push({ cad: leerHex() });
        else if (/[-+.\d]/.test(c[i])) {
          const m = c.slice(i).match(/^[-+]?\d*\.?\d+/)!;
          arr.push(Number(m[0]));
          i += m[0].length;
        } else i++;
      }
      i++;
      yield { arr };
    } else if (/[-+.\d]/.test(ch)) {
      const m = c.slice(i).match(/^[-+]?\d*\.?\d*/)!;
      i += Math.max(1, m[0].length);
      yield Number(m[0]) || 0;
    } else if (ch === '/') {
      const m = c.slice(i).match(/^\/[^\s/<>[\]()%{}]*/)!;
      i += m[0].length;
      yield m[0];
    } else {
      const m = c.slice(i).match(/^[A-Za-z'"*]+/);
      if (!m) { i++; continue; }
      i += m[0].length;
      if (m[0] === 'BI') i = c.indexOf('EI', i) + 2; // imagen en línea
      else yield { op: m[0] };
    }
  }
}

/** Todos los textos de una página con su posición */
const textosDePagina = (contenido: string, fuentes: Map<string, Fuente>): Trozo[] => {
  const salida: Trozo[] = [];
  const pila: Matriz[] = [];
  let ctm: Matriz = [1, 0, 0, 1, 0, 0];
  let tm: Matriz = [1, 0, 0, 1, 0, 0];
  let tlm: Matriz = [1, 0, 0, 1, 0, 0];
  let fuente = SIN_FUENTE;
  let tam = 10, lead = 0;
  let actual: string | null = null; // /ActualText de una marca: reemplaza lo que se dibuje dentro
  let args: any[] = [];

  /** códigos de la cadena -> texto y ancho (en unidades de texto) */
  const decodificar = (s: string) => {
    let texto = '', ancho = 0;
    for (let k = 0; k + fuente.bytes <= s.length; k += fuente.bytes) {
      const cod = fuente.bytes === 1 ? s.charCodeAt(k) : (s.charCodeAt(k) << 8) | s.charCodeAt(k + 1);
      texto += fuente.mapa ? fuente.mapa.get(cod) ?? '' : s[k]; // sin mapa: WinAnsi, el byte ya es la letra
      ancho += ((fuente.anchos.get(cod) ?? fuente.porDefecto) / 1000) * tam;
    }
    return { texto, ancho };
  };
  const mostrar = (partes: { texto: string; ancho: number }[]) => {
    const ancho = partes.reduce((suma, p) => suma + p.ancho, 0);
    let texto = partes.map((p) => p.texto).join('');
    if (actual !== null) [texto, actual] = [actual, ''];
    const m = por(tm, ctm);
    const escala = Math.hypot(m[0], m[1]);
    if (texto.trim()) salida.push({ x: m[4], y: m[5], ancho: ancho * escala, alto: tam * Math.hypot(m[2], m[3]), texto });
    tm = por([1, 0, 0, 1, ancho, 0], tm);
  };
  const nuevaLinea = (tx: number, ty: number) => {
    tlm = por([1, 0, 0, 1, tx, ty], tlm);
    tm = tlm;
  };

  for (const f of fichas(contenido)) {
    if (typeof f !== 'object' || !('op' in f)) {
      args.push(f);
      continue;
    }
    const a = args;
    args = [];
    switch (f.op) {
      case 'q': pila.push(ctm); break;
      case 'Q': ctm = pila.pop() ?? ctm; break;
      case 'cm': if (a.length >= 6) ctm = por(a.slice(-6) as Matriz, ctm); break;
      case 'BT': tm = tlm = [1, 0, 0, 1, 0, 0]; break;
      case 'BDC': {
        const t = a.find((x) => x?.dic)?.dic.match(/\/ActualText\s*(<[0-9a-f\s]*>|\((?:\\.|[^\\)])*\))/i)?.[1];
        if (t) actual = t.startsWith('<') ? textoUtf16(t.slice(1, -1).replace(/\s/g, '')) : t.slice(1, -1);
        break;
      }
      case 'EMC': actual = null; break;
      case 'Tf': fuente = fuentes.get(String(a[0]).slice(1)) ?? SIN_FUENTE; tam = Number(a[1]) || tam; break;
      case 'TL': lead = Number(a[0]) || 0; break;
      case 'Tm': if (a.length >= 6) tm = tlm = a.slice(-6) as Matriz; break;
      case 'Td': nuevaLinea(Number(a[0]), Number(a[1])); break;
      case 'TD': lead = -Number(a[1]); nuevaLinea(Number(a[0]), Number(a[1])); break;
      case 'T*': nuevaLinea(0, -lead); break;
      case 'Tj': mostrar([decodificar(a[0]?.cad ?? '')]); break;
      case "'": nuevaLinea(0, -lead); mostrar([decodificar(a[0]?.cad ?? '')]); break;
      case '"': nuevaLinea(0, -lead); mostrar([decodificar(a[2]?.cad ?? '')]); break;
      case 'TJ':
        // los números corren el texto a la izquierda (milésimas); uno grande separa palabras
        mostrar(
          (a[0]?.arr ?? []).map((x: any) =>
            typeof x === 'number' ? { texto: x < -200 ? ' ' : '', ancho: (-x / 1000) * tam } : decodificar(x.cad)
          )
        );
        break;
    }
  }
  return salida;
};

/** Junta los textos en una tabla: filas por altura, columnas por el centro de cada celda */
const armarTabla = (trozos: Trozo[]): string[][] => {
  const filas: Trozo[][] = [];
  for (const t of [...trozos].sort((p, q) => q.y - p.y || p.x - q.x)) {
    const fila = filas.at(-1);
    if (fila && Math.abs(fila[0].y - t.y) <= Math.max(2, t.alto * 0.4)) fila.push(t);
    else filas.push([t]);
  }
  // une pedazos de una misma celda ("ALVARADO" "BAZAN") cuando casi se tocan
  const celdas = filas.map((fila) =>
    fila
      .sort((p, q) => p.x - q.x)
      .reduce<Trozo[]>((acc, t) => {
        const prev = acc.at(-1);
        if (prev && t.x - (prev.x + prev.ancho) < t.alto * 0.6) {
          prev.texto += (t.x - (prev.x + prev.ancho) > t.alto * 0.15 ? ' ' : '') + t.texto;
          prev.ancho = t.x + t.ancho - prev.x;
        } else acc.push({ ...t });
        return acc;
      }, [])
  );
  // columnas: las celdas de la fila más completa (casi siempre los encabezados);
  // cada celda va a la columna con la que más se cruza, sirve igual con texto centrado o alineado a la izquierda
  const guia = celdas.reduce((mejor, fila) => (fila.length > mejor.length ? fila : mejor), [] as Trozo[]);
  const cruce = (a: Trozo, b: Trozo) => Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x);
  const centro = (t: Trozo) => t.x + t.ancho / 2;
  const columna = (t: Trozo) =>
    guia.reduce((mejor, g, i) => {
      const [cg, cm] = [cruce(t, g), cruce(t, guia[mejor])];
      return cg > cm || (cg === cm && Math.abs(centro(g) - centro(t)) < Math.abs(centro(guia[mejor]) - centro(t))) ? i : mejor;
    }, 0);
  return celdas.map((fila) => {
    const salida: string[] = [];
    for (const c of fila) {
      const i = columna(c);
      salida[i] = salida[i] ? `${salida[i]} ${c.texto}` : c.texto.trim();
    }
    return Array.from(salida, (v) => v ?? '');
  });
};

/** PDF -> una tabla de celdas por página */
export const tablasDesdePdf = (bytes: Uint8Array): string[][][] => {
  const pdf = latin1(bytes);
  const { dicts, flujos } = leerObjetos(pdf);
  const arreglo = (texto: string, clave: string) => {
    const r = texto.match(new RegExp(`/${clave}\\s*(\\d+)\\s+\\d+\\s+R`));
    const crudo = r ? dicts.get(Number(r[1])) ?? '' : texto.match(new RegExp(`/${clave}\\s*(\\[[\\s\\S]*?\\])\\s*(/|>>|$)`))?.[1] ?? '';
    return crudo.trim();
  };
  // anchos reales de cada letra: sirven para saber dónde termina cada celda
  const anchosDeFuente = (dict: string): Pick<Fuente, 'anchos' | 'porDefecto'> => {
    const anchos = new Map<number, number>();
    const simples = arreglo(dict, 'Widths').replace(/[[\]]/g, ' ').trim().split(/\s+/).filter(Boolean).map(Number);
    if (simples.length) {
      const primero = Number(dict.match(/\/FirstChar\s+(\d+)/)?.[1] ?? 0);
      simples.forEach((w, i) => anchos.set(primero + i, w));
      return { anchos, porDefecto: 500 };
    }
    const desc = dicts.get(Number(dict.match(/\/DescendantFonts\s*\[?\s*(\d+)\s+\d+\s+R/)?.[1])) ?? '';
    const w = arreglo(desc, 'W');
    const fichasW = [...w.slice(1, -1).matchAll(/\[([^\]]*)\]|(-?[\d.]+)/g)];
    for (let k = 0; k < fichasW.length; ) {
      const c = Number(fichasW[k][2]);
      if (fichasW[k + 1]?.[1] !== undefined) {
        fichasW[k + 1][1].trim().split(/\s+/).filter(Boolean).forEach((x, i) => anchos.set(c + i, Number(x)));
        k += 2;
      } else {
        for (let x = c; x <= Number(fichasW[k + 1]?.[2]) && x - c < 65536; x++) anchos.set(x, Number(fichasW[k + 2]?.[2]));
        k += 3;
      }
    }
    return { anchos, porDefecto: Number(desc.match(/\/DW\s+(\d+)/)?.[1] ?? 1000) };
  };
  const resolver = (texto: string, clave: string): string => {
    const r = ref(texto, clave);
    if (r) return dicts.get(r) ?? '';
    const i = texto.indexOf(`/${clave}`);
    if (i < 0) return '';
    let j = texto.indexOf('<<', i), prof = 0, k = j;
    if (j < 0) return '';
    do {
      if (texto.startsWith('<<', k)) { prof++; k += 2; } else if (texto.startsWith('>>', k)) { prof--; k += 2; } else k++;
    } while (prof > 0 && k < texto.length);
    return texto.slice(j, k);
  };

  const paginas = [...dicts].filter(([, d]) => /\/Type\s*\/Page(?!s)\b/.test(d)).sort((a, b) => a[0] - b[0]);
  const tablas: string[][][] = [];
  for (const [, pagina] of paginas) {
    // los recursos pueden venir heredados del nodo /Pages padre
    let recursos = resolver(pagina, 'Resources');
    for (let padre = ref(pagina, 'Parent'), n = 0; !recursos && padre && n < 10; n++) {
      recursos = resolver(dicts.get(padre) ?? '', 'Resources');
      padre = ref(dicts.get(padre) ?? '', 'Parent');
    }
    const fuentes = new Map<string, Fuente>();
    for (const m of resolver(recursos, 'Font').matchAll(/\/([^\s/<>[\]]+)\s+(\d+)\s+\d+\s+R/g)) {
      const dict = dicts.get(Number(m[2])) ?? '';
      const toUnicode = ref(dict, 'ToUnicode');
      const cmap = toUnicode ? flujos.get(toUnicode) : undefined;
      const base = cmap ? leerCMap(cmap) : { bytes: /\/Type0/.test(dict) ? 2 : 1, mapa: null };
      fuentes.set(m[1], { ...base, ...anchosDeFuente(dict) });
    }
    const contenidos = pagina.match(/\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/)?.[1] ?? '';
    const texto = [...contenidos.matchAll(/(\d+)\s+\d+\s+R/g)].map((m) => flujos.get(Number(m[1])) ?? '').join('\n');
    tablas.push(armarTabla(textosDePagina(texto, fuentes)));
  }
  return tablas;
};
