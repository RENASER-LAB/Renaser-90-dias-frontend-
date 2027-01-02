/**
 * El motor de SER (spec 067): resortes que llevan cada parte a donde dice el gesto y una función que dobla el dibujo con esa pose. No sabe
 * de pantallas: devuelve figuras, y las pinta Skia en el teléfono (`SerVivo.tsx`), SVG en la web (`SerVivo.web.tsx`) o una foto fija
 * (`SerQuieto.tsx`). Corre entero en el hilo de la interfaz.
 *
 * OJO CON EL ORDEN: una función `'worklet'` copia al compilarse las que usa; cada ayudante va ANTES de quien lo llama (como `OrbeDePuntos`).
 */
import { COLOR, SER, type Trazo } from './dibujoDeSer';
import { DESCANSO_MS, GUIONES, REPOSO, type Canal, type GestoDeAureo, type Guion, type Pose } from './gestosDeSer';

/** Rigidez y freno de cada parte. */
const RESORTES: Record<Canal, readonly [number, number]> = {
  x: [90, 15], y: [60, 14], rot: [120, 13], lean: [95, 13], sq: [260, 15], turn: [110, 17], nod: [190, 18], ali: [150, 13], ald: [150, 13], cola: [90, 9],
  lidI: [900, 52], lidD: [900, 52], tilt: [200, 24], px: [420, 36], py: [420, 36], pico: [900, 44], feI: [900, 55], feD: [900, 55],
};
const CANALES = Object.keys(RESORTES) as Canal[];
/** Paso fijo: el movimiento es igual a 60 que a 120 cuadros por segundo. */
const PASO_S = 1 / 120;
/** Tras una pausa o un tirón se avanza a lo sumo esto. */
const TIRON_S = 0.1;
const GRAVEDAD = 2700;
const VIDA_DE_LA_CHISPA_S = 1.15;
const ALTO_AL_LLEGAR = -70;

interface Lastre {
  /** Lo que cuelga y llega tarde: el copete de lado, el copete de alto, la punta de cada ala y la cola. */
  lado: number;
  alto: number;
  ali: number;
  ald: number;
  cola: number;
}
interface Chispa {
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  vg: number;
  t: number;
  largo: number;
  color: number;
}
export interface EstadoDeSer {
  pose: Pose;
  vel: Pose;
  meta: Pose;
  lastre: Lastre;
  velLastre: Lastre;
  gesto: GestoDeAureo;
  t: number;
  /** Milisegundo del gesto y el momento que sigue. */
  ms: number;
  sigue: number;
  descansa: boolean;
  saltando: boolean;
  chispas: Chispa[];
  resto: number;
  parpadeo: number;
  cerrar: number;
  mirada: number;
  vuelve: number;
  silaba: number;
  azar: number;
}
/** Una figura lista para pintar. `borde`: se traza con ese grosor en vez de rellenarse. `dentro`: solo se ve dentro de ese otro trazo. */
export interface Figura {
  color: number;
  trazo: Trazo;
  borde?: number;
  dentro?: Trazo;
}

function limitar(v: number, a: number, b: number): number {
  'worklet';
  return v < a ? a : v > b ? b : v;
}

/** Azar propio y con semilla: los dos hilos y las pruebas dan lo mismo. */
function alAzar(e: EstadoDeSer): number {
  'worklet';
  e.azar = (e.azar * 48271) % 2147483647;
  return e.azar / 2147483647;
}

function empezarGuion(e: EstadoDeSer): void {
  'worklet';
  e.ms = 0;
  e.sigue = 0;
  e.silaba = 0;
  e.descansa = false;
  e.vuelve = 0;
  Object.assign(e.meta, REPOSO);
}

export function pedirGesto(e: EstadoDeSer, gesto: GestoDeAureo): void {
  'worklet';
  e.gesto = gesto;
  empezarGuion(e);
  if (GUIONES[gesto].enElAire) {
    e.pose.y = ALTO_AL_LLEGAR;
    e.vel.y = 0;
  }
}

export function crearSer(gesto: GestoDeAureo = 'reposo', semilla = 7): EstadoDeSer {
  'worklet';
  const cero = { x: 0, y: 0, rot: 0, lean: 0, sq: 0, turn: 0, nod: 0, ali: 0, ald: 0, cola: 0, lidI: 0, lidD: 0, tilt: 0, px: 0, py: 0, pico: 0, feI: 0, feD: 0 };
  const e: EstadoDeSer = {
    pose: { ...REPOSO }, vel: cero, meta: { ...REPOSO },
    lastre: { lado: 0, alto: 0, ali: 0, ald: 0, cola: 0 }, velLastre: { lado: 0, alto: 0, ali: 0, ald: 0, cola: 0 },
    gesto, t: 0, ms: 0, sigue: 0, descansa: false, saltando: false, chispas: [], resto: 0, parpadeo: 1.8, cerrar: 0, mirada: 2.4, vuelve: 0, silaba: 0,
    azar: semilla,
  };
  pedirGesto(e, gesto);
  return e;
}

function soltarChispas(e: EstadoDeSer): void {
  'worklet';
  const colores = [COLOR.fuego, COLOR.luz, COLOR.agua, COLOR.oro];
  for (let i = 0; i < 12; i++) {
    const a = ((-165 + i * 13.6) * Math.PI) / 180;
    const fuerza = 480 + alAzar(e) * 300;
    e.chispas.push({
      x: SER.centro + Math.cos(a) * 300, y: 380 + Math.sin(a) * 250, vx: Math.cos(a) * fuerza, vy: Math.sin(a) * fuerza,
      giro: a + Math.PI, vg: (alAzar(e) - 0.5) * 4.5, t: 0, largo: 52 + alAzar(e) * 34, color: colores[i % 4],
    });
  }
}

/** El pico de quien habla: sílabas de distinto largo y abertura, con pausas; las fuertes llevan un golpe de cabeza. */
function hablar(e: EstadoDeSer): void {
  'worklet';
  if (e.ms < e.silaba) return;
  const pausa = alAzar(e) < 0.16;
  const fuerza = alAzar(e);
  e.meta.pico = pausa ? 0.02 : e.meta.pico > 0.35 ? 0.08 + fuerza * 0.14 : 0.5 + fuerza * 0.5;
  e.silaba = e.ms + (pausa ? 210 : 62 + fuerza * 58);
  const fuerte = e.meta.pico > 0.85;
  e.meta.nod = fuerte ? 0.55 : -0.05;
  if (fuerte) e.vel.sq += 0.25;
}

function actuar(e: EstadoDeSer, guion: Guion): void {
  'worklet';
  e.ms += PASO_S * 1000;
  while (e.sigue < guion.momentos.length && guion.momentos[e.sigue].en <= e.ms) {
    const m = guion.momentos[e.sigue++];
    if (m.a) Object.assign(e.meta, m.a);
    if (m.salto !== undefined) {
      e.saltando = true;
      e.vel.y = -m.salto;
      if (m.salto > 0) e.vel.sq += 1.1;
    }
    if (m.chispas) soltarChispas(e);
  }
  if (guion.voz) hablar(e);
  if (e.ms < guion.dura) return;
  if (guion.vuelveA === undefined) {
    empezarGuion(e);
    e.descansa = true;
    return;
  }
  e.ms = guion.vuelveA;
  e.silaba = 0;
  e.sigue = 0;
  while (e.sigue < guion.momentos.length && guion.momentos[e.sigue].en < e.ms) e.sigue++;
}

/** En reposo respira, mira a un lado, acomoda las alas o cambia el peso. */
function estarEnReposo(e: EstadoDeSer): void {
  'worklet';
  e.meta.sq = Math.sin(e.t * 2.1) * 0.011;
  e.mirada -= PASO_S;
  if (e.mirada < 0) {
    const que = alAzar(e);
    if (que < 0.5) {
      const lado = alAzar(e) < 0.5 ? -1 : 1;
      e.meta.px = lado * 0.75;
      e.meta.turn = lado * 0.4;
      e.meta.lean = lado * 0.04;
      e.vuelve = 0.9 + alAzar(e);
    } else if (que < 0.75) {
      e.vel.ali += 260;
      e.vel.ald += 260;
      e.vel.sq += 0.5;
    } else {
      e.meta.lean = (alAzar(e) - 0.5) * 0.14;
      e.vuelve = 1.3;
    }
    e.mirada = 2.6 + alAzar(e) * 2.6;
  }
  if (e.vuelve > 0) {
    e.vuelve -= PASO_S;
    if (e.vuelve <= 0) {
      e.meta.px = 0;
      e.meta.turn = 0;
      e.meta.lean = 0;
    }
  }
}

function parpadear(e: EstadoDeSer): void {
  'worklet';
  e.parpadeo -= PASO_S;
  if (e.parpadeo < 0) {
    e.cerrar = 0.09;
    e.parpadeo = alAzar(e) < 0.18 ? 0.24 : 2 + alAzar(e) * 3;
  }
  if (e.cerrar > 0) e.cerrar -= PASO_S;
}

function colgar(e: EstadoDeSer, parte: keyof Lastre, meta: number, rigidez: number, freno: number): void {
  'worklet';
  e.velLastre[parte] += ((meta - e.lastre[parte]) * rigidez - e.velLastre[parte] * freno) * PASO_S;
  e.lastre[parte] += e.velLastre[parte] * PASO_S;
}

function darUnPaso(e: EstadoDeSer): void {
  'worklet';
  const { pose, vel, meta } = e;
  e.t += PASO_S;
  const guion = GUIONES[e.gesto];
  if (e.descansa) {
    e.ms += PASO_S * 1000;
    if (e.ms >= DESCANSO_MS && e.gesto !== 'llega') empezarGuion(e);
  }
  if (e.gesto === 'reposo' || e.descansa) estarEnReposo(e);
  else actuar(e, guion);
  parpadear(e);
  const volando = !!guion.enElAire && !e.descansa && !e.saltando && e.ms < 560;
  for (let i = 0; i < CANALES.length; i++) {
    const k = CANALES[i];
    if (k === 'y' && e.saltando) continue;
    let a = meta[k];
    if (k === 'y' && volando) a = ALTO_AL_LLEGAR;
    if ((k === 'lidI' || k === 'lidD') && e.cerrar > 0) a = 1.02;
    if (k === 'sq' && e.saltando) a += limitar(Math.abs(vel.y) / 8000, 0, 0.09);
    vel[k] += ((a - pose[k]) * RESORTES[k][0] - vel[k] * RESORTES[k][1]) * PASO_S;
    pose[k] += vel[k] * PASO_S;
  }
  if (e.saltando) {
    vel.y += GRAVEDAD * PASO_S;
    pose.y += vel.y * PASO_S;
    if (pose.y >= 0 && vel.y > 0) {
      e.saltando = false;
      vel.sq -= vel.y * 0.0042;
      pose.y = 0;
      vel.y = 0;
    }
  }
  const deLado = vel.lean * 0.9 + vel.rot * 0.016 + vel.x * 0.0016 + vel.turn * 0.12;
  colgar(e, 'lado', limitar(-deLado * 0.55, -1.3, 1.3), 130, 9);
  colgar(e, 'alto', limitar(vel.y * -0.00042 + vel.sq * 0.11, -0.6, 0.6), 150, 10);
  colgar(e, 'ali', limitar(-vel.ali * 0.045, -34, 34), 210, 13);
  colgar(e, 'ald', limitar(-vel.ald * 0.045, -34, 34), 210, 13);
  colgar(e, 'cola', limitar(-deLado * 22 - vel.y * 0.018 - vel.sq * 7, -34, 34), 80, 7);
  for (let i = e.chispas.length - 1; i >= 0; i--) {
    const c = e.chispas[i];
    c.t += PASO_S;
    c.vy += 1500 * PASO_S;
    c.vx *= 1 - 1.3 * PASO_S;
    c.x += c.vx * PASO_S;
    c.y += c.vy * PASO_S;
    c.giro += c.vg * PASO_S;
    if (c.t > VIDA_DE_LA_CHISPA_S) e.chispas.splice(i, 1);
  }
}

export function avanzarSer(e: EstadoDeSer, segundos: number): void {
  'worklet';
  e.resto += limitar(segundos, 0, TIRON_S);
  while (e.resto >= PASO_S) {
    darUnPaso(e);
    e.resto -= PASO_S;
  }
}

type Mover = (x: number, y: number) => readonly [number, number];

function mover(trazo: Trazo, f: Mover): Trazo {
  'worklet';
  const sale: Trazo = [];
  let i = 0;
  while (i < trazo.length) {
    const orden = trazo[i++];
    sale.push(orden);
    const puntos = orden === 0 ? 1 : orden === 1 ? 3 : 0;
    for (let n = 0; n < puntos; n++) {
      const p = f(trazo[i], trazo[i + 1]);
      sale.push(p[0], p[1]);
      i += 2;
    }
  }
  return sale;
}

const K = 0.5523;
function elipse(x: number, y: number, a: number, b: number): Trazo {
  'worklet';
  return [0, x - a, y, 1, x - a, y - b * K, x - a * K, y - b, x, y - b, 1, x + a * K, y - b, x + a, y - b * K, x + a, y, 1, x + a, y + b * K, x + a * K, y + b, x, y + b, 1, x - a * K, y + b, x - a, y + b * K, x - a, y, 2];
}

/** La parte de abajo del pico: una copa que se hace más redonda al abrirse. */
function copa(x: number, a: number, arriba: number, abajo: number, abre: number): Trazo {
  'worklet';
  const r = 0.22 + abre * 0.4;
  const q = 0.72 + abre * 0.16;
  const m = arriba + (abajo - arriba) * 0.72;
  return [0, x - a, arriba, 1, x - a * q, m, x - a * r, abajo, x, abajo, 1, x + a * r, abajo, x + a * q, m, x + a, arriba, 2];
}

function ojo(e: EstadoDeSer, i: number, mapa: (x: number, y: number, fondo: number) => readonly [number, number], sale: Figura[]): void {
  'worklet';
  const { pose } = e;
  const [x, y, a, b, dentro] = SER.ojos[i];
  const lado = i === 0 ? 1 : -1;
  const feliz = limitar(i === 0 ? pose.feI : pose.feD, 0, 1);
  const baja = limitar(i === 0 ? pose.lidI : pose.lidD, 0, 1);
  const F: Mover = (X, Y) => mapa(X, Y, 0.95);
  if (feliz > 0.55) {
    const s = limitar((feliz - 0.3) / 0.7, 0, 1);
    sale.push({ color: COLOR.tinta, borde: 17, trazo: mover([0, x - a * 0.72, y + 16, 1, x - a * 0.5, y - 38 * s, x + a * 0.5, y - 38 * s, x + a * 0.72, y + 16], F) });
    return;
  }
  const abre = limitar(1 + (0.1 - baja) * 0.35, 0.9, 1.07);
  const blanco = mover(elipse(x, y + b * feliz * 0.3, a * abre, Math.max(b * (1 - feliz * 1.1) * abre, 8)), F);
  const ux = x + dentro + pose.px * a * 0.34;
  const uy = y + 2 + pose.py * b * 0.3;
  const [pa, pb] = SER.pupila;
  const P: Mover = (X, Y) => mapa(X, Y, 1.15);
  const filo = y - b * 1.06 + b * 2.1 * baja;
  const ladeo = pose.tilt * 26 * lado - 5 * lado;
  const curva = 14 - baja * 34;
  const parpado = mover(
    [0, x - a * 1.3, y - b * 1.6, 1, x, y - b * 1.6, x, y - b * 1.6, x + a * 1.3, y - b * 1.6, 1, x + a * 1.3, y - b, x + a * 1.3, filo, x + a * 1.3, filo + ladeo,
      1, x + a * 0.6, filo - curva + ladeo * 0.5, x - a * 0.6, filo - curva - ladeo * 0.5, x - a * 1.3, filo - ladeo, 2],
    F,
  );
  sale.push(
    { color: COLOR.blanco, trazo: blanco },
    { color: COLOR.tinta, trazo: mover(elipse(ux, uy, pa, pb), P), dentro: blanco },
    { color: COLOR.blanco, trazo: mover(elipse(ux + pa * 0.34, uy - pb * 0.42, pa * 0.33, pa * 0.33), P), dentro: blanco },
    { color: COLOR.oro, trazo: parpado, dentro: blanco },
    { color: COLOR.tinta, trazo: parpado, borde: 11, dentro: blanco },
  );
}

/** El dibujo entero con la pose de este instante, de atrás hacia adelante, en el lienzo de 1000 × 1000. */
export function dibujarSer(e: EstadoDeSer, navidad: boolean): Figura[] {
  'worklet';
  const { pose, lastre, t } = e;
  const sale: Figura[] = [];
  const estira = 1 + pose.sq;
  const ancho = 1 / estira;
  const giro = (pose.rot * Math.PI) / 180;
  const C = Math.cos(giro);
  const S = Math.sin(giro);

  // Cada punto del cuerpo pasa por acá: se aplasta sin perder volumen, gira la cara, se dobla y deja el copete atrás.
  const mapa = (x: number, y: number, fondo: number): readonly [number, number] => {
    const h = (SER.base - y) / SER.alto;
    const sube = h > 0 ? h : 0;
    let X = SER.centro + (x - SER.centro) * ancho;
    let Y = SER.base - (SER.base - y) * estira;
    if (fondo !== 0) {
      const z = (y - SER.cara) / 190;
      const cerca = Math.exp(-z * z) * fondo;
      X += pose.turn * 34 * cerca;
      Y += (pose.nod * 20 + pose.py * 5) * cerca;
    }
    X += pose.lean * SER.alto * 0.26 * Math.pow(sube, 1.7);
    Y += pose.lean * (x - SER.centro) * 0.3 * sube + pose.nod * 9 * sube;
    const k = limitar((h - SER.copete) / (1 - SER.copete), 0, 1.1);
    if (k > 0) {
      X += (lastre.lado * 120 + Math.sin(t * 3 - k * 2.6) * 9) * k * k;
      Y += (lastre.alto * 130 + Math.sin(t * 4.1 - k * 2) * 4) * k * k;
    }
    const dx = X - SER.centro;
    const dy = Y - SER.base;
    return [SER.centro + dx * C - dy * S + pose.x, SER.base + dx * S + dy * C + pose.y];
  };
  // Las alas y la cola giran en su hombro, y la punta gira un poco más: por eso se curvan.
  const girar = (px: number, py: number, grados: number, punta: number, largo: number, sx: number, sy: number): Mover => {
    const q = mapa(px + sx, py + sy, 0);
    return (x, y) => {
      const dx = x - px;
      const dy = y - py;
      const d2 = (dx * dx + dy * dy) / (largo * largo);
      const a = ((grados + punta * d2 + pose.rot + pose.lean * 9) * Math.PI) / 180;
      return [q[0] + dx * Math.cos(a) - dy * Math.sin(a), q[1] + dx * Math.sin(a) + dy * Math.cos(a)];
    };
  };

  const lejos = limitar(1 + pose.y / 520, 0.35, 1);
  sale.push({ color: COLOR.piso, trazo: elipse(SER.sombra.x + pose.x + pose.lean * 26, SER.sombra.y, SER.sombra.ancho * lejos * ancho, SER.sombra.alto * lejos) });

  for (const c of e.chispas) {
    const queda = c.t / VIDA_DE_LA_CHISPA_S;
    const l = (c.largo * (1 - queda * queda * queda)) / 2;
    const ux = Math.cos(c.giro) * l;
    const uy = Math.sin(c.giro) * l;
    sale.push({ color: c.color, borde: 20 * (1 - queda * queda * queda), trazo: [0, c.x - ux, c.y - uy, 1, c.x - ux, c.y - uy, c.x + ux, c.y + uy, c.x + ux, c.y + uy] });
  }

  const meneo = Math.sin(t * 2.1) * 3;
  const cola = girar(SER.cola.pivote[0], SER.cola.pivote[1], -(pose.cola + lastre.cola * 0.5) + meneo, -lastre.cola, 230, 0, 0);
  for (const p of SER.cola.piezas) sale.push({ color: p.color, trazo: mover(p.trazo, cola) });

  const enElAire = limitar(-pose.y / 90, 0, 1);
  for (let i = 0; i < 2; i++) {
    const pie = SER.pies[i];
    const a = ((i === 0 ? 26 : -26) * enElAire * Math.PI) / 180;
    sale.push({
      color: pie.color,
      trazo: mover(pie.trazo, (x, y) => {
        const dx = x - pie.pivote[0];
        const dy = y - pie.pivote[1];
        return [pie.pivote[0] + dx * Math.cos(a) - dy * Math.sin(a) + pose.x, pie.pivote[1] + dx * Math.sin(a) + dy * Math.cos(a) + pose.y - enElAire * 6];
      }),
    });
  }

  for (const p of SER.cuerpo) sale.push({ color: p.color, trazo: mover(p.trazo, (x, y) => mapa(x, y, p.fondo)) });
  if (navidad) for (const p of SER.gorro) sale.push({ color: p.color, trazo: mover(p.trazo, (x, y) => mapa(x, y, p.fondo)) });
  ojo(e, 0, mapa, sale);
  ojo(e, 1, mapa, sale);

  const abre = limitar(pose.pico, 0, 1);
  const { x: qx, y: qy } = SER.pico;
  const qa = SER.pico.ancho * (1 + abre * 0.2);
  const fin = qy + 37 + abre * 40;
  const B: Mover = (x, y) => mapa(x, y, 1.35);
  sale.push({ color: COLOR.fuego, trazo: mover(copa(qx, qa, qy - 2, fin, abre), B) });
  if (abre > 0.04) sale.push({ color: COLOR.boca, trazo: mover(copa(qx, qa * 0.84, qy, fin - 9, abre), B) });
  if (abre > 0.12) sale.push({ color: COLOR.lengua, trazo: mover(elipse(qx, fin - 9 - 17 * abre, qa * 0.5 * Math.min(1, abre * 1.4), 16 * abre), B) });
  const ceja = qy - 29 - abre * 5;
  const labio = qy + 13 - abre * 3;
  sale.push({ color: COLOR.fuego, trazo: mover([0, qx - qa, qy, 1, qx - qa * 0.6, ceja, qx + qa * 0.6, ceja, qx + qa, qy, 1, qx + qa * 0.6, labio, qx - qa * 0.6, labio, qx - qa, qy, 2], B) });

  for (let i = 0; i < 2; i++) {
    const ala = SER.alas[i];
    const lado = i === 0 ? 1 : -1;
    const pide = i === 0 ? pose.ali : pose.ald;
    // Al levantarla el hombro sale hacia afuera y hay un tope: el ala nunca tapa la cara.
    const grados = pide > 50 ? 50 + (pide - 50) * 0.56 : pide;
    const sube = limitar(pide / 130, 0, 1);
    const respira = e.gesto === 'reposo' ? Math.sin(t * 2.1 - 0.5) * 1.6 : 0;
    const gira = girar(ala.pivote[0], ala.pivote[1], lado * (grados + respira), lado * (i === 0 ? lastre.ali : lastre.ald), 190, -lado * sube * 44, -sube * 16);
    sale.push({ color: ala.pieza.color, trazo: mover(ala.pieza.trazo, gira) });
  }
  return sale;
}

/** La foto fija de un gesto: se actúa hasta su mejor instante y se guarda. Siempre da el mismo dibujo. */
export function fotoDeSer(gesto: GestoDeAureo, navidad: boolean): Figura[] {
  const e = crearSer(gesto);
  e.parpadeo = 1e6;
  e.mirada = 1e6;
  for (let s = 0; s < GUIONES[gesto].foto / 1000; s += PASO_S) avanzarSer(e, PASO_S);
  e.chispas = [];
  return dibujarSer(e, navidad);
}
