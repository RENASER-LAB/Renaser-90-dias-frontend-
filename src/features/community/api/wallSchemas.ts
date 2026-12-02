import { z } from 'zod';

import { formacionTolerante } from '../../formaciones/api/formacionTolerante';

/**
 * Validación en runtime de lo que responde el backend para el Muro.
 *
 * Mismo criterio que `features/auth/api/authSchemas.ts`: los tipos de TypeScript se borran al
 * compilar, así que sin esto un cambio de nombre de campo en el backend (ya pasó una vez en este
 * proyecto: `{disponible}` vs `{available}`) se manifiesta como un `undefined` silencioso muy
 * lejos de la causa, en vez de un error claro en la primera llamada.
 *
 * `validarRespuesta` se duplica acá en vez de importarse de `auth` a propósito: cada feature es
 * dueña de su propia validación (regla §1 de .arnes/AGENTS.md, arquitectura por funcionalidad); son 10 líneas, el
 * costo de la duplicación es menor que el de acoplar `community` a `auth`.
 *
 * `passthrough()` a propósito: que el backend agregue campos nuevos no debe romper la app.
 */

const wallMediaSchema = z.object({ url: z.string(), mimeType: z.string(), thumbnailUrl: z.string().nullish() }).passthrough();

export const wallPostSchema = z
  .object({
    id: z.string(),
    authorId: z.string(),
    authorName: z.string().nullable(),
    authorAvatarUrl: z.string().nullable(),
    type: z.string(),
    category: z.string().nullable(),
    text: z.string(),
    media: z.array(wallMediaSchema),
    createdAt: z.string(),
    reactionCounts: z.record(z.string(), z.number()),
    myReactions: z.array(z.string()),
    commentCount: z.number(),
    // Día de programa del AUTOR al publicar (V51). `.optional()` para no romper contra un backend
    // anterior, y `.nullable()` porque quien publica sin programa activo no tiene día: ahí la
    // insignia no se dibuja, en vez de pintar el "Día 0" que se mostraba en TODAS las publicaciones.
    programDay: z.number().nullable().optional(),
    // Spec 024: la formación de la publicación. Opcional y tolerante: un servidor anterior no la manda y un valor raro no tumba el feed.
    formation: formacionTolerante,
    // Spec 046: el nombre real de quien tiene sobrenombre, solo para el equipo. Tolerante: un servidor anterior no lo manda.
    authorRealName: z.string().nullish().catch(null),
  })
  .passthrough();

export const wallFeedPageSchema = z
  .object({ posts: z.array(wallPostSchema), nextCursor: z.string().nullable() })
  .passthrough();

export const wallCommentSchema = z
  .object({
    id: z.string(),
    postId: z.string(),
    authorId: z.string(),
    authorName: z.string().nullable(),
    authorAvatarUrl: z.string().nullable(),
    text: z.string(),
    createdAt: z.string(),
    authorRealName: z.string().nullish().catch(null),
  })
  .passthrough();

export const wallCommentsPageSchema = z
  .object({
    comments: z.array(wallCommentSchema),
    nextCursor: z.string().nullable(),
    total: z.number(),
  })
  .passthrough();

export const wallCommentCreadoSchema = z
  .object({ comment: wallCommentSchema, commentCount: z.number() })
  .passthrough();

export const wallCategorySchema = z
  .object({ key: z.string(), label: z.string(), emoji: z.string(), order: z.number() })
  .passthrough();

export const wallCategoriesResponseSchema = z
  .object({ categories: z.array(wallCategorySchema) })
  .passthrough();

export const wallReactionToggleSchema = z
  .object({ reacted: z.boolean(), reactionCounts: z.record(z.string(), z.number()) })
  .passthrough();

/** `GET /api/v1/wall/{id}/reactions` — quién reaccionó (modal "Reacciones del post"). */
export const wallReactionItemSchema = z
  .object({
    userId: z.string(),
    name: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    role: z.string().nullable(),
    type: z.string(),
    realName: z.string().nullish().catch(null),
  })
  .passthrough();

export const wallReactionsPageSchema = z
  .object({ reactions: z.array(wallReactionItemSchema) })
  .passthrough();

/**
 * `WallController.mine` (GET /wall/mine) — `{"count": n}`, cuántas publicaciones propias tiene el
 * actor en toda su historia. Es el ÚNICO dato de servidor que responde "¿ya publicó alguna vez?"
 * sin inventar una columna nueva (lo usa el arranque guiado, `features/sparkie`).
 */
export const conteoMisPublicacionesSchema = z.object({ count: z.number() }).passthrough();

/** `UrlSubidaMediaResponse` (`WallController.urlDeSubida`, POST /wall/media/upload-url). */
export const urlSubidaMuroSchema = z
  .object({ uploadUrl: z.string(), bucket: z.string(), ruta: z.string() })
  .passthrough();

/**
 * `GET /api/v1/wall/hidden` — la cola de moderación (las publicaciones ocultas), solo para ADMIN y ALCHEMIST
 * (Administración → Más opciones → «Publicaciones ocultas», 2026-10-31).
 *
 * **Tolerante a propósito: una fila rota se pierde ELLA, no la página.** El feed del Muro valida la página entera
 * (`wallFeedPageSchema`: una fila mala la tumba), y eso está bien para lo que todos leen; la cola de moderación es la
 * herramienta con la que se limpia lo roto —una publicación en blanco, una foto que ya no está—, así que no puede
 * quedarse sin cargar por culpa de una de ellas. Lo único indispensable es que `posts` sea una lista.
 */
export const wallOcultasPageSchema = z
  .object({
    posts: z.array(z.unknown()),
    nextCursor: z.string().nullish().catch(null),
  })
  .passthrough();

/** La respuesta de {@link wallOcultasPageSchema} con solo las filas que se entienden. */
export function paginaDeOcultasTolerante(dato: unknown, endpoint: string): { posts: z.infer<typeof wallPostSchema>[]; nextCursor: string | null } {
  const pagina = validarRespuesta<{ posts: unknown[]; nextCursor?: string | null }>(wallOcultasPageSchema, dato, endpoint);
  const posts = pagina.posts.flatMap(fila => {
    const lectura = wallPostSchema.safeParse(fila);
    return lectura.success ? [lectura.data] : [];
  });
  return { posts, nextCursor: pagina.nextCursor ?? null };
}

/**
 * Valida y devuelve el dato con el tipo que el resto del código ya espera. Si la forma no coincide
 * se lanza un error que dice QUÉ campo falló y en qué endpoint.
 */
export function validarRespuesta<T>(schema: z.ZodType, dato: unknown, endpoint: string): T {
  const resultado = schema.safeParse(dato);
  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map(i => `${i.path.join('.') || '(raíz)'}: ${i.message}`)
      .join('; ');
    throw new Error(`El backend respondió algo inesperado en ${endpoint} — ${detalle}`);
  }
  return resultado.data as T;
}
