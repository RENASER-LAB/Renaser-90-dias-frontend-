import { describe, expect, it, jest } from '@jest/globals';
import fs from 'node:fs';
import path from 'node:path';

import { crearAlmacenDeFuncionalidades } from '../../features/plataforma/estado/almacenDeFuncionalidades';
import { vistaDelPlanSegunLaRuta } from '../../features/objetivos/utils/vistaDelPlanSegunLaRuta';

const PLAN = fs.readFileSync(path.resolve(__dirname, '../PlanScreen.tsx'), 'utf8');

/**
 * #269: con `plan.ruta` prendida, al abrir Plan por primera vez se veía un instante el Plan de siempre y luego saltaba a la ruta.
 * Sin lectura de los interruptores solo hay «todo prendido» o lo último guardado; ninguna de las dos interfaces se dibuja hasta saberlo.
 * Si esta prueba falla: Plan volvió a elegir interfaz con un dato que todavía no llegó. Hay que mostrar el esqueleto (`EsqueletoDeLaRuta`).
 */
describe('Plan no salta de una interfaz a otra mientras carga (#269)', () => {
  it('sin lectura y sin nada guardado: esqueleto, ni la ruta ni la interfaz anterior', () => {
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: true, lecturaTerminada: false, origen: 'nada' })).toBe('cargando');
    // Apagada o no disponible en lo guardado: puede cambiar al llegar el servidor, tampoco es la anterior todavía.
    expect(vistaDelPlanSegunLaRuta({ prendida: false, disponible: true, lecturaTerminada: false, origen: 'guardado' })).toBe('cargando');
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: false, lecturaTerminada: false, origen: 'guardado' })).toBe('cargando');
  });

  it('sin lectura nunca da la interfaz anterior', () => {
    for (const prendida of [true, false])
      for (const disponible of [true, false])
        for (const origen of ['nada', 'guardado', 'servidor'] as const)
          expect(vistaDelPlanSegunLaRuta({ prendida, disponible, lecturaTerminada: false, origen })).not.toBe('anterior');
  });

  it('lo guardado que ya dice «ruta» se dibuja sin esperar', () => {
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: true, lecturaTerminada: false, origen: 'guardado' })).toBe('ruta');
  });

  it('con la lectura terminada se decide: ruta si está prendida y disponible, la de siempre si no', () => {
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: true, lecturaTerminada: true, origen: 'servidor' })).toBe('ruta');
    expect(vistaDelPlanSegunLaRuta({ prendida: false, disponible: true, lecturaTerminada: true, origen: 'servidor' })).toBe('anterior');
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: false, lecturaTerminada: true, origen: 'servidor' })).toBe('anterior');
    // Sin red y sin nada guardado la lectura termina con error: todo prendido, como siempre.
    expect(vistaDelPlanSegunLaRuta({ prendida: true, disponible: true, lecturaTerminada: true, origen: 'nada' })).toBe('ruta');
  });

  it('PlanScreen muestra el esqueleto mientras carga y deja la interfaz anterior solo para la vista «anterior»', () => {
    expect(PLAN).toContain('vistaDelPlanSegunLaRuta({');
    expect(PLAN).toContain("const rutaActiva = vistaDelPlan === 'ruta';");
    expect(PLAN).toContain('{cargandoLaVista ? <EsqueletoDeLaRuta /> : null}');
    // Lo de abajo (con la interfaz anterior) queda escondido mientras carga, no dibujado.
    expect(PLAN).toContain('cargandoLaVista ? styles.escondido : styles.contenidoDelPlan');
    expect(PLAN).toContain("escondido: { display: 'none' }");
    // `PlanDelEje` recibe los datos de la ruta también cargando: si no, dibujaría el Plan de siempre.
    expect(PLAN).toContain("vistaDelPlan !== 'anterior'");
    // Y la cabecera con el subtítulo de siempre no sale cargando.
    expect(PLAN).toContain(': cargandoLaVista ? (');
  });

  it('el almacén dice cuándo terminó la primera lectura, también si falla', async () => {
    let fallar = true;
    const almacen = crearAlmacenDeFuncionalidades({
      leer: jest.fn(async () => {
        if (fallar) throw new Error('sin red');
        return { tipo: 'nueva' as const, version: 1, etag: '"v1"', apagadas: [], noDisponibles: [] };
      }),
      recuperar: jest.fn(async () => null),
      guardar: jest.fn(async () => undefined),
    });
    expect(almacen.lecturaTerminada()).toBe(true); // sin cuenta no hay nada que esperar
    const entrando = almacen.cambiarCuenta('u1');
    expect(almacen.lecturaTerminada()).toBe(false);
    await entrando;
    expect(almacen.lecturaTerminada()).toBe(true);
    fallar = false;
    await almacen.cambiarCuenta('u2');
    expect(almacen.lecturaTerminada()).toBe(true);
    await almacen.cambiarCuenta(null);
    expect(almacen.lecturaTerminada()).toBe(true);
  });
});
