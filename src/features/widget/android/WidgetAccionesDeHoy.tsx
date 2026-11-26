import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import { dark, light, type Palette } from '../../../theme/tokens';
import type { AccionVisible, ContenidoDelWidget } from '../utils/contenidoDelWidget';

/**
 * Spec 059: el widget de «Tus acciones de hoy» (Android). Solo dibuja lo que `contenidoDelWidget` ya decidió; en los colores de la
 * app (`tokens.ts`: crema y dorado en claro, los oscuros en oscuro). Dos tamaños: mediano (hasta 3 acciones) y pequeño (el contador y
 * la siguiente). Sin emojis: el check es el signo ✓ del texto y la acción pendiente lleva un círculo dibujado con bordes.
 */

export const NOMBRE_DEL_WIDGET_MEDIANO = 'AccionesDeHoy';
export const NOMBRE_DEL_WIDGET_PEQUENO = 'AccionesDeHoyPequeno';

type Color = `#${string}` | `rgba(${number}, ${number}, ${number}, ${number})`;
const c = (valor: string) => valor as Color;

const FENIX = require('../../../../assets/widget/fenix.png');

/** El fénix a color de la marca (no el ícono negro de la app). */
function Fenix({ tamano }: { tamano: number }) {
  return <ImageWidget image={FENIX} imageWidth={tamano} imageHeight={tamano} style={{ width: tamano, height: tamano }} />;
}

function Cabecera({ p, derecha }: { p: Palette; derecha?: string }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: 'match_parent' }}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Fenix tamano={26} />
        <TextWidget text="NaSer · hoy" style={{ marginLeft: 6, fontSize: 13, fontWeight: 'bold', color: c(p.goldInk) }} />
      </FlexWidget>
      {derecha ? <TextWidget text={derecha} style={{ fontSize: 11, color: c(p.textSoft) }} /> : null}
    </FlexWidget>
  );
}

function Marca({ hecha, p, esSiguiente }: { hecha: boolean; p: Palette; esSiguiente: boolean }) {
  return (
    <FlexWidget
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: c(hecha ? p.gold : esSiguiente ? p.goldInk : p.borderStrong),
        backgroundColor: hecha ? c(p.gold) : undefined,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {hecha ? <TextWidget text="✓" style={{ fontSize: 13, fontWeight: 'bold', color: c(p.onGold) }} /> : null}
    </FlexWidget>
  );
}

function Fila({ a, p }: { a: AccionVisible; p: Palette }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: a.enlace }}
      accessibilityLabel={`${a.titulo}${a.hora ? `, ${a.hora}` : ''}${a.cumplida ? ', cumplida' : ''}`}
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        paddingVertical: 5,
        paddingHorizontal: 8,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c(a.esSiguiente ? p.gold : p.cardBg),
        backgroundColor: a.esSiguiente ? c(p.goldWash) : undefined,
      }}
    >
      <Marca hecha={a.cumplida} p={p} esSiguiente={a.esSiguiente} />
      <FlexWidget style={{ flex: 1, marginLeft: 10 }}>
        <TextWidget
          text={a.titulo}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 14, fontWeight: a.esSiguiente ? 'bold' : 'normal', color: c(a.cumplida ? p.textSoft : p.text) }}
        />
      </FlexWidget>
      {a.hora ? (
        <TextWidget text={a.hora} style={{ marginLeft: 8, fontSize: 12, fontWeight: a.esSiguiente ? 'bold' : 'normal', color: c(a.esSiguiente ? p.goldInk : p.textSoft) }} />
      ) : null}
    </FlexWidget>
  );
}

function Caja({ p, children, enlace }: { p: Palette; children: any; enlace?: string }) {
  return (
    <FlexWidget
      clickAction={enlace ? 'OPEN_URI' : 'OPEN_APP'}
      clickActionData={enlace ? { uri: enlace } : undefined}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        padding: 12,
        borderRadius: 26,
        backgroundColor: c(p.bg),
        borderWidth: 1,
        borderColor: c(p.borderStrong),
        justifyContent: 'center',
      }}
    >
      {children}
    </FlexWidget>
  );
}

function Mensaje({ contenido, p }: { contenido: Extract<ContenidoDelWidget, { texto: string }>; p: Palette }) {
  return (
    <Caja p={p} enlace={contenido.enlace}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Fenix tamano={26} />
        <TextWidget text="NaSer" style={{ marginLeft: 6, fontSize: 13, fontWeight: 'bold', color: c(p.goldInk) }} />
      </FlexWidget>
      <TextWidget text={contenido.texto} maxLines={3} style={{ marginTop: 6, fontSize: 15, fontWeight: 'bold', color: c(p.text) }} />
    </Caja>
  );
}

function Mediano({ contenido, p }: { contenido: ContenidoDelWidget; p: Palette }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} />;
  return (
    <Caja p={p}>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: contenido.enlaceDelPlan }}
        style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}
      >
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Fenix tamano={26} />
          <TextWidget text="NaSer · hoy" style={{ marginLeft: 6, fontSize: 13, fontWeight: 'bold', color: c(p.goldInk) }} />
        </FlexWidget>
        <FlexWidget style={{ alignItems: 'flex-end' }}>
          <TextWidget text={`${contenido.cumplidas} de ${contenido.total}`} style={{ fontSize: 20, fontWeight: 'bold', color: c(p.goldInk) }} />
          {contenido.actualizadoA ? <TextWidget text={contenido.actualizadoA} style={{ fontSize: 10, color: c(p.textSoft) }} /> : null}
        </FlexWidget>
      </FlexWidget>
      {contenido.visibles.map(a => (
        <Fila key={a.id} a={a} p={p} />
      ))}
      {contenido.sobran > 0 ? (
        <TextWidget
          text={`+${contenido.sobran} más`}
          clickAction="OPEN_URI"
          clickActionData={{ uri: contenido.enlaceDelPlan }}
          style={{ marginLeft: 8, marginTop: 4, fontSize: 12, color: c(p.textSoft) }}
        />
      ) : null}
    </Caja>
  );
}

function Pequeno({ contenido, p }: { contenido: ContenidoDelWidget; p: Palette }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} />;
  const s = contenido.siguiente;
  return (
    <Caja p={p} enlace={s ? s.enlace : contenido.enlaceDelPlan}>
      <Cabecera p={p} />
      <TextWidget text={`${contenido.cumplidas} de ${contenido.total}`} style={{ marginTop: 2, fontSize: 28, fontWeight: 'bold', color: c(p.goldInk) }} />
      <FlexWidget
        style={{ width: 'match_parent', marginTop: 4, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 12, backgroundColor: s ? c(p.goldWash) : undefined }}
      >
        <TextWidget
          text={s ? `${s.hora ? `${s.hora} · ` : ''}${s.titulo}` : 'Todo cumplido hoy'}
          maxLines={2}
          truncate="END"
          style={{ fontSize: 13, fontWeight: 'bold', color: c(p.text) }}
        />
      </FlexWidget>
    </Caja>
  );
}

/** Lo que el sistema pide pintar: claro y oscuro, él elige según el tema del teléfono. */
export function widgetDeAccionesDeHoy(nombre: string, contenido: ContenidoDelWidget) {
  const Vista = nombre === NOMBRE_DEL_WIDGET_PEQUENO ? Pequeno : Mediano;
  return { light: <Vista contenido={contenido} p={light} />, dark: <Vista contenido={contenido} p={dark} /> };
}
