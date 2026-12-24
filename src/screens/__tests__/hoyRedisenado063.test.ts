/**
 * Hoy rediseñada (spec 063): la pantalla monta medio app, así que aquí se vigila el cableado leyendo su código sin comentarios. Qué dice y
 * qué hace cada pieza lo prueban `piezasDeHoy`, `tarjetaAccionDeHoy`, `tarjetaHabitoYRadar` y las reglas puras.
 */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const HOY = fs
  .readFileSync(path.resolve(__dirname, '..', 'HoyScreen.tsx'), 'utf-8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

// spec 063 FR-010
describe('Hoy no pierde nada', () => {
  it.each([
    '<TarjetaConfrontacion',
    '<TarjetaDelDiagnosticoPendiente',
    '<FilaDelProgramaPropio',
    '<FilaDelSobrenombre',
    '<ComunidadEnHoy',
    '<ErrorDeCarga',
    '<AvisoDeLoNoAplicado />',
    '<NombreDeLaFormacion />',
    '<AvisoDeProgramaEnOtraFormacion',
    'usePublicarSemaforoDeHoy(',
    'useCelebracionDelDia(',
    '<RefreshControl',
    '<AccionDelAcompanante',
    '<RegistroConFotoModal',
    '<RegistroDeRitualConTexto',
    '<CompletarDiagnosticoScreen',
    'cumplirAqui.hoja',
  ])('sigue en Hoy: %s', pieza => {
    expect(HOY).toContain(pieza);
  });
});

// spec 063 FR-008
describe('«Mi día» conserva cada destino', () => {
  it('la clase diaria abre la clase de hoy, el evento su detalle y el Radar Yo → Mi Radar', () => {
    expect(HOY).toContain("irA('Training', { abrirHabitoId: claseDiaria.habitoId })");
    expect(HOY).toContain("irA('Comunidad', { abrirEventoId: eventoId })");
    expect(HOY).toContain("irA('Yo', { abrirMiRadar: true })");
    expect(HOY).toContain("irA('Comunidad', { abrirPublicacionId: id })");
  });

  it('el evento solo sale si a la cuenta le toca Eventos', () => {
    expect(HOY).toContain('resumen?.proximoEvento && esDisponible(CLAVES.eventos) ? resumen.proximoEvento : null');
  });
});

// spec 063 FR-009
describe('la voz de SER desde Hoy y desde la Bienvenida', () => {
  it('es la misma (`useVozDelOrbe`), con su chat, sus propuestas y sus fotos', () => {
    expect(HOY).toContain('const voz = useVozDelOrbe();');
    expect((HOY.match(/useVozDelOrbe\(\)/g) ?? []).length).toBe(1);
    expect(HOY).toContain('bloqueDeVoz={bloqueDeVoz}');
    expect(HOY).toContain('propuestas={voz.propuestas}');
    expect(HOY).toContain('onTomarFoto={pedido => void tomarFotoDelOrbe(pedido)}');
    expect(HOY).toContain('if (serPideAlgo) cerrarBienvenida();');
  });
});

// spec 063 FR-005
it('la cabecera recibe los hábitos registrados de hoy y un solo Áureo se mueve', () => {
  expect(HOY).toMatch(/<CabeceraDeHoy[\s\S]*?cifra=\{cifraDeHoy\}[\s\S]*?animado=\{enfocada && !celebrando\}/);
  expect(HOY).not.toMatch(/PhoenixMascot|OrbeAcompanante|phoenix_/);
});

// spec 063 FR-007
it('«Empezar ahora» abre la hoja de evidencia encima de Hoy', () => {
  expect(HOY).toContain('if (accion) cumplirAqui.cumplir(accion);');
});
