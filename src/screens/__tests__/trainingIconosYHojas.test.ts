/**
 * Training después del rediseño aprobado por el dueño (2026-10-05). Se lee el código fuente sin
 * comentarios —la pantalla monta medio app—; acá importa QUÉ dibuja y con qué.
 *
 * Contra el código anterior falla: había emojis de texto (🦅 ⏳ 🕗 ▾ ⊘ ↺ «✓ GUARDADO»), versalitas
 * («VOLVER A TRAINING», «PONERLE OTRO NOMBRE», «0/7 CUMPLIDOS»), el asterisco de Espíritu en
 * «Próximo a vencer» y en «Ponerle otro nombre», diálogos de éxito y de «Ya está cumplido», ventanas
 * centradas y hojas hechas a mano, y la pestaña vacía «Guías y audios».
 */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const RAIZ = path.resolve(__dirname, '..', '..');
const leer = (relativo: string) => fs.readFileSync(path.join(RAIZ, relativo), 'utf-8');

/** Sin comentarios de bloque (también `{/* … *\/}` de JSX) ni de línea (sin tocar `https://`). */
function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const TRAINING = sinComentarios(leer('screens/TrainingScreen.tsx'));
const PROXIMO = sinComentarios(leer('features/training/components/ProximoAVencerCard.tsx'));
const PLANIFICAR = sinComentarios(leer('features/training/components/PlanificarDimensionModal.tsx'));
const EVIDENCIA = sinComentarios(leer('features/habits/components/EvidenciaHabitoModal.tsx'));
const RENOMBRAR = sinComentarios(leer('features/habits/components/RenombrarHabitoModal.tsx'));
const CLASE = sinComentarios(leer('features/academy/components/ClaseDiariaModal.tsx'));
const PASTILLA = sinComentarios(leer('features/spirit/components/PastillaRenacerModal.tsx'));
const ELEGIR = sinComentarios(leer('features/habits/components/ElegirHabitoParaFotoModal.tsx'));
const ICONOS = leer('components/Icon.tsx');
// Spec 014 (Training por hora): lo que antes dibujaba la pantalla ahora lo dibujan estas piezas.
const PRACTICAS = sinComentarios(leer('features/training/components/PracticasDeTraining.tsx'));
const TRAINING_POR_HORA = sinComentarios(leer('features/training/components/TrainingPorHora.tsx'));
const FILA = sinComentarios(leer('features/training/components/FilaDelDia.tsx'));
const HOJA = sinComentarios(leer('features/training/components/HojaDelHabito.tsx'));

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{25B0}-\u{25FF}\u{2298}]/u;

describe('Training: sin emojis ni glifos de texto haciendo de ícono', () => {
  it('ni en la pantalla ni en sus hojas', () => {
    for (const [nombre, codigo] of Object.entries({ TRAINING, PROXIMO, PLANIFICAR, EVIDENCIA, RENOMBRAR, CLASE, PASTILLA, ELEGIR, PRACTICAS, TRAINING_POR_HORA, FILA, HOJA })) {
      const conEmoji = codigo.split('\n').filter(l => EMOJI.test(l));
      expect({ nombre, conEmoji }).toEqual({ nombre, conEmoji: [] });
    }
  });

  it('los íconos de Espíritu y Emociones son solo de su dimensión: la pantalla no dibuja otro', () => {
    expect(PROXIMO).not.toContain("name=\"spark\"");
    expect(PROXIMO).toContain('name="timer"');
    // Desde el 2026-10-05 el ícono de cada dimensión sale de `ICONO_DE_LA_DIMENSION` (Espíritu
    // pasó de `spark` a `sparkles`): la pantalla ya no nombra ninguno de los cinco. Antes se
    // contaba un `'spark'` y un `'heart'`, los de su propia tabla.
    for (const icono of ['spark', 'sparkles', 'heart', 'brain', 'body', 'activity', 'briefcase']) {
      expect({ icono, veces: (TRAINING.match(new RegExp(`['"]${icono}['"]`, 'g')) ?? []).length }).toEqual({ icono, veces: 0 });
    }
    // «Cambiar nombre» pasó del detalle de la dimensión (se quitó) al editor de Planificar: el lápiz vive en la hoja.
    expect(PLANIFICAR).toMatch(/<Icon name="pencil"/);
  });

  it('los íconos nuevos están en su bloque «Training» de Icon.tsx y en una línea propia del tipo', () => {
    expect(ICONOS).toContain('/* Training */');
    const linea = ICONOS.split('\n').find(l => l.includes("| 'timer'"));
    expect(linea).toBeDefined();
    // `flame` también lo trajo el rediseño de Hoy, que entró antes al integrar: vive en el bloque de Hoy.
    expect(ICONOS).toContain("case 'flame':");
    for (const nombre of ['timer', 'badgeCheck', 'hourglass', 'ban', 'rotateCcw', 'audioLines', 'sunrise', 'sunMedium', 'moonStar', 'glassWater', 'showerHead', 'footprints', 'salad', 'utensils', 'utensilsCrossed', 'bookOpenText', 'headphones', 'notebookPen', 'handHeart', 'smartphoneOff']) {
      expect(linea).toContain(`'${nombre}'`);
      expect(ICONOS.slice(ICONOS.indexOf('/* Training */'))).toContain(`case '${nombre}':`);
    }
  });
});

describe('Training: tipo oración y respuesta al tacto', () => {
  it('sin las versalitas de antes', () => {
    for (const viejo of ['VOLVER A TRAINING', 'DIMENSIÓN ·', 'CUMPLIDOS</', 'PONERLE OTRO NOMBRE', 'CAMBIAR O QUITAR EL NOMBRE', 'TU ENTRENAMIENTO INTEGRAL', 'PLANIFICAR {', "'SUBIR'", "'VER'", 'Evidencia Sellada', 'HÁBITOS & EVIDENCIAS', 'GUÍAS Y AUDIOS', 'EN DESARROLLO']) {
      expect({ viejo, esta: TRAINING.includes(viejo) }).toEqual({ viejo, esta: false });
    }
    for (const viejo of ['CERRAR</', 'VOLVER</', 'CREAR UN HÁBITO EN', 'ELIGE UN ICONO', '¿A QUÉ HORA?', '¿QUÉ DÍAS?', 'RECORDATORIO {', 'TODOS LOS DÍAS', 'GUARDAR ${', 'CREAR A LAS']) {
      expect({ viejo, esta: PLANIFICAR.includes(viejo) }).toEqual({ viejo, esta: false });
    }
    expect(EVIDENCIA).not.toMatch(/'FOTO'\s*,\s*etiqueta: 'FOTO'|TOMAR FOTO|SELLAR EVIDENCIA|CANCELAR/);
    expect(RENOMBRAR).not.toContain('Ponele');
    expect(RENOMBRAR).toContain('Ponle');
    expect(CLASE).not.toMatch(/CLASE DIARIA|ENVIAR Y COMPLETAR|CLASE COMPLETADA/);
  });

  it('dimensiones, filas, ✓ y el botón de la derecha se hunden al tocarlos; marcar vibra', () => {
    for (const codigo of [TRAINING, PRACTICAS, TRAINING_POR_HORA, FILA, HOJA]) expect(codigo).not.toMatch(/<Pressable\b/);
    // El ✓ de la fila: el mismo «tic» y la misma casilla de siempre, y marca sin abrir nada.
    expect(FILA).toMatch(/if \(!hecha\) tacto\.seleccion\(\);\s*onMarcar\?\.\(item\)/);
    expect(FILA).toContain('<Presionable');
    expect(PRACTICAS).toContain('<Presionable');
    expect(TRAINING).toMatch(/onMarcar=\{habit => toggleHabitState\(habit\.id\)\}/);
    expect(PLANIFICAR).not.toMatch(/<Pressable\b/);
    expect(PROXIMO).toContain('<Presionable');
  });
});

describe('Training: avisos y hábitos cumplidos', () => {
  it('los avisos de éxito son una línea que se va sola, con el háptico de logro', () => {
    expect(TRAINING).not.toMatch(/Sellada|Pastilla Renaser registrada 🦅|Alert\.alert\(\s*'Ya está cumplido'/);
    expect(TRAINING).toMatch(/const confirmar = \(texto: string, habitoId: string \| null\) => \{\s*tacto\.logro\(\);/);
    expect(TRAINING_POR_HORA).toContain('<ConfirmacionEnLinea');
    expect(PRACTICAS).toContain('<ConfirmacionEnLinea');
    expect(PLANIFICAR).not.toMatch(/Alert\.alert\(\s*'Horario guardado'|Alert\.alert\('Hábito creado'|Alert\.alert\('Listo', mensaje\)/);
    expect(PLANIFICAR).toContain('<ConfirmacionEnLinea');
  });

  it('tocar uno cumplido muestra lo que se registró en su hoja, sin diálogo', () => {
    expect(TRAINING).not.toContain("'Ya está cumplido'");
    expect(HOJA).toContain('lineaDelCumplido(item.cumplido)');
    expect(HOJA).toMatch(/«\{item\.cumplido\.escrito\}»/);
  });

  it('«Guías y audios» no se dibuja: no tiene contenido y la guía de cada hábito vive en su hoja', () => {
    for (const codigo of [TRAINING, PRACTICAS, TRAINING_POR_HORA]) {
      expect(codigo).not.toContain('Guías y audios');
      expect(codigo).not.toContain('ControlSegmentado');
    }
    expect(HOJA).toContain('Guía de esta práctica');
  });
});

describe('Training: hojas desde abajo', () => {
  it('evidencia, cambiar nombre, clase diaria, planificar, pastilla y elegir hábito usan la hoja de la app', () => {
    for (const [nombre, codigo] of Object.entries({ PLANIFICAR, EVIDENCIA, RENOMBRAR, CLASE, PASTILLA, ELEGIR })) {
      expect({ nombre, hoja: codigo.includes('<HojaDesdeAbajo'), modalPropio: /<Modal\b/.test(codigo) })
        .toEqual({ nombre, hoja: true, modalPropio: false });
    }
    // Rediseño del 2026-12-21: la dimensión, el Horario y el Nuevo hábito son pantallas completas; sus opciones siguen en hojas.
    expect(PLANIFICAR).toContain('<PantallaCompleta');
    expect(PASTILLA).toMatch(/tamano="grande"/);
  });

  it('«Pausar…» es una hoja de opciones, no un diálogo de tres botones', () => {
    expect(PLANIFICAR).not.toMatch(/Alert\.alert\(`Pausar/);
    expect(PLANIFICAR).toContain('<OpcionDeHoja etiqueta="Solo hoy"');
    expect(PLANIFICAR).toContain('<OpcionDeHoja etiqueta="Hasta que yo lo reactive"');
  });

  it('la evidencia elige la forma en un control segmentado y graba con un micrófono', () => {
    expect(EVIDENCIA).toContain('<ControlSegmentado');
    expect(EVIDENCIA).toMatch(/etiqueta=\{[\s\S]{0,160}'Grabar audio'[\s\S]{0,40}\}\s*icono="mic"/);
    expect(EVIDENCIA).not.toMatch(/icono[:=]\s*["']volume["']|icono[:=]\s*["']play["']/);
  });
});
