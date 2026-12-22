import { describe, expect, it } from '@jest/globals';
import {
  CLAVE_PARECIDA,
  CLAVE_QUE_SE_GUARDA,
  ICONOS_VALIDOS_DEL_SERVIDOR,
  TODAS_LAS_ILUSTRACIONES,
  emblemaDeLaDimension,
  ilustracionDeHabito,
  ilustracionDeLaClave,
  normalizarTitulo,
} from '../ilustracionDeHabito';

// Cada fila: clave_sistema | icono_clave | título, tal como están en la base (catálogo real).
const CATALOGO: [string | null, string | null, string, string][] = [
  ['AUDIO_THERAPY_WEEKLY', 'PODCAST', 'Audioterapia', 'audioterapia'],
  [null, 'COLD_SHOWER', 'DUCHA FRÍA DIARIA', 'ducha-fria'],
  ['COMMUNITY_POST', 'COMMUNITY_POST', 'POST DIARIO', 'post-diario'],
  ['DAILY_CLASS', 'READING', 'Clase diaria', 'clase-diaria'],
  ['DAILY_KM', 'WALKING', 'KILÓMETROS DIARIOS', 'kilometros-diarios'],
  [null, 'FAST_END', 'PRIMERA COMIDA', 'primera-comida'],
  [null, 'FAST_START', 'ÚLTIMA COMIDA', 'ultima-comida'],
  [null, 'GRATITUDE', 'MANTRA MATUTINO & DECRETO', 'gratitud'],
  ['GREEN_JUICE', 'NUTRITION', 'JUGO VERDE', 'jugo-verde'],
  ['GYM', 'WORKOUT', 'GIMNASIO', 'gimnasio'],
  [null, 'JOURNALING', 'REGISTRO DE INTOXICACIÓN CONSCIENTE', 'escritura-nocturna'],
  [null, 'JOURNALING', 'ESCRITURA LIBRE NOCTURNA', 'escritura-nocturna'],
  ['PASTILLA_RENACER', 'PODCAST', 'Pastilla Renacer', 'pastilla-renacer'],
  ['PHONE_FREE_DAY', 'PHONE_OFF', 'DÍA SIN CELULAR', 'dia-sin-celular'],
  [null, 'READING', 'LECTURA CONSCIENTE', 'clase-diaria'],
  ['RITUAL_MIDDAY', 'RITUAL_MIDDAY', 'RITUAL TIERRA - AGUA - FUEGO (mediodía)', 'ritual-mediodia'],
  ['RITUAL_MORNING', 'RITUAL_MORNING', 'RITUAL TIERRA - AGUA - FUEGO (mañana)', 'ritual-manana'],
  ['RITUAL_NIGHT', 'RITUAL_NIGHT', 'RITUAL TIERRA - AGUA - FUEGO (noche)', 'ritual-noche'],
  [null, 'RITUAL_MORNING', 'RITUAL DE MAÑANA (domingo)', 'ritual-manana-domingo'],
  [null, 'SLEEP', 'DESCANSO PROFUNDO', 'descanso-profundo'],
  ['SLEEP', 'SLEEP', 'DORMIR', 'dormir'],
  ['WAKE_UP', 'SLEEP', 'DESPERTAR', 'despertar'],
  ['WARM_LEMON_WATER', 'WATER', 'AGUA TIBIA CON LIMÓN', 'agua-tibia-con-limon'],
  [null, 'WATER', 'AGUA E HIDRATACIÓN (domingo)', 'agua-hidratacion-domingo'],
  [null, 'WORKOUT', 'MOVIMIENTO LIBRE / BAILE', 'gimnasio'],
];

describe('ilustracionDeHabito: cada hábito del catálogo real tiene su dibujo', () => {
  it.each(CATALOGO)('%s | %s | %s → %s', (systemKey, iconKey, titulo, esperada) => {
    expect(ilustracionDeHabito({ systemKey, iconKey, titulo, dimension: 'CUERPO' })).toBe(esperada);
  });
});

describe('ilustracionDeHabito: desempates', () => {
  it('SLEEP lo comparten Dormir, Despertar y Descanso profundo: manda la clave de sistema o el título', () => {
    expect(ilustracionDeHabito({ systemKey: 'SLEEP', iconKey: 'SLEEP', titulo: 'x' })).toBe('dormir');
    expect(ilustracionDeHabito({ systemKey: 'WAKE_UP', iconKey: 'SLEEP', titulo: 'x' })).toBe('despertar');
    expect(ilustracionDeHabito({ iconKey: 'SLEEP', titulo: 'Descanso profundo' })).toBe('descanso-profundo');
  });
  it('PODCAST lo comparten la Pastilla y la Audioterapia: manda la clave de sistema', () => {
    expect(ilustracionDeHabito({ systemKey: 'PASTILLA_RENACER', iconKey: 'PODCAST' })).toBe('pastilla-renacer');
    expect(ilustracionDeHabito({ systemKey: 'AUDIO_THERAPY_WEEKLY', iconKey: 'PODCAST' })).toBe('audioterapia');
  });
  it('un hábito renombrado por la persona conserva su dibujo por la clave de sistema', () => {
    expect(ilustracionDeHabito({ systemKey: 'GYM', iconKey: 'WORKOUT', titulo: 'Mi rutina de pesas' })).toBe('gimnasio');
  });
  it('una clave compartida sin título que coincida cae en el dibujo principal de la clave', () => {
    expect(ilustracionDeHabito({ iconKey: 'SLEEP', titulo: 'Mi hábito' })).toBe('dormir');
    expect(ilustracionDeHabito({ iconKey: 'PODCAST', titulo: 'Mi hábito' })).toBe('pastilla-renacer');
    expect(ilustracionDeHabito({ iconKey: 'WATER', titulo: 'Mi hábito' })).toBe('agua-tibia-con-limon');
  });
  it('una clave que sirve a un solo dibujo gana al título', () => {
    expect(ilustracionDeHabito({ iconKey: 'WALKING', titulo: 'Gimnasio' })).toBe('kilometros-diarios');
  });
});

describe('ilustracionDeHabito: respaldos', () => {
  it('sin clave ni ícono, el título normalizado (sin tildes ni mayúsculas)', () => {
    expect(ilustracionDeHabito({ titulo: 'MEDITAR 10 MINUTOS' })).toBe('meditar');
    expect(ilustracionDeHabito({ titulo: 'Última comida del día' })).toBe('ultima-comida');
    expect(ilustracionDeHabito({ titulo: '  dia   sin celular ' })).toBe('dia-sin-celular');
  });
  it('sin nada que coincida, el emblema de su dimensión', () => {
    expect(ilustracionDeHabito({ titulo: 'Caminar con el perro', dimension: 'CUERPO' })).toBe('dimension-cuerpo');
    expect(ilustracionDeHabito({ titulo: 'x', dimension: 'MENTE' })).toBe('dimension-mente');
    expect(ilustracionDeHabito({ titulo: 'x', dimension: 'EMOCIONES' })).toBe('dimension-emociones');
    expect(ilustracionDeHabito({ titulo: 'x', dimension: 'ESPÍRITU' })).toBe('dimension-espiritu');
    expect(ilustracionDeHabito({ titulo: 'x', dimension: 'VIDA Y NEGOCIO' })).toBe('dimension-vida-y-negocio');
    expect(ilustracionDeHabito({ titulo: 'x', dimension: 'MIS_HABITOS' })).toBe('dimension-mis-habitos');
  });
  it('una dimensión desconocida (otra formación) o ausente cae en «Mis hábitos»', () => {
    expect(emblemaDeLaDimension('DIPLOMADO_ESTUDIO')).toBe('dimension-mis-habitos');
    expect(emblemaDeLaDimension(null)).toBe('dimension-mis-habitos');
    expect(ilustracionDeHabito({})).toBe('dimension-mis-habitos');
  });
  it('una clave de ícono desconocida no rompe: título y luego emblema', () => {
    expect(ilustracionDeHabito({ iconKey: 'NO_EXISTE', titulo: 'Gratitud' })).toBe('gratitud');
    expect(ilustracionDeHabito({ iconKey: 'NO_EXISTE', titulo: 'otra', dimension: 'MENTE' })).toBe('dimension-mente');
  });
});

describe('claves que se guardan al crear un hábito propio', () => {
  it('todas las ilustraciones tienen clave y es una que el servidor acepta (FK a iconos_habito)', () => {
    expect(Object.keys(CLAVE_QUE_SE_GUARDA).sort()).toEqual([...TODAS_LAS_ILUSTRACIONES].sort());
    for (const id of TODAS_LAS_ILUSTRACIONES) expect(ICONOS_VALIDOS_DEL_SERVIDOR.has(CLAVE_QUE_SE_GUARDA[id])).toBe(true);
  });
  it('lo que se elige es lo que se ve después: cada ilustración tiene SU clave y vuelve igual al releerse', () => {
    expect(new Set(Object.values(CLAVE_QUE_SE_GUARDA)).size).toBe(TODAS_LAS_ILUSTRACIONES.length);
    for (const id of TODAS_LAS_ILUSTRACIONES) {
      expect(ilustracionDeHabito({ iconKey: CLAVE_QUE_SE_GUARDA[id], titulo: 'Mi hábito' })).toBe(id);
    }
  });
  it('contra un servidor sin la V203, los cinco dibujos nuevos se guardan con una clave de las de siempre', () => {
    const nuevas = TODAS_LAS_ILUSTRACIONES.filter(id => ['WAKE_UP', 'DEEP_REST', 'AUDIO_THERAPY', 'RITUAL_SUNDAY', 'HYDRATION'].includes(CLAVE_QUE_SE_GUARDA[id]));
    expect(nuevas).toHaveLength(5);
    expect(Object.keys(CLAVE_PARECIDA).sort()).toEqual([...nuevas].sort());
    for (const clave of Object.values(CLAVE_PARECIDA)) expect(['SLEEP', 'PODCAST', 'RITUAL_MORNING', 'WATER']).toContain(clave);
  });
  it('las que comparten clave se leen como el dibujo principal de esa clave', () => {
    expect(ilustracionDeLaClave('SLEEP')).toBe('dormir');
    expect(ilustracionDeLaClave('PODCAST')).toBe('pastilla-renacer');
    expect(ilustracionDeLaClave('NO_EXISTE')).toBeNull();
  });
});

describe('normalizarTitulo', () => {
  it('quita tildes y mayúsculas', () => expect(normalizarTitulo('  ÚLTIMA   Comida ')).toBe('ultima comida'));
});
