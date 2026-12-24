/**
 * Qué avisos pasan a AlarmKit y con qué (spec 062 FR-019). Puro. Las reglas son las de Android y salen de los mismos
 * sitios: cuál es el último aviso del día y el nombre de varios a la vez (`datosDePantalla`), qué coincide a la misma
 * hora y cómo suena (`avisosJuntos`).
 */
import { canalDelGrupo, momentoDe, type MiembroDeAviso } from '../../avisosJuntos';
import type { SonidoDeAlarma } from '../../sonidoDeAlarma';
import { pantallaDelGrupo, ultimosAvisos, type AvisoCandidato } from '../datosDePantalla';
import type { AlarmaDeIphone } from './moduloDeAlarmKit';
import type { PedidoDeIos } from './pedidosDeIos';

export interface AlarmaDeseada {
  /** El momento del día: una sola alarma por momento. */
  clave: string;
  alarma: Omit<AlarmaDeIphone, 'id'>;
  /** Los avisos que esta alarma reemplaza: no pueden quedar también como notificación. */
  identificadores: string[];
}

export function planDeAlarmKit(
  pedidos: Readonly<Record<string, PedidoDeIos>>,
  miembros: ReadonlyMap<string, MiembroDeAviso>,
  sonido: SonidoDeAlarma,
  ahoraMs: number,
): AlarmaDeseada[] {
  const candidatos: AvisoCandidato[] = [];
  const grupos = new Map<string, AvisoCandidato[]>();
  for (const [identifier, pedido] of Object.entries(pedidos)) {
    const dueno = miembros.get(identifier)?.dueno;
    if (!dueno) continue;
    if (pedido.trigger.type === 'date' && !(Number(pedido.trigger.date) > ahoraMs)) continue;
    const momento = momentoDe(pedido.trigger as never);
    if (!momento) continue;
    const candidato = { identifier, titulo: pedido.content.title ?? '', trigger: pedido.trigger, dueno };
    candidatos.push(candidato);
    grupos.set(momento.clave, [...(grupos.get(momento.clave) ?? []), candidato]);
  }
  const ultimos = ultimosAvisos(candidatos);

  const deseadas: AlarmaDeseada[] = [];
  for (const [clave, grupo] of grupos) {
    const orden = [...grupo].sort((a, b) => a.identifier.localeCompare(b.identifier));
    const pantalla = pantallaDelGrupo(orden, ultimos);
    if (!pantalla) continue;
    const finales = orden.filter(a => ultimos.has(a.identifier));
    const suyos = finales.map(a => miembros.get(a.identifier)!);
    const tono = suyos.map(m => m.tonoPropio).find(propio => propio != null) ?? sonido;
    const canal = suyos.length === 1
      ? suyos[0].canalNormal
      : canalDelGrupo(suyos.map(m => m.tipo), tono, suyos.map(m => m.combinacion));
    // AlarmKit no tiene alarma muda: quien pidió no oír nada se queda con su notificación.
    if (canal.sonidoDelAviso === false) continue;
    const { trigger } = finales[0];
    deseadas.push({
      clave,
      identificadores: finales.map(a => a.identifier),
      alarma: {
        titulo: pantalla.nombre,
        ruta: pantalla.ruta,
        claves: pantalla.claves,
        sonido: typeof canal.sonidoDelAviso === 'string' ? canal.sonidoDelAviso : '',
        tipo: trigger.type === 'daily' ? 'diaria' : trigger.type === 'weekly' ? 'semanal' : 'fecha',
        hora: Number(trigger.hour ?? 0),
        minuto: Number(trigger.minute ?? 0),
        diaDeLaSemana: Number(trigger.weekday ?? 0),
        instanteMs: Number(trigger.date ?? 0),
      },
    });
  }
  // Las de fecha más cercanas primero: si el sistema llega a su tope, las que se quedan como notificación son las lejanas.
  return deseadas.sort((a, b) => a.alarma.instanteMs - b.alarma.instanteMs);
}
