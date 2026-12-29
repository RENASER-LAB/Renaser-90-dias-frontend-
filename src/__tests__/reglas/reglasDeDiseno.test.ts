import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Reglas de diseño de AGENTS.md que eran solo texto, vueltas chequeos (#231, regla 10: una corrección que se repite se
 * vuelve prueba).
 *
 * - §2 «Un solo scroll por pantalla»: ningún scroll vertical dentro de otro, y ningún scroll con `maxHeight` fijo.
 * - §2 «Márgenes con `useResponsive()`»: el contenido del scroll principal de una pantalla no escribe su margen a mano.
 * - §6 «El gesto de volver del sistema»: todo `Modal` declara `onRequestClose` y toda subpantalla que recibe un «volver»
 *   lo engancha con `useSystemBackHandler`.
 *
 * Se lee el código fuente (sin comentarios) y se buscan las etiquetas JSX con su texto completo. Cada chequeo se definió
 * para no dar falsos positivos en el árbol del 2026-12-02; lo que ya incumplía ese día está en `excepcionesDeDiseno.json`,
 * con su motivo, y esa lista solo se achica.
 */

const RAIZ = path.resolve(__dirname, '..', '..', '..');
const EXC = JSON.parse(fs.readFileSync(path.join(__dirname, 'excepcionesDeDiseno.json'), 'utf8')) as Record<
  string,
  { archivos: string[] }
>;
const rel = (p: string) => path.relative(RAIZ, p).split(path.sep).join('/');

function archivosTsx(dir: string): string[] {
  const out: string[] = [];
  const pila = [path.join(RAIZ, dir)];
  while (pila.length) {
    const d = pila.pop()!;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== '__tests__' && e.name !== 'node_modules') pila.push(p);
      } else if (/\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name)) out.push(p);
    }
  }
  return out.sort();
}

/** El código sin comentarios, con los saltos de línea en su lugar (para dar el número de línea). */
export const sinComentarios = (t: string) =>
  t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

export interface Etiqueta {
  nombre: string;
  cierra: boolean;
  autocierre: boolean;
  /** La etiqueta de apertura entera, de `<` a `>` (con sus props). Vacío en las de cierre. */
  texto: string;
  linea: number;
}

/**
 * Las etiquetas JSX `<Nombre …>`, `<Nombre … />` y `</Nombre>` de los nombres pedidos, en orden. Un genérico de TypeScript
 * (`useRef<ScrollView>`) no cuenta: va pegado a un identificador.
 */
export function etiquetas(codigo: string, nombres: readonly string[]): Etiqueta[] {
  const re = new RegExp(`<(/?)(${nombres.join('|')})(?=[\\s/>])`, 'g');
  const out: Etiqueta[] = [];
  const linea = (pos: number) => codigo.slice(0, pos).split('\n').length;
  let m: RegExpExecArray | null;
  while ((m = re.exec(codigo))) {
    if (m.index > 0 && /[\w.$]/.test(codigo[m.index - 1])) continue;
    if (m[1]) {
      out.push({ nombre: m[2], cierra: true, autocierre: false, texto: '', linea: linea(m.index) });
      continue;
    }
    let i = re.lastIndex;
    let llaves = 0;
    for (; i < codigo.length; i++) {
      const c = codigo[i];
      if (c === '{') llaves++;
      else if (c === '}') llaves--;
      else if (c === '>' && llaves === 0) break;
    }
    const texto = codigo.slice(m.index, i + 1);
    out.push({ nombre: m[2], cierra: false, autocierre: /\/\s*>$/.test(texto), texto, linea: linea(m.index) });
  }
  return out;
}

/** El valor de una prop en el texto de una etiqueta: lo de adentro de `{…}` (con llaves anidadas) o de las comillas. */
export function valorDeProp(texto: string, prop: string): string | null {
  const m = new RegExp(`(?:^|\\s)${prop}\\s*=\\s*([{"'])`).exec(texto);
  if (!m) return null;
  const inicio = m.index + m[0].length;
  if (m[1] !== '{') return texto.slice(inicio, texto.indexOf(m[1], inicio));
  let llaves = 1;
  for (let i = inicio; i < texto.length; i++) {
    if (texto[i] === '{') llaves++;
    else if (texto[i] === '}' && --llaves === 0) return texto.slice(inicio, i);
  }
  return texto.slice(inicio);
}

const SCROLLS = ['ScrollView', 'FlatList', 'SectionList', 'KeyboardAwareScrollView', 'ScrollBajoLaBarra', 'FlatListBajoLaBarra'] as const;
/** Abren otra ventana: un scroll adentro no está «dentro» del scroll de la pantalla. */
const VENTANAS = ['Modal', 'ModalConZonaSegura', 'HojaDesdeAbajo'] as const;
const esScroll = (n: string) => (SCROLLS as readonly string[]).includes(n);
const esVentana = (n: string) => (VENTANAS as readonly string[]).includes(n);

/** Un scroll es vertical salvo que diga `horizontal` (o `horizontal={algo}` que no sea `false`). */
function esVertical(e: Etiqueta): boolean {
  const m = /(?:^|\s)horizontal(?=[\s/>=])(\s*=\s*\{\s*([^}]*?)\s*\})?/.exec(e.texto);
  return !m || m[2] === 'false';
}

/** Las claves de `StyleSheet` (o de cualquier objeto) cuyo bloque escribe `prop: <número distinto de 0>`. */
function clavesConNumero(codigo: string, prop: string): Set<string> {
  const re = new RegExp(`(\\w+)\\s*:\\s*\\{[^{}]*\\b${prop}\\s*:\\s*[1-9]`, 'g');
  return new Set([...codigo.matchAll(re)].map(m => m[1]));
}

const usaClave = (valor: string, claves: Set<string>) =>
  [...valor.matchAll(/\b(?:styles|estilos|s|e|st)\.(\w+)/g)].some(m => claves.has(m[1]));

interface ScrollEnContexto {
  etiqueta: Etiqueta;
  vertical: boolean;
  /** Está dentro de un `Modal`, `ModalConZonaSegura` u `HojaDesdeAbajo` del mismo archivo. */
  enVentana: boolean;
  /** El scroll vertical que lo envuelve en el mismo archivo y la misma ventana, si hay. */
  dentroDe: Etiqueta | null;
}

/** Cada scroll del archivo con su contexto de anidamiento. */
export function scrollsDe(codigo: string): ScrollEnContexto[] {
  const pila: { e: Etiqueta; vertical: boolean }[] = [];
  const out: ScrollEnContexto[] = [];
  for (const e of etiquetas(codigo, [...SCROLLS, ...VENTANAS])) {
    if (e.cierra) {
      for (let k = pila.length - 1; k >= 0; k--) {
        if (pila[k].e.nombre === e.nombre) {
          pila.splice(k);
          break;
        }
      }
      continue;
    }
    const vertical = esScroll(e.nombre) && esVertical(e);
    if (esScroll(e.nombre)) {
      let dentroDe: Etiqueta | null = null;
      for (let k = pila.length - 1; k >= 0; k--) {
        if (esVentana(pila[k].e.nombre)) break;
        if (pila[k].vertical) {
          dentroDe = pila[k].e;
          break;
        }
      }
      out.push({ etiqueta: e, vertical, enVentana: pila.some(p => esVentana(p.e.nombre)), dentroDe });
    }
    if (!e.autocierre) pila.push({ e, vertical });
  }
  return out;
}

/** §2: un scroll vertical dentro de otro (fuera de una ventana aparte). */
export function scrollsAnidados(codigo: string): string[] {
  return scrollsDe(codigo)
    .filter(s => s.vertical && s.dentroDe)
    .map(s => `línea ${s.etiqueta.linea}: <${s.etiqueta.nombre}> dentro del <${s.dentroDe!.nombre}> de la línea ${s.dentroDe!.linea}`);
}

/** §2: un scroll vertical de la pantalla (no de un modal) con `maxHeight` numérico, en línea o en sus estilos. */
export function scrollsConMaxHeightFijo(codigo: string): string[] {
  const claves = clavesConNumero(codigo, 'maxHeight');
  return scrollsDe(codigo)
    .filter(s => s.vertical && !s.enVentana)
    .filter(s => {
      const estilo = valorDeProp(s.etiqueta.texto, 'style') ?? '';
      return /\bmaxHeight\s*:\s*[1-9]/.test(estilo) || usaClave(estilo, claves);
    })
    .map(s => `línea ${s.etiqueta.linea}: <${s.etiqueta.nombre}> con maxHeight fijo`);
}

/**
 * §2: el contenido del scroll vertical de la pantalla (no de un modal) escribe `paddingHorizontal: <número>` (en línea o en
 * sus estilos) y no lo pisa con el `horizontalPadding` de `useResponsive`.
 */
export function margenesAMano(codigo: string): string[] {
  const claves = clavesConNumero(codigo, 'paddingHorizontal');
  return scrollsDe(codigo)
    .filter(s => s.vertical && !s.enVentana)
    .filter(s => {
      const contenido = valorDeProp(s.etiqueta.texto, 'contentContainerStyle');
      if (!contenido || /\bhorizontalPadding\b/.test(contenido)) return false;
      return /\bpaddingHorizontal\s*:\s*[1-9]/.test(contenido) || usaClave(contenido, claves);
    })
    .map(s => `línea ${s.etiqueta.linea}: contentContainerStyle con paddingHorizontal fijo`);
}

/** §6: un `<Modal>` o `<ModalConZonaSegura>` sin `onRequestClose` (en Android es lo que recibe el gesto de volver). */
export function modalesSinVolver(codigo: string): string[] {
  return etiquetas(codigo, ['Modal', 'ModalConZonaSegura'])
    .filter(e => !e.cierra && !/\bonRequestClose\b/.test(e.texto) && !/\{\s*\.\.\./.test(e.texto))
    .map(e => `línea ${e.linea}: <${e.nombre}> sin onRequestClose`);
}

/** Las props con que una pantalla recibe su «volver». */
const PROP_DE_VOLVER = /\b(onVolver|onBack|onClose|onCerrar|alVolver|alCerrar|onSalir|onRegresar)\??\s*:/;
const llamaAlGancho = (codigo: string) => /\buseSystemBackHandler\s*\(/.test(codigo);
/** Los componentes que define un archivo (funciones o constantes con mayúscula inicial). */
const componentesDe = (codigo: string) =>
  [...codigo.matchAll(/(?:function\s+([A-Z]\w*)|const\s+([A-Z]\w*)\s*[:=])/g)].map(m => m[1] ?? m[2]);
const dibujaAlguno = (codigo: string, nombres: Set<string>) =>
  [...codigo.matchAll(/<([A-Z]\w*)(?=[\s/>])/g)].some(m => nombres.has(m[1]));

/**
 * Los componentes que enganchan el volver del sistema: los de los archivos que llaman `useSystemBackHandler`, y (hasta
 * que no cambie nada) los de los archivos que dibujan alguno de ellos. Así cuenta el marco compartido (`MarcoDelLider`,
 * `FichaDePersona`…) y la pantalla que solo reparte (`LiderMentoresScreen`). `HojaDesdeAbajo` no cuenta: engancha el
 * volver de la hoja, no el de la pantalla.
 */
export function componentesConVolver(textos: Map<string, string>): Set<string> {
  const con = new Set<string>();
  for (const t of textos.values()) if (llamaAlGancho(t)) componentesDe(t).forEach(n => con.add(n));
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (const t of textos.values()) {
      if (!dibujaAlguno(t, con)) continue;
      for (const n of componentesDe(t)) {
        if (!con.has(n)) {
          con.add(n);
          cambio = true;
        }
      }
    }
  }
  return con;
}

/** §6: una pantalla que recibe un «volver» y no lo engancha al gesto del sistema (ni directo ni por un componente). */
export function subpantallaSinVolver(codigo: string, conVolver: Set<string>): boolean {
  return PROP_DE_VOLVER.test(codigo) && !llamaAlGancho(codigo) && !dibujaAlguno(codigo, conVolver);
}

// ---------------------------------------------------------------------------------------------------------------------

const TODOS = archivosTsx('src');
const CODIGO = new Map(TODOS.map(f => [rel(f), sinComentarios(fs.readFileSync(f, 'utf8'))]));
/** Las pantallas: los `.tsx` de `src/screens/` (los cinco tabs y el login) y de cada `src/features/*\/screens/`. */
const PANTALLAS = [...CODIGO.keys()].filter(f => /(^|\/)screens\//.test(f));

function infractores(universo: string[], excepcion: string, chequeo: (codigo: string) => string[]): string[] {
  const permitidos = EXC[excepcion].archivos;
  return universo
    .filter(f => !permitidos.includes(f))
    .flatMap(f => chequeo(CODIGO.get(f)!).map(d => `${f} ${d}`));
}

describe('§2 un solo scroll por pantalla (#231)', () => {
  it('el universo no está vacío (si esto falla, la búsqueda de etiquetas se rompió y lo demás no prueba nada)', () => {
    const scrolls = [...CODIGO.values()].flatMap(scrollsDe);
    expect(scrolls.length).toBeGreaterThan(150);
    expect(PANTALLAS.length).toBeGreaterThan(80);
  });

  it('ningún scroll vertical va dentro de otro scroll vertical del mismo archivo (fuera de un Modal u hoja)', () => {
    // Si falla: deja un solo ScrollView/FlatList vertical por pantalla. Lo de adentro pasa a ser filas del de afuera
    // (o una lista horizontal), o se abre en una hoja (HojaDesdeAbajo). AGENTS.md §2.
    expect(infractores([...CODIGO.keys()], 'scrollAnidado', scrollsAnidados)).toEqual([]);
  });

  it('ningún scroll vertical de una pantalla lleva maxHeight fijo', () => {
    // Si falla: quita el maxHeight y deja que el scroll de la pantalla lleve el contenido, con
    // contentContainerStyle={{ flexGrow: 1, paddingBottom: 36 }}. Si de verdad es una ventana, ábrela en una hoja.
    expect(infractores([...CODIGO.keys()], 'scrollConMaxHeightFijo', scrollsConMaxHeightFijo)).toEqual([]);
  });

  it('la guarda reconoce el anidado y deja pasar lo que no lo es', () => {
    expect(scrollsAnidados('<ScrollView>\n<View>\n<FlatList data={x} />\n</View>\n</ScrollView>')).toHaveLength(1);
    expect(scrollsAnidados('<ScrollView>\n<ScrollView horizontal>\n</ScrollView>\n</ScrollView>')).toEqual([]);
    expect(scrollsAnidados('<ScrollView>\n<ScrollView horizontal={false}>\n</ScrollView>\n</ScrollView>')).toHaveLength(1);
    expect(scrollsAnidados('<ScrollView>\n<Modal visible>\n<ScrollView>\n</ScrollView>\n</Modal>\n</ScrollView>')).toEqual([]);
    expect(scrollsAnidados('<ScrollView>\n</ScrollView>\n<FlatList data={x} />')).toEqual([]);
    expect(scrollsAnidados('const r = useRef<ScrollView>(null);\n<ScrollView>\n</ScrollView>')).toEqual([]);
    expect(scrollsConMaxHeightFijo('<ScrollView style={{ maxHeight: 300 }}>\n</ScrollView>')).toHaveLength(1);
    expect(scrollsConMaxHeightFijo('<ScrollView style={styles.caja}>\n</ScrollView>\nconst styles = StyleSheet.create({ caja: { maxHeight: 240 } });')).toHaveLength(1);
    expect(scrollsConMaxHeightFijo('<ScrollView style={{ maxHeight: alto * 0.5 }}>\n</ScrollView>')).toEqual([]);
    expect(scrollsConMaxHeightFijo('<HojaDesdeAbajo>\n<ScrollView style={{ maxHeight: 300 }}>\n</ScrollView>\n</HojaDesdeAbajo>')).toEqual([]);
  });
});

describe('§2 márgenes con useResponsive (#231)', () => {
  it('el contenido del scroll de una pantalla no escribe su paddingHorizontal a mano', () => {
    // Si falla: toma el margen de useResponsive() y pásalo al contentContainerStyle:
    //   const { horizontalPadding } = useResponsive();
    //   contentContainerStyle={[styles.contenido, { paddingHorizontal: horizontalPadding }]}
    // (14 / 18 / 32 según el ancho, AGENTS.md §2). Quita el paddingHorizontal del estilo.
    expect(infractores(PANTALLAS, 'margenesAMano', margenesAMano)).toEqual([]);
  });

  it('la guarda reconoce el margen a mano y deja pasar el de useResponsive', () => {
    expect(margenesAMano('<ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>\n</ScrollView>')).toHaveLength(1);
    expect(margenesAMano('<FlatList contentContainerStyle={[styles.c, x]} />\nconst styles = StyleSheet.create({ c: { paddingHorizontal: 16 } });')).toHaveLength(1);
    expect(margenesAMano('<ScrollView contentContainerStyle={[styles.c, { paddingHorizontal: horizontalPadding }]}>\n</ScrollView>\nconst styles = { c: { paddingHorizontal: 16 } };')).toEqual([]);
    expect(margenesAMano('<ScrollView contentContainerStyle={{ paddingHorizontal: 0 }}>\n</ScrollView>')).toEqual([]);
    expect(margenesAMano('<FlatList horizontal contentContainerStyle={{ paddingHorizontal: 16 }} />')).toEqual([]);
    expect(margenesAMano('<Modal>\n<ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>\n</ScrollView>\n</Modal>')).toEqual([]);
  });
});

describe('§6 el gesto de volver del sistema (#231)', () => {
  const conVolver = componentesConVolver(CODIGO);

  it('todo Modal declara onRequestClose (en Android es lo que recibe el gesto de volver)', () => {
    // Si falla: agrega onRequestClose={cerrar} al <Modal>: cierra el modal (o vuelve al paso anterior). Sin él, en
    // Android el gesto de volver no hace nada con el modal abierto. AGENTS.md §6.
    const universo = [...CODIGO.keys()].filter(f => !f.endsWith('/ModalConZonaSegura.tsx'));
    expect(infractores(universo, 'modalSinVolver', modalesSinVolver)).toEqual([]);
  });

  it('toda pantalla que recibe un «volver» (onVolver, onBack, onClose…) lo engancha con useSystemBackHandler', () => {
    // Si falla: en la pantalla, useSystemBackHandler(() => { onVolver(); return true; }); (o dibújala dentro de un marco
    // que ya lo hace, como MarcoDelLider). Sin eso el gesto de volver minimiza la app desde una subpantalla. AGENTS.md §6.
    const permitidos = EXC.subpantallaSinVolver.archivos;
    const malas = PANTALLAS.filter(f => !permitidos.includes(f)).filter(f => subpantallaSinVolver(CODIGO.get(f)!, conVolver));
    expect(malas).toEqual([]);
  });

  it('el universo de subpantallas no está vacío y el marco compartido cuenta', () => {
    const conProp = PANTALLAS.filter(f => PROP_DE_VOLVER.test(CODIGO.get(f)!));
    expect(conProp.length).toBeGreaterThan(60);
    expect(conVolver.has('MarcoDelLider')).toBe(true);
    expect(conVolver.has('LiderMentoresScreen')).toBe(true);
    expect(conVolver.has('HojaDesdeAbajo')).toBe(false);
  });

  it('la guarda reconoce el caso y deja pasar el arreglo', () => {
    const marco = new Set(['MarcoDelLider']);
    expect(subpantallaSinVolver('function X({ onVolver }: { onVolver: () => void }) {\nreturn <View />;\n}', marco)).toBe(true);
    expect(subpantallaSinVolver('function X({ onVolver }: { onVolver: () => void }) {\nuseSystemBackHandler(() => { onVolver(); return true; });\n}', marco)).toBe(false);
    expect(subpantallaSinVolver('function X({ onVolver }: { onVolver: () => void }) {\nreturn <MarcoDelLider onVolver={onVolver} />;\n}', marco)).toBe(false);
    expect(subpantallaSinVolver('function HoyScreen() {\nreturn <View />;\n}', marco)).toBe(false);
    expect(modalesSinVolver('<Modal visible transparent>\n</Modal>')).toHaveLength(1);
    expect(modalesSinVolver('<ModalConZonaSegura visible onRequestClose={cerrar}>\n</ModalConZonaSegura>')).toEqual([]);
    expect(modalesSinVolver('const r = useRef<Modal>(null);')).toEqual([]);
  });
});

describe('excepcionesDeDiseno.json', () => {
  const casos: [string, (codigo: string) => boolean][] = [
    ['margenesAMano', c => margenesAMano(c).length > 0],
    ['scrollAnidado', c => scrollsAnidados(c).length > 0],
    ['scrollConMaxHeightFijo', c => scrollsConMaxHeightFijo(c).length > 0],
    ['modalSinVolver', c => modalesSinVolver(c).length > 0],
  ];

  it.each(casos)('las excepciones de %s siguen incumpliendo (si arreglaste una, bórrala de la lista)', (clave, incumple) => {
    const sobran = EXC[clave].archivos.filter(a => !CODIGO.has(a) || !incumple(CODIGO.get(a)!));
    expect(sobran).toEqual([]);
  });

  it('las excepciones de subpantallaSinVolver siguen incumpliendo (si arreglaste una, bórrala de la lista)', () => {
    const conVolver = componentesConVolver(CODIGO);
    const sobran = EXC.subpantallaSinVolver.archivos.filter(a => !CODIGO.has(a) || !subpantallaSinVolver(CODIGO.get(a)!, conVolver));
    expect(sobran).toEqual([]);
  });
});
