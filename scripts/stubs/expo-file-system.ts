// Versión de prueba de expo-file-system: lee los archivos del disco de la computadora
import { readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

export class File {
  uri: string;
  constructor(...partes: unknown[]) {
    this.uri = partes.map(String).join('/');
  }
  private leer() {
    const ruta = this.uri.replace('file://', '');
    return readFileSync(isAbsolute(ruta) ? ruta : join(__dirname, ruta));
  }
  async base64() {
    return this.leer().toString('base64');
  }
  async bytes() {
    return new Uint8Array(this.leer());
  }
}

export const Paths = { document: '.', cache: '.' };
