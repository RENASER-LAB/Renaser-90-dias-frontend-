import { z } from 'zod';

/**
 * Lo que responde el servidor para denunciar y bloquear (spec 061). Todo tolerante: el backend se despliega aparte y puede
 * agregar campos, y un valor raro pierde solo ese campo, no la pantalla. `passthrough()` como el resto de la app.
 */
const texto = z.string().nullish().catch(null);

export const reglasSchema = z
  .object({
    version: z.number().int().nullish().catch(null),
    texto,
    correo: texto,
    plazoHoras: z.number().nullish().catch(null),
    aceptada: z.boolean().nullish().catch(null),
    borrador: z.boolean().nullish().catch(null),
    exigidas: z.boolean().nullish().catch(null),
  })
  .passthrough();

export const respuestaDeDenunciaSchema = z
  .object({ estado: texto, yaDenunciada: z.boolean().nullish().catch(null) })
  .passthrough();

export const estadoDeMiDenunciaSchema = z.object({ denunciada: z.boolean().nullish().catch(null) }).passthrough();

const bloqueoSchema = z
  .object({
    userId: texto,
    usuarioId: texto,
    id: texto,
    nombre: texto,
    name: texto,
    avatarUrl: texto,
    tipo: texto,
    estado: texto,
  })
  .passthrough();

/** Una lista pelada o `{ bloqueos: [...] }`: las dos se leen. */
export const bloqueosSchema = z.union([z.array(bloqueoSchema), z.object({ bloqueos: z.array(bloqueoSchema) }).passthrough()]);

const filaDeDenunciaSchema = z
  .object({
    id: z.string(),
    tipo: texto,
    motivoPrincipal: texto,
    motivo: texto,
    personas: z.number().nullish().catch(null),
    contador: z.number().nullish().catch(null),
    venceEn: texto,
    prioridad: z.number().nullish().catch(null),
    formacion: texto,
    estado: texto,
    ocultadaSola: z.boolean().nullish().catch(null),
  })
  .passthrough();

export const bandejaSchema = z
  .object({
    items: z.array(filaDeDenunciaSchema).nullish().catch(null),
    denuncias: z.array(filaDeDenunciaSchema).nullish().catch(null),
    nextCursor: texto,
  })
  .passthrough();

export const detalleSchema = filaDeDenunciaSchema
  .extend({
    copiaTexto: texto,
    copiaMediaUrl: texto,
    autorNombre: texto,
    accion: texto,
    motivos: z
      .array(z.object({ motivo: z.string(), cantidad: z.number() }).passthrough())
      .nullish()
      .catch(null),
    contexto: z
      .array(z.object({ autor: texto, texto }).passthrough())
      .nullish()
      .catch(null),
  })
  .passthrough();
