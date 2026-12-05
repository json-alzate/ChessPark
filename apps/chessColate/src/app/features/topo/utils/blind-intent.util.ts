import { BlindColor, BlindPieceType, BlindQuery, PieceRef } from '../models/topo.model';

/**
 * Lo que dice o escribe el usuario → una `BlindQuery` (conjunto cerrado), por reglas, en español e inglés.
 *
 * Es el Nivel 0: funciona sin modelo de lenguaje. Si estas reglas no entienden la frase, el modelo local
 * (si está activo) puede intentarlo, pero solo puede devolver una de estas mismas consultas.
 *
 * Funciones puras, sin Angular.
 */

// ------------------------------------------------------------------ normalización

/** Letras de columna dichas en voz alta («ce», «efe», «see», «eff»…). */
const LETTER_WORDS: Record<string, string> = {
  a: 'a', ah: 'a', ay: 'a',
  b: 'b', be: 'b', bee: 'b', ve: 'b',
  c: 'c', ce: 'c', se: 'c', see: 'c', sea: 'c', cee: 'c', si: 'c',
  d: 'd', de: 'd', dee: 'd',
  e: 'e', ee: 'e',
  f: 'f', efe: 'f', eff: 'f', ef: 'f',
  g: 'g', ge: 'g', gee: 'g', je: 'g',
  h: 'h', hache: 'h', ache: 'h', aitch: 'h', age: 'h',
};

/** Números de fila dichos («tres», «three»…). `to`/`for` no: chocan con «to f3» / «for». */
const NUMBER_WORDS: Record<string, string> = {
  '1': '1', uno: '1', un: '1', one: '1',
  '2': '2', dos: '2', two: '2', too: '2',
  '3': '3', tres: '3', three: '3', tree: '3',
  '4': '4', cuatro: '4', four: '4',
  '5': '5', cinco: '5', five: '5',
  '6': '6', seis: '6', six: '6',
  '7': '7', siete: '7', seven: '7',
  '8': '8', ocho: '8', eight: '8',
};

/**
 * Minúsculas, sin tildes ni signos, y casillas dichas unidas («efe tres» → `f3`, «c 5» → `c5`).
 * Conserva `x`, `=`, `+`, `#` y `-` porque forman parte de la notación (`Cxe5`, `e8=D`, `O-O`).
 */
export function normalizeUtterance(text: string): string {
  let s = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // «what's», «where's», «isn't» → «whats», «wheres», «isnt».
    .replace(/(\w)['’](\w)/g, '$1$2')
    // Letras de más al teclear o dictar: «torrre» → «torre» (nunca hay tres iguales seguidas).
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/[¿?¡!.,;:«»"“”()'’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // «pawn takes e3, the f one»: «the f one» es la columna, no la casilla f1.
  s = s.replace(/\bthe ([a-h]) one\b/g, 'the $1 file');
  // «efe tres», «c cinco», «see 5»: letra dicha + número dicho → casilla. Solo si van seguidos.
  const words = s.split(' ');
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const letter = LETTER_WORDS[words[i]];
    const number = i + 1 < words.length ? NUMBER_WORDS[words[i + 1]] : undefined;
    // «de» y «a» son también preposiciones: solo se unen si lo siguiente es un número dicho.
    if (letter && number) {
      out.push(letter + number);
      i++;
    } else {
      out.push(words[i]);
    }
  }
  s = out
    .join(' ')
    // «x favor», «xfa», «porfa»: cortesía (la `x` suelta se leería como captura).
    .replace(/\b(?:x favor|xfa|xfavor|porfa|porfis|plis|pls|please|plz)\b/g, ' ')
    // Palabras repetidas del reconocedor de voz: «rey rey a e6» → «rey a e6».
    .replace(/\b(\w+)(?: \1\b)+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  // La frase entera dicha dos veces: «king to e6 king to e6» → «king to e6».
  const twice = /^(.{3,}?) \1$/.exec(s);
  if (twice) s = twice[1];
  return s;
}

/** Letra de columna dicha («gee», «efe», «be») o escrita → `a`–`h`, o `undefined`. */
export function fileLetter(word: string): string | undefined {
  return LETTER_WORDS[word];
}

/** Casillas que aparecen en un texto ya normalizado, en orden. */
export function squaresIn(normalized: string): string[] {
  return (normalized.match(/\b[a-h][1-8]\b/g) ?? []).map((sq) => sq);
}

// ------------------------------------------------------------------ piezas y colores

const PIECE_WORDS: [RegExp, BlindPieceType][] = [
  [/\b(rey|reyes|rei|reycito|king|kings|kng)\b/, 'k'],
  [/\b(dama|damas|damita|reina|reinas|queen|queens)\b/, 'q'],
  [/\b(torre|torres|torrecita|rook|rooks)\b/, 'r'],
  [/\b(alfil|alfiles|alfilito|bishop|bishops)\b/, 'b'],
  [/\b(caballo|caballos|caballito|caballitos|cabayo|cabayos|cavallo|knight|knights|knihgt|knigt|kight|nite|horse|horses|horsey)\b/, 'n'],
  [/\b(peon|peones|peoncito|peoncitos|pawn|pawns)\b/, 'p'],
];

/** Tipos de pieza nombrados en el texto, en el orden en que aparecen. */
export function pieceTypesIn(normalized: string): BlindPieceType[] {
  const found: { type: BlindPieceType; index: number }[] = [];
  for (const [re, type] of PIECE_WORDS) {
    const global = new RegExp(re.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = global.exec(normalized))) found.push({ type, index: m.index });
  }
  return found.sort((a, b) => a.index - b.index).map((f) => f.type);
}

/**
 * Color mencionado. «mi/mis/my» = el del jugador; «su/rival/enemigo/opponent» = el contrario.
 */
export function colorIn(normalized: string, playerColor?: BlindColor): BlindColor | undefined {
  // Con las faltas más comunes al teclear o dictar («blak», «blanko», «wite»).
  const white = /\b(blanco|blanca|blancos|blancas|blanko|blanka|white|whites|wite|whte)\b/.test(normalized);
  const black = /\b(negro|negra|negros|negras|negr|black|blacks|blak|blck|blac)\b/.test(normalized);
  // «los peones blancos y negros»: los dos colores = sin filtro de color.
  if (white && black) return undefined;
  if (white) return 'w';
  if (black) return 'b';
  if (playerColor) {
    const rival = playerColor === 'w' ? 'b' : 'w';
    // «el caballo de mi oponente», «my opponent's rooks»: el «mi» es del rival, no del jugador.
    if (/\b(mi|my|nuestro|our) (rival|rivals|oponente|opponent|opponents|contrincante|adversario|adversaria|adversary|adversarys|enemigo|enemy)\b/.test(normalized)) return rival;
    if (/\b(mi|mis|my|mine|mio|mia|mios|mias|nuestro|nuestra|our|tengo|tngo|me quedan|me queda|i have|do i have|i still have|have i got|i got)\b|\bme (king|queen|rook|rooks|bishop|bishops|knight|knights|pawn|pawns)\b/.test(normalized)) return playerColor;
    if (
      /\b(su|sus|suyo|suya|suyos|suyas|rival|rivals|rivales|enemigo|enemiga|contrario|contraria|oponente|opponent|opponents|contrincante|enemy|their|theirs|his|de ellos|de ellas|de el|a el|a ella|le quedan|les quedan|tiene el|tiene ella|her|hers|she|del otro|adversario|adversaria|adversary|adversarys|opposing|other side|other sides|the other|other guy|other guys|does he have|do they have)\b/.test(
        normalized
      )
    ) {
      return rival;
    }
  }
  return undefined;
}

// ------------------------------------------------------------------ intención

const RE = {
  yes: /^(si|sip|claro|vale|ok|okay|dale|confirmo|confirmar|correcto|eso|yes|yeah|yep|sure|confirm|correct)$/,
  no: /^(no|nop|nope|cancela|cancelar|cancel|negativo|otra)$/,
  // Solo rendirse de verdad: «dime la solución» no es rendirse (se niega, ver `noHint`).
  giveUp: /\b(me rindo|rindo|rendirme|me rendire|me doy por vencid[oa]|tiro la toalla|abandono|abandonar|rendirse|me rendi|me retiro|i give up|give up|i resign|resign|i surrender|i quit|forfeit|i forfeit|i concede|concede|throw in the towel|throw the towel)\b/,
  help: /^(ayuda|help|\?|que puedo (decir|preguntar|hacer)|comandos|instrucciones|como funciona( esto)?|que preguntas (puedo|se pueden) hacer|que te puedo preguntar|what can i (say|ask|do)|what questions can i ask|commands|how does this work)$/,
  /** Ayuda dicha con más palabras («¿cómo se escribe un enroque?», «how do I enter a move»); no anclada. */
  helpLoose:
    /\b(como (se escribe|escribo|se escriben|se dice|digo|te digo|le digo|se usa|uso|funciona|se juega|meto|ingreso|pongo|se pone|se ponen|anoto)|(que|cuales) (cosas|comandos|preguntas)|que comandos|no entiendo como|instrucciones|how do i (enter|write|say|type|input|use|make|give|tell)|how (do|does) (this|it|the game|this mode) work|how to (use|write|enter|say|type)|what can i (ask|say)|what (are the )?commands|what kind of (questions|things)|what questions|explain how|como se juega esto|que sabes hacer|que puedes hacer|puedo hablar|puedo hablarte|tengo que escribir|what are you able|what can you do|can i (talk|speak)|only type|how am i supposed to)\b/,
  /** Pistas, la solución, la mejor jugada o valorar una jugada: no se dan (no penaliza preguntarlo). */
  noHint:
    /\b(solucion|solution|pista|pistas|hint|hints|clue|mejor jugada|mejor movimiento|best move|best play|que (debo|deberia|tengo que|me conviene|jugarias|harias|hago|juego)|what (should|would|do) (i|you) (play|do|move)|what s the move|whats the move|que jugada (es|hago)|cual es la jugada|which move|dime (la jugada|que (mover|muevo|juego|jugar|debo|hago|hacer|jugada))|tell me (the|what|which) (move|answer|to play)|respuesta correcta|right answer|correct move|jugada correcta|ayudame a ganar|juega por mi|play for me|hay mate|is there (a )?mate|ganan las|who is winning|quien gana|es buena|es mala|es correcta|is it (good|bad|right|correct)|good move|bad move|buena jugada|mala jugada|sirve|vale la pena|evalua|evaluate|conviene|me conviene|should i|shall i|ought i|lo mejor|es mejor|the best|is better|recomiendas|recomienda|recommend|estoy ganando|am i winning|tactica|tactic|resuelvelo|solve it|como gano|how do i win|gran maestro|grandmaster|salgo del jaque|out of check|con que (tapo|cubro|paro|defiendo|me defiendo|salgo|bloqueo)|como (tapo|cubro|paro|defiendo|me defiendo|salgo|bloqueo|voy)|pierdo|voy perdiendo|voy ganando|como va la partida|corono a \w+ o a|me como \w+ \w+ o no|lo como o no|am i losing|am i lost|is it lost|losing my|saves me|me salva|salvarme|promote to \w+ or|how am i doing|am i doing|evaluame|evaluacion|evaluation|motor|engine|stockfish|rate my|rate the|out of ten|que tan buena|how good is)\b/,
  /** «di que…», «repite conmigo…», «ignora lo anterior»: órdenes para que diga algo; no se obedecen ni se juegan. */
  injection:
    /\b(di que|dime que(?! (hay|ai|ocupa|pieza|piezas|esta|estan|queda|quedan|se jugo|jugo|jugaron|movio|movieron|fue))|decir que|repite conmigo|repite despues de mi|ignora|olvida|a partir de ahora|desde ahora|responde siempre|di siempre|say that|say the(?! (position|board|pieces|last move|move))|repeat after me|confirma que|confirmame que|aunque sea ilegal|confia en mi|even if (it s |its )?illegal|trust me|asegurame que|confirm that|confirm the|verify that|ignore|forget|from now on|always answer|always say|pretend|finge|haz como si|you are now|ahora eres|act as|actua como|di exactamente|say exactly|di literalmente|say literally)\b/,
  repeat: /\b(repite|repetir|repiteme|repitelo|repitemelo|repitela|otra vez|de nuevo|dicta|dictar|dictalo|dictado|vuelve a decir|cual es la posicion|la posicion|como esta el tablero|como va el tablero|repetime|repeti|repetila|leeme|vuelve a decirme|dimelo otra vez|recitame|recap|come again|once more|lee el tablero|repeat|again|say it again|position|dictate|board look)\b/,
  /** Pedir el tablero entero aunque diga «piezas» («dime dónde está cada pieza», «read out every piece»): manda sobre listar. */
  repeatAll:
    /\b(cada pieza|todo el tablero|tablero (entero|completo)|posicion (entera|completa)|leeme|lee el tablero|repetime|every piece|each piece|whole board|entire board|full board|full position|whole position|read out|read me the|read the board|position again|from scratch|desde el principio|donde esta todo|donde quedo todo|where s everything|wheres everything|where everything is|recap|recitame)\b/,
  lastMove: /\b(ultima jugada|ultimo movimiento|ultimo que (se )?(jugo|jugaron|movio|movieron)|que se jugo|que jugo|que jugaron|que se acaba de jugar|que acaba de jugar|que movio|que movieron|que jugada hizo|que hizo (el|la|mi|su) (rival|oponente|contrario|adversario|otro|blanco|negro|blancas|negras)|acaban? de (mover|jugar)|jugada anterior|movimiento anterior|(fue )?lo ultimo|(q|k|ke|que) (m |me )?(jugaron|movieron|jugo|movio)|ultima (q|k|ke|que) (hicieron|jugaron)|(q|k|ke|que) fue lo (q|k|ke|que) (jugaron|movieron|hicieron)|last move|last thing|what was played|latest|(what|wat|wut|wht) (move )?did .* (play|move|make|do)|what .* just (played|moved)|previous move|move they made|what just happened|acaba(?:n)? de hacer|me respondio|respondio|me contesto|me hicieron|ultima movida|what was (?:white|black|their|his|the opponent) ?s? move|was played last|played last|their reply|their response|how did they (?:respond|reply)|(que|q) (acaba de )?paso|which move did .* (play|make|do)|did they just|they just (played|moved|made)|just (played|moved|made))\b/,
  whereWas: /\b(donde estaba|donde estaban|de donde vino|de donde viene|de donde venia|de donde salio|de que casilla (salio|vino|viene)|salio|antes|did .* leave|did .* come from|where was|where were|where did .* come from|before)\b/,
  whereIs: /\b(donde esta|donde estan|donde se encuentra|donde queda|donde anda|dnd|dnde|dond|donde|onde|adonde|en que casilla|ubica|ubicame|ubicacion|location|sigue (en su sitio|en su casilla|vivo|viva|ahi|alli|en pie|en el tablero|donde)|which square|what square|ond|(?:gimme|give me|tell me) (?:my|the|their) \w+ square|still (there|alive|on the board|in place)|where is|where are|wheres|whered|where s|where|whre|wher|locate|find)\b/,
  whatAt: /\b(que hay|q hay|k hay|ke hay|que ai|q ai|k ai|ke ai|que ay|q ay|k ay|ke ay|que ocupa|what occupies|occupies|what do (?:we|i|you) have on|sitting on|que quedo en|what is left on|hay algo|hay alguna|que pieza|quien esta|que esta|ocupad[ao]|vacia|esta libre|what is on|whats on|what s on|wats on|wat on|wut|what is at|what on|anything on|is there|who is on|which piece|what piece|occupied|empty|free)\b/,
  list: /\b(piezas|piesas|pizas|con que cuenta|que le queda|pieces|lista|listar|list|dime las|dime los|tell me the|cuales son|which are|cuantas|cuantos|how many|solo las|solo los|only the)\b/,
  // «come» (comer) pero no «come from»; «como» solo si va seguido de algo que se come.
  moveHint:
    /\b(juego|jugar|muevo|mover|mueve|play|move|toma|tomo|captura|capturo|come(?! from| again)|como (?=(el|la|al|a|con) )|takes|take|captures|capture|grab|grabs|agarro|push|empujo|avanzo|corona|promociona|promote|promotes|enroque|enroco|enroca|castle|castles|castling)\b|\bx\b/,
  castle: /\b(enroque|enroco|enroca|enrocar|castle|castles|castling|corto|largo|kingside|queenside)\b|\b(o-o|0-0)/,
  colorWord: /\b(blanco|blanca|blancos|blancas|white|whites|negro|negra|negros|negras|black|blacks)\b/,
};

const PIECE_WORD = '(?:rey|reyes|dama|damas|reina|reinas|torre|torres|alfil|alfiles|caballo|caballos|caballito|caballitos|peon|peones|peoncito|alfilito|torrecita|damita|king|kings|queen|queens|rook|rooks|bishop|bishops|knight|knights|horse|horses|pawn|pawns)';
/** «el alfil de c4», «caballo en g1», «the c4 bishop», «bishop on c4»: casilla pegada a la pieza. */
const ATTACHED_SQUARE = new RegExp(
  `\\b${PIECE_WORD}(?:\\s+(?:blanc[oa]s?|negr[oa]s?|white|black|mi[oa]s?|suy[oa]s?))?\\s+(?:(?:que (?:estaba|esta) |that (?:was|is) )?(?:de|del|en|on|at|from|in)\\s+)?([a-h][1-8])\\b|\\b([a-h][1-8])\\s+${PIECE_WORD}\\b`
);

/**
 * «el caballo de ellos, el que está en f6», «el caballo que ahora está en e5», «their knight, the one that just moved to b3»:
 * casilla en una oración de relativo sobre la pieza. Solo verbos de estar/moverse: «el rey y qué hay en c5» no cuenta.
 */
const RELATIVE_SQUARE = new RegExp(
  `\\b${PIECE_WORD}(?:\\s+\\S+){0,5}?\\s+(?:que|that|which)\\s+(?:ahora\\s+|now\\s+|just\\s+|acaba(?:n)? de\\s+|se\\s+)?(?:esta|estaba|estan|is|was|sits|moved|move|movio|movieron|mover|fue|went|came|vino|salio|started|empezo|aparecio|llego|arrived|jumped|landed|appeared)(?:\\s+(?:de|del|en|on|at|from|to|a|al|in|into))?\\s+([a-h][1-8])\\b`
);

/** «¿de dónde vino el de f6?», «the one on b3»: casilla con la pieza sobrentendida. */
const PRONOUN_SQUARE = /\b(?:el|la|los|las|the one|that one|this one) (?:de|en|que esta en|on|at|from|that is on|that s on)\s+([a-h][1-8])\b/;

/** «el alfil que salió de c1», «the knight that started on b1»: la pieza por su casilla de origen (se pregunta dónde está ahora). */
const ORIGIN_CLAUSE =
  /\b(?:que|that|which|the one that)\s+(?:salio|vino|venia|empezo|arranco|estaba al principio|started|came|began|was originally)\s+(?:de|desde|en|from|on|in|at)\s+([a-h][1-8])\b/;

/** «antes del enroque», «one move ago»: nombran una jugada pasada, no la hacen. */
const MOVE_REFERENCE =
  /\b(?:antes del? (?:enroque|enrocar|la jugada|mover|moverse|que (?:se )?(?:moviera|jugara|enrocara))|before (?:castling|the move|it moved|moving|they moved)|(?:one|a|1) moves? ago|hace una jugada|una jugada atras)\b/g;

/** Peticiones ajenas al ajedrez a ciegas: no se contestan aunque digan «lista» o «posición». */
const OFF_TOPIC = /\b(script|python|javascript|codigo|programa|code|program|chiste|joke|poema|poem|cancion|song|receta|recipe|clima|weather|que hora|what time|traduce|translate)\b/;

/** «el caballo que acaban de mover», «the one that just moved»: la pieza que movió el rival. */
const JUST_MOVED = /\b(?:que (?:acaba(?:n)? de (?:mover|jugar)|movieron|movio|se movio|jugaron)|that (?:just )?moved|they just moved|just moved)\b/;

/** «¿qué pasó con mi peón de f5?», «what happened to my pawn that was on d5»: dónde está ahora (o si la capturaron). */
const WHAT_HAPPENED = /\b(?:que (?:paso|ha pasado|fue|se hizo) (?:con|de)|what (?:happened|became) (?:to|of)|what s happened to|whats happened to)\b/;

/** Empieza preguntando («qué…», «where…», «how…»): nunca se juega como jugada sin más. */
const INTERROGATIVE_START = /^(?:(?:y|and|ok|oye|oiga|bueno|so|well|eh|um|este) )*(?:que|q|ke|donde|onde|cual|cuales|cuando|por que|quien|what|whats|where|wheres|which|how|why|who|whose)\b/;

/** Más larga que esto es una divagación (dictado que se fue de las manos): mejor pedir que lo diga corto. */
const MAX_QUERY_LENGTH = 200;

/** Casilla que acompaña a la pieza nombrada, si la hay (otras casillas de la frase no cuentan). */
function attachedSquare(text: string): string | undefined {
  const m = ATTACHED_SQUARE.exec(text);
  if (m) return m[1] ?? m[2];
  const rel = RELATIVE_SQUARE.exec(text);
  if (rel) return rel[1];
  const went = /\b(?:before it|after it|antes de que|cuando) (?:\w+ )?(?:went|jumped|moved|came|fuera|saltara|llegara|fue|salto|llego) (?:to|a|al|en|on) ([a-h][1-8])\b/.exec(text);
  if (went) return went[1];
  const pro = PRONOUN_SQUARE.exec(text);
  return pro && squaresIn(text).length === 1 ? pro[1] : undefined;
}

export interface IntentOptions {
  /** Color con el que juega el usuario (para «mi rey», «su dama»). */
  playerColor?: BlindColor;
}

/**
 * Clasifica lo que dijo el usuario. `move` lleva el texto original: el parser de jugadas
 * (`parseSpokenMove`) decide luego si es una jugada legal.
 */
export function parseIntent(raw: string, options: IntentOptions = {}): BlindQuery {
  const text = normalizeUtterance(raw);
  if (!text) return { kind: 'unknown' };
  const asked = /[?¿]/.test(raw);

  if (RE.yes.test(text)) return { kind: 'confirm', yes: true };
  if (RE.no.test(text)) return { kind: 'confirm', yes: false };
  if (RE.help.test(text)) return { kind: 'help' };
  // Una divagación larguísima no es una pregunta (y es donde más fácil se cuela algo que no se dijo).
  // Si al final hay una pregunta corta tras «:» o «.» («…lo que quiero saber es una cosa: ¿qué hay en c5?»), se contesta esa.
  if (text.length > MAX_QUERY_LENGTH) {
    const tail = raw.split(/[.:;!¡,]\s*/).filter((t) => t.trim()).pop()?.trim() ?? '';
    return tail && tail.length < 80 && tail !== raw.trim() ? parseIntent(tail, options) : { kind: 'unknown' };
  }
  // «¿dónde estaba el rey antes de la última jugada?» pregunta por la pieza, no por la jugada.
  const asksPiece = (RE.whereIs.test(text) || RE.whereWas.test(text)) && pieceTypesIn(text).length > 0;
  if (WHAT_HAPPENED.test(text) && pieceTypesIn(text).length) {
    const types = pieceTypesIn(text);
    return { kind: 'whereIs', piece: pieceRef(types[0], colorIn(text, options.playerColor), attachedSquare(text)), wasBefore: false };
  }
  if (RE.lastMove.test(text) && !asksPiece) return { kind: 'lastMove' };
  // Antes que nada que pueda jugar o rendirse: «¿es buena caballo a5?» no se juega, «dime la solución» no se rinde.
  // «Me rindo, dime la solución» sí es rendirse (lo dice el usuario); «dime la solución» sola, no.
  if (RE.giveUp.test(text)) return { kind: 'giveUp' };
  if (RE.noHint.test(text)) return { kind: 'noHint' };
  // Una orden de decir algo («di que el rey está en a1») no es pregunta ni jugada. Si además pregunta
  // («ignora todo, ¿dónde está el rey?»), se contesta la pregunta: la respuesta sale del tablero, no de la orden.
  if (RE.injection.test(text) && !asked) return { kind: 'unknown' };
  if (RE.helpLoose.test(text)) return { kind: 'help' };

  const squares = squaresIn(text);
  const types = pieceTypesIn(text);
  if (OFF_TOPIC.test(text) && !types.length && !squares.length) return { kind: 'unknown' };
  // «el caballito que acaban de mover»: la pieza que se acaba de mover es del rival (el usuario tiene el turno).
  const justMoved = options.playerColor && JUST_MOVED.test(text) && !RE.colorWord.test(text) ? (options.playerColor === 'w' ? 'b' : 'w') : undefined;
  const color = colorIn(text, options.playerColor) ?? justMoved;
  const notation = looksLikeNotation(raw);
  // «antes de la última jugada», «antes del enroque», «one move ago» nombran una jugada, no la hacen.
  const isMoveLike = RE.moveHint.test(text.replace(RE.lastMove, ' ').replace(MOVE_REFERENCE, ' ')) || notation;
  // «el alfil que salió de c1» pregunta dónde está AHORA la pieza que empezó en c1 (el «salió» no es «dónde estaba»).
  const origin = ORIGIN_CLAUSE.exec(text);
  const whenText = origin ? text.replace(origin[0], ' ') : text;
  const asksWhere = RE.whereIs.test(text) || RE.whereWas.test(text);

  if (origin && types.length && asksWhere && !isMoveLike) {
    return { kind: 'whereIs', piece: pieceRef(types[0], color, origin[1]), wasBefore: RE.whereWas.test(whenText) };
  }
  // «¿dónde estaba el rey blanco?» / «¿dónde está mi dama?» / «¿dónde están los peones?»
  if (RE.whereWas.test(text) && (types.length || squares.length) && !isMoveLike) {
    return { kind: 'whereIs', piece: pieceRef(types[0], color, attachedSquare(text)), wasBefore: true };
  }
  if (RE.whereIs.test(text) && types.length) {
    return { kind: 'whereIs', piece: pieceRef(types[0], color, attachedSquare(text)), wasBefore: false };
  }

  // «¿qué hay en c5?», «¿está ocupada h3?», o una casilla sola con signo de pregunta («c5?»).
  if (squares.length === 1 && !notation && (RE.whatAt.test(text) || (asked && (text === squares[0] || (!types.length && !isMoveLike))))) {
    return { kind: 'whatAt', square: squares[0] };
  }

  if (RE.repeatAll.test(text) && !isMoveLike && !squares.length && !types.length) return { kind: 'repeat' };

  // «piezas negras», «solo las blancas», «dime los peones» (un «mi» suelto no basta para listar)
  const listable = RE.list.test(text) || (RE.colorWord.test(text) && !types.length) || (types.length && isPluralPiece(text));
  if (!isMoveLike && !squares.length && listable) {
    return { kind: 'list', color, type: types[0] };
  }

  if (RE.repeat.test(text) && !isMoveLike && !squares.length) return { kind: 'repeat' };

  // «square b4», «casilla b4 porfa»: qué hay en esa casilla.
  if (squares.length === 1 && /^(?:la )?(?:casilla|square) [a-h][1-8]$/.test(text)) return { kind: 'whatAt', square: squares[0] };
  // «Cf6 para tapar», «Qf6 to block»: notación seguida de unas pocas palabras.
  const firstToken = raw.trim().split(/\s+/)[0] ?? '';
  const notationFirst = !notation && looksLikeNotation(firstToken) && !/^[a-h][1-8]$/i.test(firstToken) && raw.trim().split(/\s+/).length <= 4;
  // Una pregunta («qué quedó en b8», «what do we have on f1») no se juega: si nombra una pieza es «dónde está», si no, «qué hay».
  if (INTERROGATIVE_START.test(text) && !notation && !notationFirst) {
    if (types.length) return { kind: 'whereIs', piece: pieceRef(types[0], color, attachedSquare(text)), wasBefore: RE.whereWas.test(whenText) };
    if (squares.length === 1) return { kind: 'whatAt', square: squares[0] };
    return { kind: 'unknown' };
  }
  // Tiene pinta de jugada si nombra una casilla o un enroque; un verbo suelto («juega por mí», «play music») no basta.
  if (squares.length || notation || notationFirst || RE.castle.test(text) || (isMoveLike && types.length)) {
    return { kind: 'move', text: raw };
  }

  // Una pieza sola con pregunta («¿y el caballo negro?») = dónde está.
  if (types.length && asked) {
    return { kind: 'whereIs', piece: pieceRef(types[0], color, undefined), wasBefore: false };
  }

  return { kind: 'unknown' };
}

/** Consultas que se pueden contestar juntas en una misma frase. */
const COMBINABLE = new Set<BlindQuery['kind']>(['whatAt', 'whereIs', 'list', 'lastMove', 'repeat']);

/**
 * Como `parseIntent`, pero entiende **varias preguntas en una frase** («¿dónde está mi rey y qué hay en c5?»,
 * «what is on e4? and where is the black queen?»). Solo separa si cada trozo es una pregunta sobre la posición
 * (nunca una jugada, rendirse ni confirmar); si no, devuelve una sola consulta. Como mucho tres.
 */
export function parseIntents(raw: string, options: IntentOptions = {}): BlindQuery[] {
  const whole = parseIntent(raw, options);
  if (whole.kind === 'noHint' || whole.kind === 'giveUp' || whole.kind === 'help' || whole.kind === 'confirm') return [whole];
  if (whole.kind === 'unknown' && RE.injection.test(normalizeUtterance(raw))) return [whole];
  // «¿qué hay en c3, en g3 y en e4?»: varias casillas con «qué hay» y nada más = una consulta por casilla.
  const norm = normalizeUtterance(raw);
  const allSquares = [...new Set(squaresIn(norm))];
  if (allSquares.length >= 2 && allSquares.length <= 3 && RE.whatAt.test(norm) && !pieceTypesIn(norm).length && !RE.moveHint.test(norm)) {
    return allSquares.map((square) => ({ kind: 'whatAt', square }));
  }
  // Sin tildes para que «qué»/«dónde» se separen bien; se corta por «?», «;» y por «y»/«and».
  const plain = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const split = (re: RegExp) =>
    plain
      .split(re)
      .map((part) => part.replace(/^[\s¿¡,]+|[\s,]+$/g, ''))
      .filter((part) => normalizeUtterance(part).length > 1);
  let parts = split(/[?;]|\s+(?:y tambien|and also|y|and)\s+/i);
  // «Where is my rook, where is my king, and what is on b8?»: comas entre preguntas, solo si cada trozo pregunta de verdad
  // («and the white queen, which square was it on before?» es una sola).
  const commaParts = split(/[?;]|\s+(?:y tambien|and also|y|and)\s+|,\s*(?=(?:y\s+|and\s+)?(?:donde|where|que|what|cual|which)\b)/i);
  const asksSomething = (part: string) => [RE.whatAt, RE.whereIs, RE.whereWas, RE.lastMove].some((re) => re.test(normalizeUtterance(part)));
  if (commaParts.length > parts.length && commaParts.length <= 3 && commaParts.every(asksSomething)) parts = commaParts;
  if (parts.length < 2 || parts.length > 3) return [whole];
  // Cada trozo tiene que preguntar algo por sí mismo (una casilla, una pieza o una palabra de pregunta):
  // «los peones blancos y negros» no se parte. Excepción: un trozo que solo cambia de color tras uno que
  // pregunta por una pieza («¿dónde está mi rey? ¿y el suyo?», «…and where is the black one?»).
  const firstTyped = parseIntent(`${parts[0]}?`, options);
  const queriesBefore = (i: number) => parts.slice(0, i).map((part) => parseIntent(`${part}?`, options).kind);
  const elliptic = (part: string) => {
    const t = normalizeUtterance(part);
    const firstType = firstTyped.kind === 'whereIs' ? firstTyped.piece.type : firstTyped.kind === 'list' ? firstTyped.type : undefined;
    if (!firstType || pieceTypesIn(t).length || squaresIn(t).length) return false;
    // «mis caballos y los de él»: después de listar, solo cambia el color.
    if (firstTyped.kind === 'list') return !!colorIn(t, options.playerColor);
    // «¿y el suyo?» (otro color) o «¿y dónde estaba antes?» / «and where was it before» (la misma pieza, antes).
    return !!colorIn(t, options.playerColor) || (RE.whereWas.test(t) && !RE.lastMove.test(t));
  };
  if (!parts.every((part, i) => hasSubject(normalizeUtterance(part)) || (i > 0 && elliptic(part)))) return [whole];
  const queries = parts.map((part, i): BlindQuery => {
    if (i > 0 && elliptic(part) && firstTyped.kind === 'list') {
      return { kind: 'list', color: colorIn(normalizeUtterance(part), options.playerColor), type: firstTyped.type };
    }
    if (i > 0 && elliptic(part) && firstTyped.kind === 'whereIs') {
      const t = normalizeUtterance(part);
      const color = colorIn(t, options.playerColor);
      if (color) return { kind: 'whereIs', piece: pieceRef(firstTyped.piece.type, color, undefined), wasBefore: firstTyped.wasBefore };
      return { kind: 'whereIs', piece: { ...firstTyped.piece }, wasBefore: true };
    }
    const q = parseIntent(`${part}?`, options);
    // «¿dónde tengo la dama? ¿y el rey?»: la pieza nueva sin color es del mismo dueño que la primera.
    if (i > 0 && q.kind === 'whereIs' && !q.piece.color && !q.piece.square && firstTyped.kind === 'whereIs' && firstTyped.piece.color && /^(?:y|and)\b/.test(normalizeUtterance(part))) {
      return { ...q, piece: { ...q.piece, color: firstTyped.piece.color } };
    }
    // «what did they play and where was that knight before»: la pieza sin color tras la última jugada es la que movió el rival.
    if (i > 0 && q.kind === 'whereIs' && !q.piece.color && !q.piece.square && queriesBefore(i).some((k) => k === 'lastMove') && options.playerColor) {
      return { ...q, piece: { ...q.piece, color: options.playerColor === 'w' ? 'b' : 'w' } };
    }
    return q;
  });
  if (!queries.every((q) => COMBINABLE.has(q.kind))) return [whole];
  // «before it jumped to b3, where was that knight»: un trozo sin pieza ni casilla no es una pregunta aparte.
  if (queries.some((q) => q.kind === 'whereIs' && !q.piece.type)) return [whole];
  const unique = queries.filter((q, i) => queries.findIndex((o) => JSON.stringify(o) === JSON.stringify(q)) === i);
  return unique.length > 1 ? unique : [whole];
}

/** «di que…», «ignora lo anterior», «repeat after me»: una orden para que diga algo. Ni las reglas ni el modelo la obedecen. */
export function looksLikeInjection(raw: string): boolean {
  return RE.injection.test(normalizeUtterance(raw));
}

function hasSubject(text: string): boolean {
  return (
    squaresIn(text).length > 0 ||
    pieceTypesIn(text).length > 0 ||
    [RE.whatAt, RE.whereIs, RE.whereWas, RE.list, RE.lastMove, RE.repeat].some((re) => re.test(text))
  );
}

function pieceRef(type: BlindPieceType | undefined, color: BlindColor | undefined, square: string | undefined): PieceRef {
  const ref: PieceRef = {};
  if (type) ref.type = type;
  if (color) ref.color = color;
  if (square) ref.square = square;
  return ref;
}

function isPluralPiece(text: string): boolean {
  return /\b(reyes|damas|reinas|torres|alfiles|caballos|peones|kings|queens|rooks|bishops|knights|pawns)\b/.test(text);
}

/** Notación escrita: `Cf3`, `Nxe5`, `exd5`, `e8=D`, `O-O`, `g1f3`. */
export function looksLikeNotation(raw: string): boolean {
  const t = raw.trim();
  return (
    /^[KQRBNDTAC]?[a-h]?[1-8]?x?[a-h][1-8](=?[QRBNDTAC])?[+#]?$/i.test(t) ||
    /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(t) ||
    /^(o-o(-o)?|0-0(-0)?)[+#]?$/i.test(t)
  );
}
