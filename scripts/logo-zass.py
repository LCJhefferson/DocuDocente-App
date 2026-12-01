# Genera el logotipo de Zass desde una sola definición de polígonos:
#   - src/components/logoZass.ts  (trazos SVG para react-native-svg)
#   - assets/images/splash-icon.png, icon.png, adaptive-icon.png
# Uso: python scripts/logo-zass.py [--vista]   (--vista guarda una vista previa en scripts/vista-logo.png)
import math, os, sys
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALTO = 100           # altura de las letras en la cuadrícula
INCLINACION = 12     # grados, como en la referencia
SEP = -4             # letras muy juntas

# Letras rectas (antes de inclinar). Coordenadas: x hacia la derecha, y hacia abajo.
Z = [(6, 0), (112, 0), (112, 24), (48, 76), (110, 76), (104, 100), (0, 100), (0, 76), (64, 24), (0, 24)]
A = [(0, 100), (40, 0), (78, 0), (114, 100), (82, 100), (59, 34), (36, 100)]
S = [(14, 0), (104, 0), (98, 24), (34, 24), (32, 38), (88, 38), (102, 52), (98, 86), (84, 100), (0, 100),
     (6, 76), (70, 76), (72, 62), (16, 62), (2, 48), (6, 14)]
LETRAS = [Z, A, S, S]

def ancho(p): return max(x for x, _ in p)

def componer():
    """Polígonos ya colocados en fila e inclinados."""
    k = math.tan(math.radians(INCLINACION))
    salida, x0 = [], 0
    for letra in LETRAS:
        salida.append([(x0 + x + k * (ALTO - y), y) for x, y in letra])
        x0 += ancho(letra) + SEP
    total = max(x for p in salida for x, _ in p)
    return salida, total

def svg_paths(polis):
    return [('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in p) + ' Z') for p in polis]

def dibujar(polis, total, lado_lienzo, ancho_logo, fondo, tinta, alto_lienzo=None):
    alto_lienzo = alto_lienzo or lado_lienzo
    img = Image.new('RGBA', (lado_lienzo, alto_lienzo), fondo)
    esc = ancho_logo / total
    ox = (lado_lienzo - total * esc) / 2
    oy = (alto_lienzo - ALTO * esc) / 2
    # supermuestreo para bordes suaves
    f = 4
    grande = Image.new('RGBA', (lado_lienzo * f, alto_lienzo * f), fondo)
    d = ImageDraw.Draw(grande)
    for p in polis:
        d.polygon([((ox + x * esc) * f, (oy + y * esc) * f) for x, y in p], fill=tinta)
    return grande.resize((lado_lienzo, alto_lienzo), Image.LANCZOS)

polis, total = componer()

ts = (
    "// Generado por scripts/logo-zass.py: no editar a mano.\n"
    f"export const LOGO_ANCHO = {total:.1f};\n"
    f"export const LOGO_ALTO = {ALTO};\n"
    "export const LOGO_TRAZOS = [\n" + ''.join(f"  '{p}',\n" for p in svg_paths(polis)) + "];\n"
)
open(os.path.join(RAIZ, 'src', 'components', 'logoZass.ts'), 'w', encoding='utf8').write(ts)

NEGRO, BLANCO = (10, 10, 10, 255), (255, 255, 255, 255)
img = os.path.join(RAIZ, 'assets', 'images')
dibujar(polis, total, 1024, 620, (0, 0, 0, 0), BLANCO).save(os.path.join(img, 'splash-icon.png'))
# ícono: logo blanco sobre cuadro negro
dibujar(polis, total, 1024, 760, NEGRO, BLANCO).save(os.path.join(img, 'icon.png'))
# ícono adaptable de Android: el sistema recorta un círculo, el logo va más chico
dibujar(polis, total, 1024, 560, (0, 0, 0, 0), BLANCO).save(os.path.join(img, 'android-icon-foreground.png'))
dibujar(polis, total, 1024, 560, (0, 0, 0, 0), BLANCO).save(os.path.join(img, 'android-icon-monochrome.png'))
Image.new('RGBA', (1024, 1024), NEGRO).save(os.path.join(img, 'android-icon-background.png'))

if '--vista' in sys.argv:
    a = dibujar(polis, total, 900, 760, (244, 244, 242, 255), NEGRO, alto_lienzo=260)
    b = dibujar(polis, total, 900, 760, NEGRO, BLANCO, alto_lienzo=260)
    v = Image.new('RGBA', (900, 520)); v.paste(a, (0, 0)); v.paste(b, (0, 260))
    v.save(os.path.join(RAIZ, 'scripts', 'vista-logo.png'))
print(f'logo listo: ancho {total:.1f} x alto {ALTO}')
