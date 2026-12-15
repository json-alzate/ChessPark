/**
 * Pixel art dibujado con código: cada dibujo es una lista de filas de texto y una paleta (un carácter por color; el
 * resto, transparente). Así las galletas, el frasco o el rey de las sombras no necesitan archivos de imagen.
 */

export type PixelArt = readonly string[];
export type Palette = Readonly<Record<string, string>>;

/** Pinta `art` con su esquina de arriba a la izquierda en (x, y). Con `flip` lo refleja en horizontal. */
export function drawPixelArt(ctx: CanvasRenderingContext2D, art: PixelArt, palette: Palette, x: number, y: number, flip = false): void {
  art.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const color = palette[row[dx]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x + (flip ? row.length - 1 - dx : dx), y + dy, 1, 1);
      }
    }
  });
}

/** Ancho y alto de un dibujo. */
export function artSize(art: PixelArt): { width: number; height: number } {
  return { width: Math.max(0, ...art.map((row) => row.length)), height: art.length };
}

/**
 * La galleta de ChessColate (28×21): **el logo de la app** (`assets/images/home_icon.png`) en pixel art, un tablero de 4×4 girado y visto desde
 * arriba con su canto; las esquinas de delante y de atrás son claras. `L`/`H` vainilla (y su brillo), `D` chocolate, `S`/`m` el canto claro a la
 * luz y en sombra, `s` el canto de chocolate, `X` el contorno. Sale de `tools/stream-assets/export_cookie.py` (que también escribe
 * `assets/images/cookie-logo.png` para la interfaz). Se dibuja a media escala con `drawCookieArt`.
 */
export const COOKIE_ART: PixelArt = [
  '...........XX...............',
  '..........XHHXX.............',
  '........XXLLLLLXX...........',
  '.......XDDLLLLLDDXX.........',
  '.....XXDDDDDLLDDDDDXX.......',
  '....XHHDDDDDHHDDDDDHHXX.....',
  '..XXLLLLLDDLLLLLDDLLLLLXX...',
  '.XDDLLLLLDDLLLLLDDLLLLLDDXX.',
  'XDDDDDLLDDDDDLLDDDDDLLDDDDDX',
  'XDDDDDHHDDDDDHHDDDDDHHDDDDDX',
  'XssDDLLLLLDDLLLLLDDLLLLLDDsX',
  'XssssLLLLLDDLLLLLDDLLLLLsssX',
  'XssssSSLLDDDDDLLDDDDDLLmsssX',
  '.XXssSSSSDDDDDHHDDDDDmmmssX.',
  '...XXSSSSssDDLLLLLDDsmmmXX..',
  '.....XXSSssssLLLLLsssmmX....',
  '.......XXssssSSLLmsssXX.....',
  '.........XXssSSSmmssX.......',
  '...........XXSSSmmXX........',
  '.............XXSmX..........',
  '...............XX...........',
];
export const COOKIE_PALETTE: Palette = { L: '#fab254', H: '#ffe2a4', D: '#5a280c', S: '#ea8c2e', s: '#421a06', m: '#c46c1e', X: '#180a02' };
/** A qué escala se dibuja la galleta y lo que mide entonces (px lógicos). */
export const COOKIE_ART_SCALE = 0.5;
export const COOKIE_DRAW_W = 14;
export const COOKIE_DRAW_H = 10.5;

/** La galleta ya pintada en un lienzo aparte (se hace una vez: pintarla píxel a píxel en cada fotograma serían ~600 rectángulos). */
let cookieCanvas: CanvasImageSource | null | undefined;
function cookieImage(): CanvasImageSource | null {
  if (cookieCanvas !== undefined) {
    return cookieCanvas;
  }
  try {
    const { width, height } = artSize(COOKIE_ART);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawPixelArt(ctx, COOKIE_ART, COOKIE_PALETTE, 0, 0);
    }
    cookieCanvas = ctx ? canvas : null;
  } catch {
    cookieCanvas = null;
  }
  return cookieCanvas;
}

/** Dibuja la galleta con su esquina de arriba a la izquierda en `(x, y)`, a `scale` (media escala, por defecto). */
export function drawCookieArt(ctx: CanvasRenderingContext2D, x: number, y: number, scale = COOKIE_ART_SCALE): void {
  const { width, height } = artSize(COOKIE_ART);
  const image = cookieImage();
  const smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (image) {
    ctx.drawImage(image, x, y, width * scale, height * scale);
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawPixelArt(ctx, COOKIE_ART, COOKIE_PALETTE, 0, 0);
    ctx.restore();
  }
  ctx.imageSmoothingEnabled = smoothing;
}

/** El frasco de galletas doradas que roba Antirex (14×18): `G` cristal, `L` tapa, `c` galleta, `s` brillo. */
export const JAR_ART: PixelArt = [
  '....LLLLLL....',
  '...LLLLLLLL...',
  '....GGGGGG....',
  '...GsGGGGGG...',
  '..GsGGGGGGGG..',
  '..GGcccGGGGG..',
  '..GGccocGGGG..',
  '..GccooocGGG..',
  '..GGcocooGGG..',
  '..GcooocoGGG..',
  '..GGccoooGGG..',
  '..GccocooGGG..',
  '..GGcooccGGG..',
  '..GccoocoGGG..',
  '..GGGcccGGGG..',
  '..GGGGGGGGGG..',
  '...GGGGGGGG...',
  '....GGGGGG....',
];
export const JAR_PALETTE: Palette = {
  G: 'rgba(190, 230, 255, 0.55)',
  L: '#e0a31c',
  c: '#6b3d17',
  o: '#d99a52',
  s: 'rgba(255, 255, 255, 0.85)',
};

/** Un peldaño de piedra donde descansa el frasco (20×6). */
export const PEDESTAL_ART: PixelArt = [
  '..SSSSSSSSSSSSSSSS..',
  '.SttttttttttttttttS.',
  'SSSSSSSSSSSSSSSSSSSS',
  '..SddddddddddddddS..',
  '..SddddddddddddddS..',
  '.SSSSSSSSSSSSSSSSSS.',
];
export const PEDESTAL_PALETTE: Palette = { S: '#8a8f99', t: '#b9bfc9', d: '#6a6f79' };

/** Un signo de exclamación (5×9): el perrito se da cuenta de algo. */
export const ALERT_ART: PixelArt = [
  '.RRR.',
  '.RRR.',
  '.RRR.',
  '.RRR.',
  '.RRR.',
  '.....',
  '.RRR.',
  '.RRR.',
];
export const ALERT_PALETTE: Palette = { R: '#ff4d4d' };

/** Una estrella de cinco puntas (9×9), para las estrellas de un capítulo. */
export const STAR_ART: PixelArt = [
  '....Y....',
  '....Y....',
  '...YYY...',
  'YYYYYYYYY',
  '.YYYYYYY.',
  '..YYYYY..',
  '..YYYYY..',
  '.YYY.YYY.',
  '.YY...YY.',
];
export const STAR_PALETTE: Palette = { Y: '#ffd24a' };
export const STAR_EMPTY_PALETTE: Palette = { Y: 'rgba(255, 255, 255, 0.22)' };

/**
 * La botella de leche que hace imparable al perrito (9×12; en el juego, «la estrella»): `C` tapa, `X` borde del vidrio, `w` leche,
 * `h` brillo, `s` sombra y `L` etiqueta.
 */
export const MILK_BOTTLE_ART: PixelArt = [
  '..CCCCC..',
  '..CCCCC..',
  '...XwX...',
  '..XwwwX..',
  '.XhwwwsX.',
  'XhwwwwwsX',
  'XhwwwwwsX',
  'XLLLLLLLX',
  'XLLhLLLLX',
  'XhwwwwwsX',
  'XwwwwwwsX',
  '.XXXXXXX.',
];
export const MILK_BOTTLE_PALETTE: Palette = { C: '#e2453c', X: '#5f7f99', w: '#f4f8fb', h: '#ffffff', s: '#cdddea', L: '#3f8de0' };

// ---------------------------------------------------------------------------------- globos con dibujitos
// La historia se cuenta sin palabras: sobre los personajes salen globos con dibujitos (el frasco, el rey, una flecha…).

export type BubbleIcon = 'jar' | 'king' | 'dog' | 'arrow' | 'question' | 'tear' | 'fire' | 'zzz' | 'heart' | 'cookie' | 'crown' | 'bone' | 'board' | 'key' | 'card' | 'bang' | 'star';

export interface BubbleArt {
  art: PixelArt;
  palette: Palette;
  /** A qué escala va en el globo (la galleta-logo, a la mitad); sin valor, 1. */
  scale?: number;
}

export const BUBBLE_ICONS: Record<BubbleIcon, BubbleArt> = {
  jar: {
    art: ['..LLLLL..', '...GGG...', '..GsGGG..', '.GGccGGG.', '.GcooGGG.', '.GGcocGG.', '.GcoocGG.', '.GGcooGG.', '.GGGGGGG.', '..GGGGG..', '...GGG...'],
    palette: { L: '#e0a31c', G: '#9fd4f5', s: '#ffffff', c: '#6b3d17', o: '#d99a52' },
  },
  king: {
    art: ['....P....', '...PPP...', '....P....', '..PPPPP..', '.PPPPPPP.', '.PPrPrPP.', '.PPPPPPP.', '..PPPPP..', '..PPPPP..', '.PPPPPPP.', 'PPPPPPPPP'],
    palette: { P: '#4a2a7a', r: '#ff4d4d' },
  },
  dog: {
    art: ['BB.......BB', 'BDB.....BDB', 'BDBBBBBBBDB', '.BBBBBBBBB.', '.BBkBBBkBB.', '.BBBBBBBBB.', '..BBBnBBB..', '...BBtBB...', '....BBB....'],
    palette: { B: '#9a6330', D: '#5a3a1a', k: '#1b1b1b', n: '#2a1a10', t: '#ff7a8a' },
  },
  arrow: {
    art: ['.....X...', '......X..', 'XXXXXXXXX', '......X..', '.....X...'],
    palette: { X: '#3a3a3a' },
  },
  question: {
    art: ['.XXX.', 'X...X', '....X', '...X.', '..X..', '..X..', '.....', '..X..', '..X..'],
    palette: { X: '#3a3a3a' },
  },
  tear: {
    art: ['..B..', '..B..', '.BBB.', 'BBwBB', 'BBBBB', 'BBBBB', '.BBB.'],
    palette: { B: '#4aa3ff', w: '#ffffff' },
  },
  fire: {
    art: ['...O...', '..OO...', '..OOO..', '.OOYOO.', '.OYYYO.', 'OOYYYOO', 'OOYYYOO', '.OOYOO.', '..OOO..'],
    palette: { O: '#ff7a1a', Y: '#ffd24a' },
  },
  zzz: {
    art: ['ZZZZ...', '..Z....', '.Z.....', 'ZZZZ...'],
    palette: { Z: '#5d7bd6' },
  },
  heart: {
    art: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
    palette: { R: '#e8343f' },
  },
  cookie: { art: COOKIE_ART, palette: COOKIE_PALETTE, scale: COOKIE_ART_SCALE },
  crown: {
    art: ['Y.Y.Y.Y', 'YYYYYYY', 'YrYgYrY', 'YYYYYYY'],
    palette: { Y: '#ffd24a', r: '#e0402f', g: '#3fc27a' },
  },
  bone: {
    art: ['WW...WW', 'WWWWWWW', 'WW...WW'],
    palette: { W: '#f4ecd8' },
  },
  /** Un tablero de ajedrez con una pieza: el ejercicio. */
  board: {
    art: ['LDLDLDLD', 'DLDLDLDL', 'LDLPLDLD', 'DLDPDLDL', 'LDPPPDLD', 'DLDLDLDL', 'LDLDLDLD', 'DLDLDLDL'],
    palette: { L: '#f0d9b5', D: '#b58863', P: '#2b2b2b' },
  },
  /** La llave dorada que abre la puerta. */
  key: {
    art: ['.YYY.....', 'Y...Y....', 'Y...YYYYY', 'Y...Y.Y.Y', '.YYY.....'],
    palette: { Y: '#e0a31c' },
  },
  /** La tarjeta perforada de Antirex: un problema nuevo (la revancha). */
  card: {
    art: ['.CCCCCCCC', 'CCHCCHCHC', 'CCCHCCCCC', 'CHCCCHCHC', 'CCCCHCCCC', 'CHCHCCCHC', 'CCCCCCCCC'],
    palette: { C: '#e9d9a8', H: '#5a4630' },
  },
  /** ¡! */
  bang: {
    art: ['XX', 'XX', 'XX', 'XX', 'XX', '..', 'XX'],
    palette: { X: '#e0402f' },
  },
  /** Una estrellita (la de NG). */
  star: {
    art: ['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '..YYY..', '.YY.YY.', 'Y.....Y'],
    palette: { Y: '#ffd24a' },
  },
};
