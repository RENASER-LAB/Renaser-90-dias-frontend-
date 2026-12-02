import { z } from 'zod';

import { formacionTolerante } from '../../formaciones/api/formacionTolerante';

/**
 * Validación en runtime de lo que responde el backend para Chat (Atención Personalizada).
 *
 * Mismo criterio que `features/community/api/wallSchemas.ts`: los tipos de TypeScript se borran
 * al compilar, así que sin esto un cambio de nombre de campo en el backend se manifiesta como un
 * `undefined` silencioso muy lejos de la causa. `validarRespuesta` se duplica acá a propósito
 * (regla §1 de .arnes/AGENTS.md: arquitectura por funcionalidad, cada una dueña de su propia validación).
 *
 * `passthrough()` a propósito: que el backend agregue campos nuevos no debe romper la app.
 */

export const wireConversacionSchema = z
  .object({
    id: z.string(),
    /**
     * `z.string()` y NO `z.enum([...])`, a propósito y a pesar de que los valores válidos son
     * cuatro y conocidos (CELL/DIRECT/GLOBAL/SUPPORT).
     *
     * El motivo es el radio de la explosión. `type` viaja dentro de cada elemento de
     * `GET /conversations`, un `z.array(...)`: si UNA conversación trae un tipo que el `enum` no
     * lista, falla la validación del array ENTERO, `validarRespuesta` lanza, y la persona no ve
     * una conversación rara — ve la bandeja vacía con un error, sin ninguna de sus conversaciones
     * viejas. Y como la app vive publicada en la tienda, eso le pasaría a todo el que no haya
     * actualizado el día que el backend estrene un tipo nuevo.
     *
     * Validar acá no gana nada: el `enum` no "protege" a nadie río abajo, porque `reconocerTipoChat`
     * (`chatMappers.ts`) ya tiene que decidir qué hacer con cada valor y trata lo desconocido como
     * una conversación genérica. Lo único que agregaba el `enum` era convertir un tipo nuevo en una
     * caída total. El resto del schema sigue estricto: si falta `id` o `createdAt` no hay nada que
     * pintar y ahí sí conviene fallar ruidosamente.
     */
    type: z.string(),
    celulaId: z.string().nullable(),
    nombre: z.string().nullable(),
    createdAt: z.string(),
    /* D-205: la ruta de la foto de un chat de soporte. `nullish`: los demás chats y un backend
       anterior no la mandan, y una ausencia no puede dejar a nadie sin bandeja. */
    photoPath: z.string().nullish(),
    /* Spec 035: solo en un GRUPO, si esa foto es la propia del grupo (`true`) o la de su formación (`false`). `nullish`: un backend anterior no
       lo manda (y ahí `photoPath` solo existe si la foto es propia). */
    ownPhoto: z.boolean().nullish(),
    /* D-244: en un soporte, el aprendiz de ese chat. Quien atiende lo usa para ver su pedido de
       emergencia. `nullish` por lo mismo que `photoPath`. */
    supportTraineeId: z.string().nullish(),
    /* Spec 024: la formación de la conversación. Opcional y tolerante: un backend anterior no la manda y un valor raro no deja sin bandeja. */
    formation: formacionTolerante,
  })
  .passthrough();

/**
 * El emisor de un mensaje, tolerante (2026-09-27). Un mensaje del PROGRAMA (tipo `SYSTEM`, la
 * bienvenida del chat de soporte) puede llegar sin persona detrás: `senderId` en `null`, vacío o
 * ausente. Con `z.string()` a secas, UN mensaje así hacía fallar la página entera de mensajes y,
 * como `lastMessage` va anidado en cada fila de `GET /conversations`, dejaba a la persona sin LA
 * BANDEJA. Se normaliza a `null`: un id vacío no identifica a nadie.
 */
const emisorTolerante = z
  .string()
  .nullish()
  .transform(valor => (valor && valor.trim() ? valor : null));

/** Nombre o foto del emisor: pueden faltar del todo en un mensaje sin persona detrás. */
const datoDelEmisorTolerante = z
  .string()
  .nullish()
  .transform(valor => valor ?? null);

const wireReplyPreviewSchema = z
  .object({
    id: z.string(),
    senderName: datoDelEmisorTolerante,
    /* `z.string()` por el mismo motivo que el `type` de la conversacion, y con el radio de
       explosion todavia mas grande: `lastMessage` va anidado en cada elemento de
       `GET /conversations`, asi que un tipo de mensaje nuevo no dejaba sin ver un historial —
       dejaba sin ver LA BANDEJA. Lo desconocido se resuelve en `chatMappers`, que ahora lo
       muestra como un mensaje no compatible en vez de una burbuja vacia. */
    type: z.string(),
    text: z.string().nullable(),
    /* `nullish` desde D-251 (2026-10-05): un backend nuevo lo manda siempre en `null` y uno futuro
       podría dejar de mandarlo; que falte no le quita nada a la cita. */
    deletedAt: z.string().nullish(),
    /* D-251: lo que hace falta para dibujar la cita sin otra llamada. Todo `nullish` con `catch`: un
       backend anterior no lo manda, y un valor raro no puede costar la página (ni, vía `lastMessage`,
       la bandeja). */
    mediaMime: z.string().nullish().catch(null),
    mediaDurationSeconds: z.number().nullish().catch(null),
    mediaUrl: z.string().nullish().catch(null),
    mine: z.boolean().nullish().catch(null),
  })
  .passthrough();

export const wireMensajeSchema = z
  .object({
    id: z.string(),
    conversationId: z.string(),
    senderId: emisorTolerante,
    senderName: datoDelEmisorTolerante,
    senderAvatarUrl: datoDelEmisorTolerante,
    /* `z.string()` por el mismo motivo que el `type` de la conversacion, y con el radio de
       explosion todavia mas grande: `lastMessage` va anidado en cada elemento de
       `GET /conversations`, asi que un tipo de mensaje nuevo no dejaba sin ver un historial —
       dejaba sin ver LA BANDEJA. Lo desconocido se resuelve en `chatMappers`, que ahora lo
       muestra como un mensaje no compatible en vez de una burbuja vacia. */
    type: z.string(),
    text: z.string().nullable(),
    mediaBucket: z.string().nullable(),
    mediaPath: z.string().nullable(),
    mediaMime: z.string().nullable(),
    mediaBytes: z.number().nullable(),
    mediaDurationSeconds: z.number().nullable(),
    mediaUrl: z.string().nullable(),
    hidden: z.boolean(),
    /* D-251 (2026-10-05): la cita de una respuesta. Más tolerante que antes —`nullish` y, en el
       resumen, `catch`— porque desde que la app dibuja la cita, un resumen que no cumple el esquema
       tiene que perder solo la cita, no la página entera de mensajes. */
    replyToId: z.string().nullish(),
    replyTo: wireReplyPreviewSchema.nullish().catch(null),
    /* D-251: respondía a un mensaje que ya no está. Un backend anterior no lo manda. */
    replyToDeleted: z.boolean().nullish().catch(null),
    createdAt: z.string(),
    /* D-208 (2026-09-27): la marca de un mensaje propio, `SENT` o `READ`. Lo más tolerante posible y
       por el mismo radio de explosión que `type`: un backend anterior no la manda, uno futuro puede
       mandar un valor nuevo, y cualquier cosa que no sea texto se descarta (`catch`) en vez de
       rechazar la página — y con ella, vía `lastMessage`, la bandeja. Sin marca, la burbuja dice ✓. */
    status: z.string().nullish().catch(null),
  })
  .passthrough();

export const wireConversacionResumenSchema = z
  .object({
    conversation: wireConversacionSchema,
    lastMessage: wireMensajeSchema.nullable(),
    unreadCount: z.number(),
    /**
     * Con quién es el chat, cuando es 1 a 1. `null` en grupos.
     *
     * `.nullish()` y no `.nullable()`: un backend anterior a este campo no lo manda, y con
     * `.nullable()` la respuesta entera fallaría la validación y la bandeja quedaría vacía. Un
     * nombre genérico es un defecto; una pantalla en blanco por desplegar en distinto orden es
     * otra cosa.
     */
    otherParticipantId: z.string().nullish(),
    /** Su nombre, ya resuelto por el servidor. Ver `resolverOtroParticipante`. */
    otherParticipantName: z.string().nullish(),
    otherParticipantAvatarUrl: z.string().nullish(),
  })
  .passthrough();

export const wireConversacionesListSchema = z.array(wireConversacionResumenSchema);

/**
 * `GET /api/v1/chat/support-conversations` (D-249): una página de la sección «Soporte» de quien atiende.
 * Cada fila es la misma de `GET /conversations`. `totalCount` y `unreadConversations` vienen solo en la
 * primera página (`null` en las demás).
 */
export const wireSoportesPageSchema = z
  .object({
    conversations: z.array(wireConversacionResumenSchema),
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
    totalCount: z.number().nullish(),
    unreadConversations: z.number().nullish(),
  })
  .passthrough();

export const wireMensajesPageSchema = z
  .object({
    messages: z.array(wireMensajeSchema),
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
  })
  .passthrough();

const wireMiembroSchema = z
  .object({
    id: z.string(),
    fullName: z.string(),
    avatarUrl: z.string().nullable(),
    role: z.string(),
  })
  .passthrough();

export const wireMiembrosPageSchema = z
  .object({
    members: z.array(wireMiembroSchema),
    nextCursor: z.string().nullable(),
  })
  .passthrough();

/**
 * Los integrantes de un chat. `fotoPath` y `avatarUrl` son `nullish`: cada chat manda la que tiene, y un
 * backend anterior no manda ninguna. `rol` es `z.string()` por el mismo motivo que el `type` de la
 * conversación: un rol nuevo no puede dejar sin lista a nadie.
 */
const wireParticipanteSchema = z
  .object({
    userId: z.string(),
    nombre: z.string(),
    rol: z.string(),
    esUnoMismo: z.boolean(),
    fotoPath: z.string().nullish(),
    avatarUrl: z.string().nullish(),
    /** Spec 002, fase 2 (contrato §4.5): su rol personalizado, si tiene. Aditivo; `rol` sigue siendo el base. */
    rolPersonalizado: z.object({ id: z.string().nullish(), nombre: z.string().nullish() }).passthrough().nullish(),
  })
  .passthrough();

export const wireParticipantesPageSchema = z
  .object({
    participants: z.array(wireParticipanteSchema),
    total: z.number(),
    page: z.number(),
    size: z.number(),
  })
  .passthrough();

/** `UrlSubidaMediaChatResponse` (`ChatMediaController.urlDeSubida`). */
export const urlSubidaChatSchema = z
  .object({ uploadUrl: z.string(), bucket: z.string(), ruta: z.string() })
  .passthrough();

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

/**
 * `GET /api/v1/chat/conversations/{id}/presence` — solo los ids de quienes tienen el chat
 * abierto ahora. Nunca "ultima vez": el backend no lo sabe (`usuarios.ultima_actividad_en`
 * existe desde la migracion V1 y no la escribe nadie), y este endpoint nacio justamente para
 * dejar de afirmar cosas que el sistema no sabe.
 */
export const presenciaSchema = z.object({
  online: z.array(z.string()),
});
