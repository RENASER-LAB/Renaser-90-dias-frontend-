import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

import { ApiError, mensajeDeError } from '../../../../services/http/apiClient';
import {
  AVISO_SIN_FORMACION,
  AVISO_SIN_RED_AL_ACTIVAR,
  lineaDelPlazo,
  mensajeDeLaActivacion,
} from '../textoDelDiaUno';

/**
 * Issue #264: en «Un último paso», una cuenta sin inscripción veía el texto crudo del servidor —«No tienes una inscripción al programa de 90 días:
 * <UUID de la persona>»—: un identificador interno y un plazo fijo que no es el de su formación (regla 7, identidad por formación). La guarda
 * `ningunNoventaDiasEscrito` solo lee el código de la app, y ese «90 días» vive en el servidor: llegaba por `message` y se mostraba tal cual.
 * Cómo se arregla: lo que ve la persona sale de `mensajeDeLaActivacion` (un 404 sin inscripción dice un texto neutro; un mensaje con UUID o con
 * un plazo escrito a mano nunca se muestra) y el plazo de la línea sale de la formación, o es neutro si todavía no se sabe.
 */

const UUID = '3f2a8e0c-7b1d-4c55-9a2e-5d6f1c0b9a11';
const CRUDO = `No tienes una inscripción al programa de 90 días: ${UUID}`;

describe('«Un último paso» sin inscripción: el servidor no habla por la pantalla', () => {
  it('el 404 sin inscripción dice que todavía no hay formación activa, sin UUID ni plazo', () => {
    const texto = mensajeDeLaActivacion(new ApiError(404, CRUDO), AVISO_SIN_RED_AL_ACTIVAR);
    expect(texto).toBe(AVISO_SIN_FORMACION);
    expect(texto).not.toContain(UUID);
    expect(texto).not.toMatch(/\b90\b|noventa/i);
    expect(texto).toMatch(/formación/i);
  });

  it('un 404 con otro cuerpo (sin `message` útil) también cae al texto neutro', () => {
    expect(mensajeDeLaActivacion(new ApiError(404, 'Error 404'), AVISO_SIN_RED_AL_ACTIVAR)).toBe(AVISO_SIN_FORMACION);
  });

  it('el mismo texto crudo con otro estado nunca llega a la pantalla: ni el UUID ni el «90 días»', () => {
    for (const estado of [400, 409, 422, 500]) {
      const texto = mensajeDeLaActivacion(new ApiError(estado, CRUDO), AVISO_SIN_RED_AL_ACTIVAR);
      expect(texto).not.toContain(UUID);
      expect(texto).not.toMatch(/90 días/);
    }
  });

  it('el cinturón general: `mensajeDeError` descarta cualquier mensaje con un UUID', () => {
    expect(mensajeDeError(new ApiError(500, `Falló algo con ${UUID}`), 'No se pudo.')).toBe('No se pudo.');
  });

  it('lo que sí está pensado para leerse se conserva (sin red, 429, motivo propio del servidor)', () => {
    expect(mensajeDeLaActivacion(new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'), AVISO_SIN_RED_AL_ACTIVAR)).toMatch(/conectar/);
    expect(mensajeDeLaActivacion(new ApiError(503, 'Estamos en mantenimiento.'), AVISO_SIN_RED_AL_ACTIVAR)).toBe('Estamos en mantenimiento.');
    expect(mensajeDeLaActivacion(new Error('boom'), AVISO_SIN_RED_AL_ACTIVAR)).toBe(AVISO_SIN_RED_AL_ACTIVAR);
  });

  it('el aviso es español de Perú, con tuteo, sin voseo', () => {
    expect(AVISO_SIN_FORMACION).not.toMatch(/\b(tenés|querés|vos|podés|escribile|pedile)\b/i);
    expect(AVISO_SIN_FORMACION).toMatch(/Todavía no tienes/);
  });
});

describe('«Un último paso»: el plazo es el de la formación, o neutro si aún no se sabe', () => {
  it('con formación: 90 días, otro plazo del Diplomado y el año', () => {
    expect(lineaDelPlazo(90, 'ESCUELA')).toBe('Son tus 90 días.');
    expect(lineaDelPlazo(90, 'DIPLOMADO')).toBe('Son tus 3 meses.');
    expect(lineaDelPlazo(365, 'DIPLOMADO')).toBe('Es tu año.');
    expect(lineaDelPlazo(120, 'ESCUELA')).toBe('Son tus 120 días.');
  });

  it('sin dato todavía (sin duración, 0, negativa o NaN) no inventa un plazo', () => {
    for (const d of [undefined, null, 0, -5, Number.NaN]) {
      const linea = lineaDelPlazo(d, 'ESCUELA');
      expect(linea).toBe('Es tu programa.');
      expect(linea).not.toMatch(/\d/);
    }
    expect(lineaDelPlazo(undefined, undefined)).toBe('Es tu programa.');
  });
});

describe('la pantalla pasa por esos textos', () => {
  const fuente = fs.readFileSync(path.resolve(__dirname, '..', '..', 'screens', 'ActivarProgramaScreen.tsx'), 'utf8');
  const hook = fs.readFileSync(path.resolve(__dirname, '..', '..', 'hooks', 'useActivacionAlFirmar.ts'), 'utf8');

  it('ni la pantalla ni el hook de activación muestran `mensajeDeError` crudo: usan `mensajeDeLaActivacion`', () => {
    for (const [nombre, codigo] of [['ActivarProgramaScreen.tsx', fuente], ['useActivacionAlFirmar.ts', hook]] as const) {
      const sinComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      expect(sinComentarios.includes('mensajeDeLaActivacion(')).toBe(true);
      expect(`${nombre}: ${/\bmensajeDeError\(/.test(sinComentarios)}`).toBe(`${nombre}: false`);
      expect(`${nombre}: ${/\bmensajeDeCarga\(e, AVISO_SIN_RED_AL_LEER\)/.test(sinComentarios)}`).toBe(`${nombre}: false`);
    }
  });
});
