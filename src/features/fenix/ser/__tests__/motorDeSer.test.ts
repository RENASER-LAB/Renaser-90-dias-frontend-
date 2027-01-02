/** El motor de SER: se mueve con resortes, sin saltos, igual a cualquier velocidad de pantalla, y nada le tapa la cara. */
import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

import { COLOR, PALETA, SER, type Trazo } from '../dibujoDeSer';
import { GUIONES, type GestoDeAureo } from '../gestosDeSer';
import { LADO_DEL_DIBUJO, ORIGEN, SOBRA } from '../lienzoDeSer';
import { avanzarSer, crearSer, dibujarSer, fotoDeSer, pedirGesto, type EstadoDeSer, type Figura } from '../motorDeSer';

const GESTOS = Object.keys(GUIONES) as GestoDeAureo[];
const CUADRO = 1 / 60;
function actuar(e: EstadoDeSer, ms: number, cada = CUADRO, mirar?: () => void) {
  for (let t = 0; t < ms / 1000 - 1e-9; t += cada) {
    avanzarSer(e, cada);
    mirar?.();
  }
  return e;
}
function puntos(t: Trazo): [number, number][] {
  const sale: [number, number][] = [];
  for (let i = 0; i < t.length; ) {
    const n = t[i] === 0 ? 1 : t[i] === 1 ? 3 : 0;
    for (let k = 0; k < n; k++) sale.push([t[i + 1 + k * 2], t[i + 2 + k * 2]]);
    i += 1 + n * 2;
  }
  return sale;
}
const caja = (t: Trazo) => {
  const p = puntos(t);
  const x = p.map(q => q[0]);
  const y = p.map(q => q[1]);
  return { izquierda: Math.min(...x), derecha: Math.max(...x), arriba: Math.min(...y), abajo: Math.max(...y) };
};
/** Las alas son las dos últimas figuras. */
const alas = (f: Figura[]) => f.slice(-2).map(a => caja(a.trazo));
const ojos = (f: Figura[]) => f.filter(x => x.color === COLOR.blanco && !x.dentro && !x.borde).map(x => caja(x.trazo));

describe('el dibujo', () => {
  // spec 067 FR-001
  it('es de pocas piezas planas: un color por pieza y ninguna imagen', () => {
    for (const g of GESTOS) expect(fotoDeSer(g, false).length).toBeLessThanOrEqual(26);
    for (const f of fotoDeSer('celebra', true)) expect(PALETA[f.color]).toMatch(/^#/);
  });

  // spec 067 SC-001
  it('no queda ningún archivo del dibujo anterior', () => {
    const assets = path.join(__dirname, '../../../../../assets');
    expect(fs.existsSync(path.join(assets, 'aureo'))).toBe(false);
    expect(fs.existsSync(path.join(assets, 'plan/navidad/aureo.webp'))).toBe(false);
  });

  // spec 067 FR-006
  it('en Navidad suma el gorro y nada más', () => {
    for (const g of GESTOS) expect(fotoDeSer(g, true).length).toBe(fotoDeSer(g, false).length + SER.gorro.length);
  });
});

describe('el movimiento', () => {
  // spec 067 FR-002
  it('al cambiar de gesto en cualquier momento sigue desde donde está: ningún punto salta', () => {
    for (const de of GESTOS) {
      for (const a of GESTOS.filter(g => g !== 'llega' && g !== de)) {
        for (const ms of [200, 600, 1300]) {
          const e = actuar(crearSer(de), ms);
          const antes = { ...e.pose };
          pedirGesto(e, a);
          expect(e.pose).toEqual(antes);
          avanzarSer(e, CUADRO);
          expect(Math.abs(e.pose.ali - antes.ali)).toBeLessThan(25);
          expect(Math.abs(e.pose.y - antes.y)).toBeLessThan(25);
          expect(Math.abs(e.pose.lean - antes.lean)).toBeLessThan(0.1);
        }
      }
    }
  });

  // spec 067 FR-003
  it('tiene los siete gestos; la voz se sostiene y saludar o celebrar descansan antes de repetir', () => {
    expect(GESTOS.sort()).toEqual(['celebra', 'escucha', 'habla', 'llega', 'piensa', 'reposo', 'saluda']);
    for (const g of ['escucha', 'piensa', 'habla'] as const) {
      const e = actuar(crearSer(g), 20_000);
      expect([g, e.descansa]).toEqual([g, false]);
    }
    for (const g of ['saluda', 'celebra'] as const) {
      const e = actuar(crearSer(g), GUIONES[g].dura + 300);
      expect([g, e.descansa]).toEqual([g, true]);
      actuar(e, 2400);
      expect([g, e.descansa]).toEqual([g, false]);
    }
    // Llega una sola vez.
    expect(actuar(crearSer('llega'), 15_000).descansa).toBe(true);
  });

  // spec 067 FR-004
  it('se agacha antes de saltar, se aplasta al caer, y la llama y la cola llegan después', () => {
    const e = crearSer('celebra');
    actuar(e, 220);
    expect(e.pose.sq).toBeLessThan(-0.1);
    expect(e.pose.y).toBeCloseTo(0, 0);
    let arriba = 0;
    let aplastado = 0;
    let llama = 0;
    actuar(e, 900, CUADRO, () => {
      arriba = Math.min(arriba, e.pose.y);
      if (arriba < -100 && !e.saltando) aplastado = Math.min(aplastado, e.pose.sq);
      llama = Math.max(llama, Math.abs(e.lastre.alto));
    });
    expect(arriba).toBeLessThan(-120);
    expect(aplastado).toBeLessThan(-0.08);
    expect(llama).toBeGreaterThan(0.1);
  });

  // spec 067 FR-005
  it('en reposo respira, parpadea y mira a los lados', () => {
    const e = crearSer('reposo');
    const sq = new Set<number>();
    let cerrados = 0;
    let mirada = 0;
    actuar(e, 30_000, CUADRO, () => {
      sq.add(Math.round(e.pose.sq * 1000));
      if (e.pose.lidI > 0.8) cerrados++;
      mirada = Math.max(mirada, Math.abs(e.pose.px));
    });
    expect(sq.size).toBeGreaterThan(5);
    expect(cerrados).toBeGreaterThan(5);
    expect(mirada).toBeGreaterThan(0.5);
  });

  // spec 067 SC-002
  it('dura lo mismo a 60, 90 y 120 cuadros por segundo, y un tirón no lo dispara', () => {
    const a = actuar(crearSer('celebra'), 1500, 1 / 60);
    for (const fps of [90, 120]) {
      const b = actuar(crearSer('celebra'), 1500, 1 / fps);
      expect(Math.abs(a.ms - b.ms)).toBeLessThanOrEqual(17);
    }
    const e = crearSer('saluda');
    avanzarSer(e, 30);
    expect(e.ms).toBeLessThan(120);
  });

  it('pasan diez minutos y todo sigue en su lugar (los resortes no se disparan)', () => {
    for (const g of GESTOS) {
      const e = actuar(crearSer(g), 600_000 / GESTOS.length, 1 / 30);
      for (const v of Object.values(e.pose)) expect(Math.abs(v)).toBeLessThan(200);
      expect(e.chispas.length).toBeLessThanOrEqual(12);
    }
  });
});

// spec 067 FR-010
describe('lo que no debe pasar', () => {
  it('un ala levantada no tapa los ojos', () => {
    for (const g of ['llega', 'saluda', 'escucha', 'habla', 'celebra'] as const) {
      const e = crearSer(g);
      actuar(e, GUIONES[g].dura, CUADRO, () => {
        const f = dibujarSer(e, false);
        const [izquierda, derecha] = alas(f);
        const o = ojos(f);
        if (o.length < 2) return;
        expect(izquierda.derecha - 30).toBeLessThan(o[0].derecha);
        if (izquierda.arriba < o[0].abajo) expect(izquierda.izquierda).toBeLessThan(o[0].izquierda - 60);
        if (derecha.arriba < o[1].abajo) expect(derecha.derecha).toBeGreaterThan(o[1].derecha + 60);
      });
    }
  });

  it('el salto, el saludo y el gorro caben en el lienzo', () => {
    const limite = {
      izquierda: ORIGEN.x - SOBRA.lado * LADO_DEL_DIBUJO,
      derecha: ORIGEN.x + (1 + SOBRA.lado) * LADO_DEL_DIBUJO,
      arriba: ORIGEN.y - SOBRA.arriba * LADO_DEL_DIBUJO,
      abajo: ORIGEN.y + (1 + SOBRA.abajo) * LADO_DEL_DIBUJO,
    };
    for (const g of GESTOS) {
      const e = crearSer(g);
      actuar(e, GUIONES[g].dura, CUADRO, () => {
        e.chispas = [];
        for (const f of dibujarSer(e, true)) {
          const c = caja(f.dentro ?? f.trazo);
          expect(c.izquierda).toBeGreaterThan(limite.izquierda);
          expect(c.derecha).toBeLessThan(limite.derecha);
          expect(c.arriba).toBeGreaterThan(limite.arriba);
          expect(c.abajo).toBeLessThan(limite.abajo);
        }
      });
    }
  });
});
