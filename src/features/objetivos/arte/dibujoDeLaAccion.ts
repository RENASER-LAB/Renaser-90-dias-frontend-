import type { EjeObjetivo } from '../types/objetivos.types';
import type { PiezaDePlan } from './dibujosDePlan';

/**
 * Qué dibujo acompaña a una acción (2026-12-22). El servidor no guarda un ícono por acción: sale de su título, que escribe la persona, y si
 * ninguna palabra calza, del eje. Es solo un adorno: nunca lleva información que no esté también escrita.
 */
const PALABRAS: readonly (readonly [PiezaDePlan, RegExp])[] = [
  ['bicicleta', /\b(bici|bicicleta|pedalear|ciclismo)\b/],
  ['sol-y-mar', /\b(costa|playa|mar|malecon)\b/],
  ['fruta', /\b(frutas?|desayun\w*|ensaladas?|verduras?)\b/],
  ['cena', /\b(cen\w+|almuerz\w*|almorzar|cocin\w+|comidas?|comer)\b/],
  ['zapatilla', /\b(camin\w+|corr(er|o|iendo)|trot\w+|pase(o|os|ar)|entren\w+|gimnasio|gym|ejercicios?|km|kilometros?)\b/],
  ['dinero', /\b(vend\w+|ventas?|cobr\w+|factur\w+|ahorr\w+|dinero|soles|dolares|pagos?|ingresos?)\b/],
  ['conversar', /\b(llam\w+|convers\w+|habl\w+|escribirle|mensajes?|visitar?|mentor)\b/],
  ['carpeta', /\b(propuestas?|informes?|documentos?|clientes?|reunion(es)?|present\w+)\b/],
  ['crear', /\b(dise\w+|crear|pint\w+|dibuj\w+|grab\w+|publicar)\b/],
  ['cuaderno', /\b(le(er|o)|libros?|estudi\w+|curso|clase|escrib\w+)\b/],
  ['dar', /\b(abraz\w+|agradec\w+|regal\w+|ayud\w+|familia|pareja|hij[oa]s?)\b/],
];

const POR_EJE: Record<EjeObjetivo, PiezaDePlan> = { CUERPO: 'zapatilla', TRABAJO: 'maletin', RELACIONES: 'dar' };

export function dibujoDeLaAccion(titulo: string, eje: EjeObjetivo): PiezaDePlan {
  const limpio = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return PALABRAS.find(([, regla]) => regla.test(limpio))?.[0] ?? POR_EJE[eje];
}
