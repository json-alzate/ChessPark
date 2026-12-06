/**
 * La manada y el mapa del Chess Runner tal como los describen `assets/images/pack/pack.json` y
 * `assets/images/map/map.json` (los escriben `tools/stream-assets/export_pack.py` y `export_map.py`; contrato en
 * `docs/personajes/ASSETS_SPEC.md`). Son las formas **ya normalizadas**: lo que falta en el manifiesto llega vacío.
 */

/** Una animación del personaje: una tira horizontal de cuadros del tamaño de la celda. */
export interface PackAnimation {
  file: string;
  frames: number;
  fps: number;
  /**
   * Opcional: la tira de **partes** (mismo tamaño): dónde van los accesorios deportivos de la tienda (pies, muñecas y banda de la
   * frente, ver `rendering/runner-outfit.ts`). La traen los monstruos simples.
   */
  parts?: string;
}

export interface PackCharacter {
  id: string;
  name: string;
  family: string | null;
  /** Talla (S, M, L, XL…); provisional. */
  size: string | null;
  /** Color del collar (`#rrggbb`); provisional. */
  collar: string | null;
  /** Celda única de todas sus animaciones (px lógicos). */
  cellW: number;
  cellH: number;
  /** Animaciones en orden: primero las obligatorias (run, jump, hurt, idle, happy) y luego las demás. */
  animations: Record<string, PackAnimation>;
  animationNames: string[];
  /** Retrato de 32×32 (archivo) o `null` si aún no hay. */
  portrait: string | null;
  /** `minimalista` si ya está en el estilo nuevo (el de Nannukk); sin valor, el estilo anterior. Opcional en `pack.json`. */
  style?: string | null;
}

/** Una tira del mapa (escena, nodo, galleta…): `sprites` de `map.json`. */
export interface MapSprite {
  file: string;
  frameW: number;
  frameH: number;
  frames: number;
}

export interface MapPoint {
  /** Centro del nodo, en px lógicos de la escena. */
  x: number;
  y: number;
  kind: string;
  order: number;
}

/** Una animación de ambiente encima de la escena (esquina superior izquierda). */
export interface MapAmbient extends MapSprite {
  sprite: string;
  x: number;
  y: number;
  fps: number;
}

/** La puerta del castillo de una zona: su tira y una casilla por personaje (`zones.7.gate` de `map.json`). */
export interface MapGate {
  sprite: string;
  /** Esquina superior izquierda, en px lógicos de la escena. */
  x: number;
  y: number;
  closedFrame: number;
  openFrame: number;
  /** Centro de cada casilla. */
  squares: { x: number; y: number }[];
}

export interface MapZone {
  id: string;
  name: string;
  boss: string | null;
  darkness: number;
  /** Nombre del sprite de la escena (`map-zone-<n>`) o `null`. */
  scene: string | null;
  points: MapPoint[];
  ambient: MapAmbient[];
  /** La puerta del castillo, en la zona que la tiene. */
  gate?: MapGate;
  /** El trazado del camino pintado en la escena, de abajo (entrada) a arriba (salida), un punto cada pocos px; puede venir vacío. */
  path?: { x: number; y: number }[];
}

export interface PaperStop {
  boss: string;
  x: number;
  y: number;
}

export interface PaperTrailPoint {
  x: number;
  y: number;
  zone: string;
}

/** El mapa continuo (`map-world.png`, `tools/stream-assets/map_world.py`): las siete zonas unidas con franjas de transición. */
export interface MapWorld {
  sprite: string;
  /** Alto de cada franja entre dos zonas y del mapa entero (px lógicos). */
  strip: number;
  height: number;
  /** Dónde empieza (arriba) cada zona en el mapa, por id. */
  zoneTops: Record<string, number>;
}

export interface PackMap {
  logical: { zoneW: number; zoneH: number; paperW: number; paperH: number };
  /** El mapa continuo; sin él, las zonas se apilan una encima de otra sin franjas. */
  world?: MapWorld | null;
  zones: MapZone[];
  sprites: Record<string, MapSprite>;
  paper: { stops: PaperStop[]; trail: PaperTrailPoint[] };
}

/** Lo que se ve de un punto del mapa: los estados de `map-node-<kind>-<estado>`. */
export type MapNodeState = 'locked' | 'open' | 'current' | 'done1' | 'done2' | 'done3';
export const MAP_NODE_STATES: readonly MapNodeState[] = ['locked', 'open', 'current', 'done1', 'done2', 'done3'];

/** Una tira del escenario del runner (`assets/images/runner/runner.json`) que sirve de fondo. */
export interface RunnerBackdropSprite {
  file: string;
  frameW: number;
  frameH: number;
}

/** Una tira de una animación de un jefe (`bosses.json`). */
export interface BossStrip {
  file: string;
  frames: number;
  fps: number;
}

/** Un jefe de zona con su escudo de armas (`assets/images/bosses/bosses.json`): sprites, retrato, proyectil y escudos. */
export interface PackBoss {
  id: string;
  name: string;
  animal: string;
  /** Zona del mapa que gobierna (1 a 6) o `null` si el manifiesto no la dice. */
  zone: number | null;
  /** El plan de ChessColate que representa («Bullet», «Blitz»…) y sus minutos (el icono del plan es `plan<minutos>.png`). */
  plan: string;
  minutes: number | null;
  /** Qué tira (bellotas, zanahorias…). */
  throws: string;
  cellW: number;
  cellH: number;
  animations: Record<string, BossStrip>;
  animationNames: string[];
  portrait: string | null;
  portraitSize: { w: number; h: number };
  projectile: (BossStrip & { frameW: number; frameH: number }) | null;
  /** Los dos escudos de armas (grande y pequeño) y su tamaño en px lógicos. */
  crest: { large: string | null; small: string | null; largeSize: { w: number; h: number }; smallSize: { w: number; h: number } };
}
