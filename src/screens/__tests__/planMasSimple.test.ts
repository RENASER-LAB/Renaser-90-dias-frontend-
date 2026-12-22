import { describe, expect, it } from '@jest/globals';
import fs from 'node:fs';
import path from 'node:path';

import { lineaDeAvance, lineaDeLasVerdes, lineaDelVeintePorCiento, lineaDeUnEje, lineaDeUnaSemana } from '../../features/ochenta-veinte/utils/textosDelOchentaVeinte';
import { recomendacionDeLaSemana } from '../../features/ochenta-veinte/utils/recomendacionesDelFenix';
import { textoCortoDeLaFilaDeDias } from '../../features/objetivos/utils/ventanasDePlanificacion';

const RAIZ = path.resolve(__dirname, '../..');
const leer = (ruta: string) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8');

/**
 * Plan más simple (28/11, pedido del dueño; issue #272). Qué se vigila y qué hacer si falla:
 *  - C: el engranaje de Plan lleva su texto «Planificar». Si falla, alguien volvió a dejar un ícono sin rótulo.
 *  - D: «Agendar mis acciones» deja a la vista solo el día y las acciones; la hora y los pasos se piden.
 *  - E: cifra y unidad con espacio duro en «Tu 80/20».
 *  - F: «Cierra tu día» pregunta una cosa por vez y la nota va plegada; el servidor sigue exigiendo motivo y mañana.
 */
describe('C. el engranaje de Plan dice qué hace', () => {
  it('la cabecera de Plan con ruta lleva el rótulo «Planificar» y el botón se toca en 48 de alto', () => {
    expect(leer('screens/PlanScreen.tsx')).toContain('rotuloRight="Planificar"');
    // Desde el 2026-12-22 la cabecera de la ruta es la del mockup: 40 a la vista más 5 de `hitSlop` por lado.
    const cabecera = leer('features/objetivos/components/plan/CabeceraDePlan.tsx');
    expect(cabecera).toContain('rotuloRight');
    expect(cabecera).toContain('hitSlop={5}');
    expect(cabecera).toMatch(/boton: \{ minHeight: 40/);
  });
});

describe('D. «Agendar mis acciones» más simple', () => {
  const modal = leer('features/objetivos/components/AgendarAccionesModal.tsx');
  it('el pie dice el día en palabras («domingo 29»), nunca la fecha cruda del servidor (#281)', () => {
    expect(modal).toContain('Se agenda para el {diaYNumero(fechaAGuardar)}');
    expect(modal).not.toMatch(/\{fechaAGuardar\}\s*</);
  });

  it('el subtítulo es una línea y ya no repite las reglas', () => {
    expect(modal).toContain("'Elige el día y las acciones.'");
    expect(modal).not.toContain('Elige hasta tres por eje. La hora es opcional.');
    expect(modal).not.toContain('textoDeLaFilaDeDias()');
    expect(modal).not.toContain('Ponerle hora (opcional)');
    expect(modal).not.toContain('Desglosarla en pasos (opcional)');
  });
  it('la hora y los pasos son dos opciones compactas de 48 de alto, y los pasos solo se abren si se piden', () => {
    expect(modal).toContain("'Hora'");
    expect(modal).toContain("'Pasos'");
    expect(modal).toMatch(/chipDeOpcion: \{ minHeight: 48/);
    expect(modal).toContain('pasosAbiertos.includes(clave)');
  });
  it('el texto de la fila de días es de una línea', () => {
    expect(textoCortoDeLaFilaDeDias().length).toBeLessThan(60);
  });
});

describe('E. «Tu 80/20»: la cifra y la unidad no se parten (#272)', () => {
  const NBSP = ' ';
  it('los textos con porcentaje llevan espacio duro entre la cifra y «%»', () => {
    const verdes = lineaDeLasVerdes({ verdes: { planificadas: 5, cumplidas: 3, porcentajeDelImpacto: 55 } } as never);
    const veinte = lineaDelVeintePorCiento({ veintePorCiento: { acciones: 2, porcentajeDelImpacto: 38 } } as never);
    const avance = lineaDeAvance({ planificadas: 12, cumplidas: 8, porcentajeCumplidas: 67 });
    const eje = lineaDeUnEje({ eje: 'CUERPO', cumplidas: 3, planificadas: 4, porcentajeDelImpacto: 49 } as never);
    const semana = lineaDeUnaSemana({ numero: 9, cumplidas: 8, planificadas: 10, porcentajeCumplidas: 80 } as never);
    expect(avance).toContain(`67${NBSP}%`);
    expect(verdes).toContain(`55${NBSP}%`);
    expect(veinte).toContain(`20${NBSP}%`);
    expect(veinte).toContain(`38${NBSP}%`);
    expect(eje).toContain(`49${NBSP}%`);
    expect(semana).toContain(`80${NBSP}%`);
    for (const t of [verdes, veinte, avance, eje, semana]) expect(t).not.toMatch(/\d %/);
  });
  it('ningún texto de Tu 80/20 escribe «NN %» con espacio normal (el mensaje de la prueba dice cómo arreglarlo)', () => {
    // Si falla: usa ` ` entre la cifra y «%» (la cifra se parte en dos líneas en 360 px, #272).
    const archivos = ['features/ochenta-veinte/utils/textosDelOchentaVeinte.ts', 'features/ochenta-veinte/components/VistasDelOchentaVeinte.tsx'];
    for (const archivo of archivos) {
      const malas = leer(archivo)
        .split('\n')
        .filter(l => !/^\s*(\/\*|\*|\/\/)/.test(l))
        .filter(l => /(\}|\d) %/.test(l));
      expect(malas).toEqual([]);
    }
  });
  it('con «Todos tus ejes», el aviso del eje sin acciones se lee como sugerencia sobre ese eje', () => {
    const vista = { cifras: { planificadas: 3, cumplidas: 1, porEje: [{ eje: 'CUERPO', planificadas: 3, cumplidas: 1 }], lasQueSeFueron: [] } } as never;
    const { texto, ofreceAgendar } = recomendacionDeLaSemana(vista, 'mes');
    expect(texto).toMatch(/^Sugerencia para /);
    expect(texto).toContain('aún no tiene acciones este mes');
    expect(ofreceAgendar).toBe(true);
  });
});

describe('F. «Cierra tu día» más simple', () => {
  const hoja = leer('features/cierre/components/HojaDelCierre.tsx');
  it('la nota va plegada tras «Agregar una nota» y el subtítulo largo se fue', () => {
    expect(hoja).toContain('function NotaPlegable');
    expect(hoja).toContain("'Agregar una nota'");
    expect(hoja).not.toContain('SUBTITULO_DEL_MOTIVO}</Text>');
  });
  it('«¿Qué harás mañana?» solo se pregunta después de elegir el motivo, pero sigue siendo obligatoria para guardar', () => {
    expect(hoja).toContain('respuesta?.motivo != null || respuesta?.manana != null');
    // El servidor exige las dos (`@NotBlank`): no se preselecciona nada.
    expect(leer('features/cierre/utils/borradorDelCierre.ts')).toContain('b.motivo === null || b.manana === null');
  });
  it('tras «Día cerrado» no sobra un «Listo» cuando ya hay «Ver mañana en Plan»', () => {
    expect(hoja).toContain('{!puedeVerManana ? <GoldButton label="Listo"');
    expect(hoja).toContain('<GoldButton label="Ver mañana en Plan"');
  });
});
