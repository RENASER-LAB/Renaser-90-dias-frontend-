import { ApiError, apiFetch } from '../../../services/http/apiClient';
import type {
  AccionDeResolucion,
  DenunciaDeLaBandeja,
  DestinoDeModeracion,
  DetalleDeDenuncia,
  EstadoDeBloqueo,
  EstadoDeDenuncia,
  PersonaBloqueada,
  ReglasDeLaComunidad,
  TipoDeBloqueo,
  TipoDeObjetivo,
} from '../types/moderacion.types';
import { VERSION_DE_NORMAS_POR_OMISION } from '../utils/normasAceptadas';
import { CORREO_DE_SOPORTE } from '../utils/motivosDeDenuncia';
import { bandejaSchema, bloqueosSchema, detalleSchema, estadoDeMiDenunciaSchema, reglasSchema, respuestaDeDenunciaSchema } from './moderacionSchemas';

/**
 * Los endpoints de denunciar y bloquear (spec 061, `plan.md`). Acá solo vive el «cómo se llama». Ningún pedido ni error se
 * escribe en el registro: nada de quien denuncia sale de esta capa.
 */

const TIPOS: readonly TipoDeObjetivo[] = ['PUBLICACION', 'COMENTARIO', 'MENSAJE', 'PERSONA'];
const tipoDe = (v: string | null | undefined): TipoDeObjetivo => (TIPOS.includes(v as TipoDeObjetivo) ? (v as TipoDeObjetivo) : 'PUBLICACION');

/** `GET /api/v1/community/rules`: las normas vigentes y si esta cuenta las aceptó. Un 404 = el servidor todavía no ofrece esto. */
export async function consultarReglas(): Promise<ReglasDeLaComunidad> {
  const r = reglasSchema.parse(await apiFetch<unknown>('/api/v1/community/rules'));
  return {
    version: r.version ?? VERSION_DE_NORMAS_POR_OMISION,
    texto: r.texto ?? '',
    correo: r.correo?.trim() || CORREO_DE_SOPORTE,
    plazoHoras: r.plazoHoras ?? 24,
    aceptada: r.aceptada === true,
    borrador: r.borrador === true,
    exigidas: r.exigidas === true,
  };
}

export async function aceptarReglas(version: number): Promise<void> {
  await apiFetch<unknown>('/api/v1/community/rules/accept', { method: 'POST', body: { version } });
}

/** `POST /api/v1/reports`. Devuelve `true` si ya estaba denunciada (200 `yaDenunciada`), `false` si se creó (201). */
export async function enviarDenuncia(params: {
  destino: DestinoDeModeracion;
  motivo: string;
  detalle?: string;
}): Promise<{ yaDenunciada: boolean }> {
  const { destino, motivo, detalle } = params;
  const r = respuestaDeDenunciaSchema.parse(
    await apiFetch<unknown>('/api/v1/reports', {
      method: 'POST',
      body: {
        tipo: destino.tipo,
        objetivoId: destino.objetivoId,
        ...(destino.conversacionId ? { conversacionId: destino.conversacionId } : {}),
        motivo,
        ...(detalle ? { detalle } : {}),
      },
    }),
  );
  return { yaDenunciada: r.yaDenunciada === true };
}

/** `GET /api/v1/reports/mine/status`: para decir «Ya la denunciaste». Un fallo se toma como «no» (no estorba). */
export async function yaLaDenuncie(tipo: TipoDeObjetivo, objetivoId: string): Promise<boolean> {
  const query = `tipo=${encodeURIComponent(tipo)}&objetivoId=${encodeURIComponent(objetivoId)}`;
  const r = estadoDeMiDenunciaSchema.parse(await apiFetch<unknown>(`/api/v1/reports/mine/status?${query}`));
  return r.denunciada === true;
}

export async function bloquearPersona(usuarioId: string, tipo: TipoDeBloqueo): Promise<void> {
  await apiFetch<unknown>(`/api/v1/me/blocks/${encodeURIComponent(usuarioId)}`, { method: 'PUT', body: { tipo } });
}

export async function desbloquearPersona(usuarioId: string, tipo: TipoDeBloqueo): Promise<void> {
  await apiFetch<unknown>(`/api/v1/me/blocks/${encodeURIComponent(usuarioId)}?tipo=${encodeURIComponent(tipo)}`, { method: 'DELETE' });
}

export async function listarBloqueadas(): Promise<PersonaBloqueada[]> {
  const r = bloqueosSchema.parse(await apiFetch<unknown>('/api/v1/me/blocks'));
  const filas = Array.isArray(r) ? r : r.bloqueos;
  const lista: PersonaBloqueada[] = [];
  for (const f of filas) {
    const usuarioId = f.userId ?? f.usuarioId ?? f.id;
    if (!usuarioId) continue;
    const tipo: TipoDeBloqueo = f.tipo === 'SILENCIO' ? 'SILENCIO' : 'BLOQUEO';
    const estado: EstadoDeBloqueo = f.estado === 'EN_PAUSA' ? 'EN_PAUSA' : f.estado === 'SILENCIADA' || tipo === 'SILENCIO' ? 'SILENCIADA' : 'ACTIVO';
    lista.push({ usuarioId, nombre: f.nombre?.trim() || f.name?.trim() || 'Miembro Renaser', avatarUrl: f.avatarUrl ?? null, tipo, estado });
  }
  return lista;
}

type FilaDeWire = {
  id: string;
  tipo?: string | null;
  motivoPrincipal?: string | null;
  motivo?: string | null;
  personas?: number | null;
  contador?: number | null;
  venceEn?: string | null;
  prioridad?: number | null;
  formacion?: string | null;
  estado?: string | null;
  ocultadaSola?: boolean | null;
};

function aFila(f: FilaDeWire): DenunciaDeLaBandeja {
  return {
    id: f.id,
    tipo: tipoDe(f.tipo),
    motivoPrincipal: f.motivoPrincipal ?? f.motivo ?? 'Otro',
    personas: f.personas ?? f.contador ?? 1,
    venceEn: f.venceEn ?? null,
    prioridadAlta: f.prioridad === 0,
    formacion: f.formacion ?? null,
    estado: (f.estado === 'RESUELTA' || f.estado === 'DESESTIMADA' ? f.estado : 'ABIERTA') as EstadoDeDenuncia,
    ocultadaSola: f.ocultadaSola === true,
  };
}

/** `GET /api/v1/admin/reports` (solo quien atiende: 403 para los demás). */
export async function listarDenuncias(params: { estado: 'ABIERTA' | 'RESUELTA'; formacion?: string | null; cursor?: string | null }): Promise<{
  filas: DenunciaDeLaBandeja[];
  siguiente: string | null;
}> {
  const q = new URLSearchParams({ estado: params.estado });
  if (params.formacion) q.set('formacion', params.formacion);
  if (params.cursor) q.set('cursor', params.cursor);
  const r = bandejaSchema.parse(await apiFetch<unknown>(`/api/v1/admin/reports?${q.toString()}`));
  return { filas: (r.items ?? r.denuncias ?? []).map(aFila), siguiente: r.nextCursor ?? null };
}

export async function leerDenuncia(id: string): Promise<DetalleDeDenuncia> {
  const r = detalleSchema.parse(await apiFetch<unknown>(`/api/v1/admin/reports/${encodeURIComponent(id)}`));
  return {
    ...aFila(r),
    copiaTexto: r.copiaTexto ?? null,
    copiaMediaUrl: r.copiaMediaUrl ?? null,
    motivos: (r.motivos ?? []).map(m => ({ motivo: m.motivo, cantidad: m.cantidad })),
    contexto: (r.contexto ?? []).map(c => ({ autor: c.autor?.trim() || 'Miembro Renaser', texto: c.texto ?? '' })),
    autorNombre: r.autorNombre ?? null,
    accion: r.accion ?? null,
  };
}

export async function resolverDenuncia(id: string, accion: AccionDeResolucion): Promise<void> {
  await apiFetch<unknown>(`/api/v1/admin/reports/${encodeURIComponent(id)}/resolve`, { method: 'POST', body: { accion } });
}

/** ¿Este error es «el servidor no ofrece esto» (404 o interruptor apagado)? Entonces la funcionalidad no se dibuja. */
export function esFuncionalidadAusente(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.status === 404 || error.esFuncionalidadApagada || error.esFuncionalidadNoDisponible;
}
